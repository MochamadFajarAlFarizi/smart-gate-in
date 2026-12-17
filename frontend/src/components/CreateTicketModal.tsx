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
        container_number: containerNumber,
        truck_plate: truckPlate,
        driver_name: driverName,
        cargo_description: cargoDescription || undefined,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Buat Tiket Gate-In Baru</h2>
            <p className="text-xs text-slate-500">
              Sistem akan menghasilkan kode tiket unik &amp; QR Code Gate Pass PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {errorMessage && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nomor Kontainer / Muatan *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: MSCU4829103 (atau awali RETRY... untuk demo retry)"
              value={containerNumber}
              onChange={(e) => setContainerNumber(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {fieldErrors.container_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.container_number[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                No. Polisi Truk *
              </label>
              <input
                type="text"
                required
                placeholder="B 9124 UYZ"
                value={truckPlate}
                onChange={(e) => setTruckPlate(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              {fieldErrors.truck_plate && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.truck_plate[0]}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Jalur Gerbang
              </label>
              <select
                value={gateLane}
                onChange={(e) => setGateLane(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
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
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nama Sopir *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Budi Santoso"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
            {fieldErrors.driver_name && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.driver_name[0]}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Deskripsi Muatan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: 40ft HC - Suku Cadang Otomotif"
              value={cargoDescription}
              onChange={(e) => setCargoDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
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
