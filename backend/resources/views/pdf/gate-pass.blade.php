<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Gate Pass - {{ $ticket->ticket_code }}</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 11px;
            color: #0f172a;
            background: #ffffff;
            padding: 18px;
        }
        .card {
            border: 1.5px solid #1e293b;
            border-radius: 6px;
            overflow: hidden;
        }
        .header {
            background-color: #0f172a;
            color: #ffffff;
            padding: 14px 16px;
        }
        .header-top {
            font-size: 9px;
            letter-spacing: 1.2px;
            text-transform: uppercase;
            color: #38bdf8;
            margin-bottom: 4px;
        }
        .header-title {
            font-size: 16px;
            font-weight: bold;
            letter-spacing: 0.4px;
        }
        .header-sub {
            font-size: 10px;
            color: #cbd5e1;
            margin-top: 2px;
        }
        .qr-section {
            text-align: center;
            padding: 16px 14px 12px;
            background-color: #f8fafc;
            border-bottom: 1px dashed #94a3b8;
        }
        .qr-box {
            display: inline-block;
            padding: 8px;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
        }
        .qr-box img {
            width: 155px;
            height: 155px;
            display: block;
        }
        .ticket-code {
            margin-top: 10px;
            font-size: 15px;
            font-weight: bold;
            letter-spacing: 1px;
            color: #0f172a;
        }
        .status-badge {
            display: inline-block;
            margin-top: 6px;
            padding: 3px 10px;
            font-size: 9px;
            font-weight: bold;
            border-radius: 12px;
            letter-spacing: 0.6px;
        }
        .status-pending {
            background-color: #fef3c7;
            color: #92400e;
            border: 1px solid #f59e0b;
        }
        .status-scanned {
            background-color: #d1fae5;
            color: #065f46;
            border: 1px solid #10b981;
        }
        .details {
            padding: 14px 16px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        td {
            padding: 7px 4px;
            border-bottom: 1px solid #e2e8f0;
            vertical-align: top;
        }
        tr:last-child td {
            border-bottom: none;
        }
        .label {
            width: 38%;
            color: #475569;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .value {
            width: 62%;
            color: #0f172a;
            font-size: 11px;
            font-weight: bold;
        }
        .footer {
            background-color: #f1f5f9;
            border-top: 1px solid #cbd5e1;
            padding: 10px 16px;
            font-size: 9px;
            color: #475569;
            line-height: 1.45;
        }
        .footer-meta {
            margin-top: 6px;
            color: #64748b;
            font-size: 8.5px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <div class="header-top">TEMPAT PENIMBUNAN SEMENTARA (TPS)</div>
            <div class="header-title">SMART GATE-IN PASS</div>
            <div class="header-sub">Dokumen Validasi Penerimaan Muatan &amp; Kontainer</div>
        </div>

        <div class="qr-section">
            <div class="qr-box">
                <img src="{{ $qrCodeDataUri }}" alt="QR Code {{ $ticket->ticket_code }}">
            </div>
            <div class="ticket-code">{{ $ticket->ticket_code }}</div>
            <div class="status-badge {{ $ticket->status === 'SCANNED_IN' ? 'status-scanned' : 'status-pending' }}">
                STATUS: {{ $ticket->status }}
            </div>
        </div>

        <div class="details">
            <table>
                <tr>
                    <td class="label">Nomor Kontainer</td>
                    <td class="value">{{ $ticket->container_number }}</td>
                </tr>
                <tr>
                    <td class="label">No. Polisi Truk</td>
                    <td class="value">{{ $ticket->truck_plate }}</td>
                </tr>
                <tr>
                    <td class="label">Nama Sopir</td>
                    <td class="value">{{ $ticket->driver_name }}</td>
                </tr>
                <tr>
                    <td class="label">Jalur Gerbang</td>
                    <td class="value">{{ $ticket->gate_lane }}</td>
                </tr>
                <tr>
                    <td class="label">Deskripsi Muatan</td>
                    <td class="value">{{ $ticket->cargo_description ?: '-' }}</td>
                </tr>
                <tr>
                    <td class="label">Dibuat Pada</td>
                    <td class="value">{{ $ticket->created_at?->format('d M Y H:i:s') }} WIB</td>
                </tr>
                <tr>
                    <td class="label">Waktu Gate-In</td>
                    <td class="value">
                        {{ $ticket->scanned_in_at ? $ticket->scanned_in_at->format('d M Y H:i:s').' WIB' : 'Belum Gate-In (PENDING)' }}
                    </td>
                </tr>
            </table>
        </div>

        <div class="footer">
            <strong>Instruksi Gerbang:</strong> Tunjukkan QR Code pada dokumen ini kepada petugas atau scanner gerbang masuk TPS.
            Tiket ini hanya berlaku untuk <strong>1 (satu) kali</strong> pemindaian Gate-In.
            <div class="footer-meta">
                Dicetak pada: {{ $generatedAt }} &bull; Terminal Code: TPS-PLK-01
            </div>
        </div>
    </div>
</body>
</html>
