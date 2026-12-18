# Mini Sistem Smart Gate-In & Validasi Dokumen Muatan (TPS)

Aplikasi web full-stack end-to-end yang mensimulasikan proses penerimaan muatan/kontainer pada gerbang masuk Tempat Penimbunan Sementara (TPS). Proyek ini mencakup **Laravel 11 REST API** dengan **Database Pessimistic Locking (`lockForUpdate()`)**, pemrosesan asinkron via **Redis Queue Worker** dengan mekanisme retry & pencatatan `integration_logs`, generator **PDF Gate Pass ber-QR Code**, antarmuka **Next.js 15 Progressive Web App (PWA)** yang installable, serta orkestrasi penuh menggunakan **Docker Compose**.

### Live Demo (Deployment)
- **Frontend PWA (Vercel)**: https://smart-gate-in.vercel.app
- **Backend API & Healthcheck (Railway)**: https://smart-gate-in-production-e77cec53.up.railway.app/api/health
- **Infrastructure Stack**: Frontend di-host di Vercel (Next.js 15 + runtime `/api/*` proxy), sedangkan Backend API (Nginx + PHP-FPM), Queue Worker (`integrations`), PostgreSQL 16, dan Redis 7 berjalan di Railway.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    Browser["Next.js 15 PWA\n(:3000)"] -->|/api/* Runtime Proxy| Nginx["Backend API\nNginx + PHP-FPM (:8000)"]
    Nginx -->|SELECT ... FOR UPDATE| Postgres[("PostgreSQL 16\n(:5432)")]
    Nginx -->|DB::afterCommit Dispatch| Redis[("Redis 7\nQueue & Cache (:6379)")]
    Redis --> Worker["Laravel Queue Worker\n(queue: integrations)"]
    Worker -->|POST + Retry| Coarri["Mock Coarri Webhook\n/api/mock/coarri"]
    Worker -->|POST| Barrier["Mock Barrier Gate\n/api/mock/barrier-gate"]
    Worker -->|Save Request/Response/Retry| Postgres
```

### Struktur Direktori
- `backend/` — Laravel 11 API, Nginx + PHP-FPM Dockerfile, migrations, seeders, PDF QR generator, Redis jobs, dan PHPUnit feature tests.
- `frontend/` — Next.js 15 (App Router + TypeScript + Tailwind CSS) PWA lengkap dengan `manifest.json`, Service Worker (`sw.js`), halaman fallback `/offline`, kamera QR & scanner keyboard, serta runtime `/api/*` proxy.
- `scripts/` — Skrip pengujian concurrency paralel (`test-concurrency.sh`, `test-concurrency.ps1`, `k6-concurrency.js`).
- `docs/` — Spesifikasi OpenAPI (`openapi.yaml`) dan koleksi Postman (`Smart_Gate_In.postman_collection.json`).

---

## 1. Panduan Instalasi & Menjalankan Aplikasi (Docker)

Pastikan **Docker** dan **Docker Compose** aktif pada mesin Anda, lalu jalankan satu perintah dari root folder `smart-gate-in`:

```bash
docker compose up --build
```

Atau jalankan di background:

```bash
docker compose up --build -d
```

Saat container `backend` menyala, `entrypoint.sh` secara otomatis menyiapkan `.env`, `APP_KEY`, menjalankan `php artisan migrate --force`, dan mengisi data awal (`php artisan db:seed --force`) secara idempoten.

### Daftar Layanan & Port

| Service | Container | Port | Keterangan |
| :--- | :--- | :--- | :--- |
| **Frontend PWA** | `smartgate-frontend` | `http://localhost:3000` | Dashboard, Scanner QR, Integration Logs |
| **Backend API** | `smartgate-backend` | `http://localhost:8000` | Laravel 11 REST API (Nginx + PHP-FPM) |
| **Queue Worker** | `smartgate-queue-worker` | — | Memproses job `SendCoarriWebhookJob` & `TriggerBarrierGateJob` |
| **PostgreSQL 16** | `smartgate-postgres` | `5432` | Database utama (`smart_gate_in`) |
| **Redis 7** | `smartgate-redis` | `6379` | Message broker queue & cache attempt mock |

### Data Seeder Bawaan
Seeder menyediakan 8 tiket awal agar aplikasi langsung siap diuji:
- **5 tiket `PENDING`**: `GTI-20260101-A10001` s/d `A10004`, plus `GTI-20260101-RETRY1` (kontainer `RETRY901234` untuk simulasi retry Coarri otomatis).
- **3 tiket `SCANNED_IN`**: `GTI-20260101-S20001` s/d `S20003` lengkap dengan contoh `integration_logs`.

---

## 2. Daftar Endpoint API & Contoh Request/Response

### `POST /api/tickets` — Buat Tiket Gate-In Baru
```bash
curl -X POST http://localhost:8000/api/tickets \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "container_number": "MSCU4829103",
    "truck_plate": "B 9124 UYZ",
    "driver_name": "Budi Santoso",
    "cargo_description": "40ft HC - Suku Cadang",
    "gate_lane": "GATE-01"
  }'
```
**Response `201 Created`**:
```json
{
  "success": true,
  "message": "Tiket Gate-In berhasil dibuat.",
  "data": {
    "id": 9,
    "ticket_code": "GTI-20261217-K8M2PQ",
    "container_number": "MSCU4829103",
    "truck_plate": "B 9124 UYZ",
    "driver_name": "Budi Santoso",
    "cargo_description": "40ft HC - Suku Cadang",
    "gate_lane": "GATE-01",
    "status": "PENDING",
    "scanned_in_at": null,
    "gate_pass_url": "http://localhost:8000/api/tickets/9/gate-pass"
  }
}
```

### `GET /api/tickets` — Daftar Tiket (Filter & Pagination)
Query parameter: `status` (`PENDING` | `SCANNED_IN`), `search`, `page`, `per_page`.
```bash
curl "http://localhost:8000/api/tickets?status=PENDING&search=MSCU&per_page=10"
```

### `GET /api/tickets/{id}` — Detail Tiket & Integration Logs
Mendukung `{id}` berupa ID numerik atau `ticket_code`:
```bash
curl http://localhost:8000/api/tickets/GTI-20260101-A10001
```

### `GET /api/tickets/{id}/gate-pass` — Unduh PDF Gate Pass + QR Code
```bash
curl -o gate-pass.pdf http://localhost:8000/api/tickets/1/gate-pass
```

### `POST /api/gate/scan` — Validasi Pemindaian Gerbang (Concurrency Safe)
```bash
curl -X POST http://localhost:8000/api/gate/scan \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "ticket_code": "GTI-20260101-A10001",
    "gate_lane": "GATE-01",
    "scanned_by": "Petugas Gate 01"
  }'
```
- **Scan pertama (`200 OK`)**: Status berubah menjadi `SCANNED_IN`, lalu `SendCoarriWebhookJob` dan `TriggerBarrierGateJob` dikirim ke Redis Queue setelah transaksi DB commit.
- **Scan ulang / paralel (`409 Conflict`)**:
```json
{
  "success": false,
  "message": "Tiket 'GTI-20260101-A10001' sudah pernah di-scan pada ...",
  "error_code": "ALREADY_SCANNED",
  "data": { "ticket_code": "GTI-20260101-A10001", "status": "SCANNED_IN" }
}
```

### `GET /api/integration-logs` — Riwayat Pengiriman Webhook & Barrier Gate
Query parameter opsional: `service_type` (`COARRI_WEBHOOK` | `BARRIER_GATE`), `status` (`PENDING` | `RETRYING` | `SUCCESS` | `FAILED`), `ticket_id`.

---

## 3. Pengujian Concurrency (Anti Double-Scan), Queue Retry & Automated Test

### A. Pengujian Paralel 10 Request (PowerShell / Bash / k6)
- **Windows PowerShell**:
  ```powershell
  .\scripts\test-concurrency.ps1
  # Atau langsung ke API live Railway:
  .\scripts\test-concurrency.ps1 -BaseUrl "https://smart-gate-in-production-e77cec53.up.railway.app"
  ```
- **Linux / macOS / Git Bash**:
  ```bash
  bash scripts/test-concurrency.sh http://localhost:8000 10
  # Atau ke API live Railway:
  bash scripts/test-concurrency.sh https://smart-gate-in-production-e77cec53.up.railway.app 10
  ```
- **k6 Load Test**:
  ```bash
  k6 run scripts/k6-concurrency.js
  ```
**Hasil yang diharapkan**: Tepat **1x `HTTP 200 OK`** dan **9x `HTTP 409 Conflict`** meskipun ke-10 request dikirim pada milidetik yang sama.

### B. Pengujian Mekanisme Retry Queue Coarri
1. Pilih tiket seeded `GTI-20260101-RETRY1` (atau buat tiket baru dengan nomor kontainer berawalan `RETRY`, misalnya `RETRY888001`).
2. Scan tiket tersebut di `http://localhost:3000/scanner`.
3. Endpoint mock `/api/mock/coarri` otomatis mengembalikan `503 Service Unavailable` pada 2 percobaan pertama, lalu `200 OK` pada percobaan ke-3.
4. Pantau halaman `http://localhost:3000/logs` (aktifkan Auto-Refresh) untuk melihat `status` berpindah dari `RETRYING` menjadi `SUCCESS` dengan `retry_count: 2`.

### C. Automated PHPUnit Test Suite
```bash
docker compose exec backend ./vendor/bin/phpunit
```

---

## 4. Verifikasi PWA (Chrome DevTools / Lighthouse)

1. Buka `http://localhost:3000` di Chrome/Edge.
2. Buka **DevTools &rarr; Application**:
   - **Manifest**: Pastikan `manifest.json` terbaca tanpa error (`name: Smart Gate-In TPS`, `display: standalone`, ikon `192x192` dan `512x512` `any` + `maskable`).
   - **Service Workers**: Pastikan `/sw.js` berstatus **activated and is running**.
   - **Installability**: Tombol **Install App** muncul di header aplikasi (atau ikon install di address bar browser).
3. **API Freshness Check**: Seluruh request `/api/*` di-bypass dari cache Service Worker (**Network-Only**), sehingga daftar tiket, hasil scan, dan integration logs selalu real-time.
4. **Offline Fallback**: Centang **Offline** di DevTools Network lalu refresh halaman &rarr; halaman fallback `/offline` tampil rapi.

---

## 5. Keputusan Arsitektur & Trade-Off

1. **Nginx + PHP-FPM (`pm.max_children = 20`) vs `php artisan serve`**:
   `php artisan serve` berjalan single-threaded sehingga tidak bisa menguji race condition HTTP secara nyata. Container `backend` menggunakan Nginx + PHP-FPM agar 10–20 request paralel benar-benar bersaing secara konkuren di level PostgreSQL.
2. **Pessimistic Locking (`lockForUpdate()`) + `DB::afterCommit()`**:
   Dipilih dibanding optimistic locking karena transaksi gate-in menuntut kepastian mutlak (*zero double-entry*) pada satu baris tiket dengan durasi transaksi sangat singkat (mikrodetik). Job Redis hanya dikirim melalui `DB::afterCommit()` agar worker tidak pernah memproses tiket sebelum transaksi database benar-benar tersimpan.
3. **Custom Service Worker (`/sw.js`) dibanding plugin PWA generasi build-time**:
   Memberikan kontrol eksplisit agar `/api/*` dan metode non-GET selalu **Network-Only** (mencegah stale state pada status scan gerbang), sementara aset App Shell memakai **Stale-While-Revalidate** dan navigasi memiliki fallback `/offline`.
4. **Runtime API Proxy di Next.js (`/api/[...path]/route.ts`)**:
   Browser dan PWA selalu memanggil origin yang sama (`/api/*`), lalu Next.js server meneruskan request ke `INTERNAL_API_URL` (`http://backend:8000` di dalam jaringan Docker). Ini menghilangkan masalah CORS dan perbedaan host `localhost` vs nama service Docker.
5. **QR Code PNG via GD + `chillerlan/php-qrcode` di dalam DomPDF**:
   Menghasilkan gambar QR PNG base64 langsung tanpa ketergantungan ekstensi `imagick` ataupun eksekusi JavaScript eksternal, sehingga rendering PDF di Alpine Linux container cepat, deterministik, dan aman.
