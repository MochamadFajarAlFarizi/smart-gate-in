'use client';

import { useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { ApiClientError, createTicket } from '@/lib/api';
import type { Ticket } from '@/lib/types';

interface CreateTicketModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

const GATE_LANES = ['GATE-01', 'GATE-02', 'GATE-03', 'GATE-04'];

export function CreateTicketModal({ open, onClose, onCreated }: CreateTicketModalProps) {
  const [containerNumber, setContainerNumber] = useState('');
  const [truckPlate, setTruckPlate] = useState('');
  const [driverName, setDriverName] = useState('');
  const [cargoDescription, setCargoDescription] = useState('');
  const [gateLane, setGateLane] = useState('GATE-01');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const response = await createTicket({
        container_number: containerNumber.trim().toUpperCase(),
        truck_plate: truckPlate.trim().toUpperCase(),
        driver_name: driverName.trim(),
        cargo_description: cargoDescription.trim() || undefined,
        gate_lane: gateLane,
      });

      setContainerNumber('');
      setTruckPlate('');
      setDriverName('');
      setCargoDescription('');
      setGateLane('GATE-01');
      onCreated(response.data);
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        setFieldErrors(error.errors ?? {});
      } else {
        setErrorMessage('Gagal membuat tiket. Pastikan backend aktif.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[#EAE2D9] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#EFE8E0] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#1C1917]">Buat Tiket Gate-In Baru</h2>
            <p className="text-xs text-[#786D66]">
              Sistem akan menghasilkan kode tiket unik &amp; QR Code Gate Pass PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#786D66] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {errorMessage && (
            <div className="rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
              Nomor Kontainer / Muatan *
            </label>
            <input
              type="text"
              required
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              placeholder="Contoh: MSCU4829103 (atau awali RETRY... untuk demo retry)"
              value={containerNumber}
              onChange={(e) => setContainerNumber(e.target.value)}
              className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
            />
            {fieldErrors.container_number && (
              <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.container_number[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                No. Polisi Truk *
              </label>
              <input
                type="text"
                required
                autoCapitalize="characters"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                placeholder="B 9124 UYZ"
                value={truckPlate}
                onChange={(e) => setTruckPlate(e.target.value)}
                className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
              />
              {fieldErrors.truck_plate && (
                <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.truck_plate[0]}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                Jalur Gerbang
              </label>
              <select
                value={gateLane}
                onChange={(e) => setGateLane(e.target.value)}
                className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
              >
                {GATE_LANES.map((lane) => (
                  <option key={lane} value={lane}>
                    {lane}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
              Nama Sopir *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Budi Santoso"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
            />
            {fieldErrors.driver_name && (
              <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.driver_name[0]}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
              Deskripsi Muatan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: 40ft HC - Suku Cadang Otomotif"
              value={cargoDescription}
              onChange={(e) => setCargoDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#EFE8E0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2D9CE] px-4 py-2 text-[13px] font-medium text-[#3D342F] hover:bg-[#FAF8F5]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6B4235] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#573429] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>{submitting ? 'Menyimpan...' : 'Buat Tiket'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
