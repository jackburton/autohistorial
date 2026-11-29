import React, { useState } from 'react';
import { Gauge, X } from 'lucide-react';
import { formatKm } from '../utils/formatters';

export default function OdometerSheet({ vehicle, onSave, onClose }) {
  const initialKm =
    vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
      ? Number(vehicle.kmActuales)
      : 0;
  const [kmInput, setKmInput] = useState(
    vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
      ? String(vehicle.kmActuales)
      : ''
  );

  function addDelta(delta) {
    const current = kmInput === '' ? initialKm : Number(kmInput) || 0;
    setKmInput(String(Math.max(0, current + delta)));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (kmInput === '') return;
    onSave(Number(kmInput));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-sheet sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Actualizar kilómetros</h2>
              <p className="text-xs text-slate-500">
                {vehicle?.alias} · Actual: {formatKm(vehicle?.kmActuales)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Nuevo kilometraje del marcador
            </label>
            <div className="relative">
              <input
                type="number"
                inputMode="numeric"
                min="0"
                required
                autoFocus
                value={kmInput}
                onChange={(e) => setKmInput(e.target.value)}
                placeholder="Ej. 85400"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 pr-14 text-2xl font-extrabold tracking-tight text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                km
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[100, 500, 1000, 5000].map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => addDelta(step)}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition active:scale-95 hover:bg-slate-100"
              >
                +{step.toLocaleString('es-ES')}
              </button>
            ))}
          </div>

          <p className="rounded-2xl bg-blue-50/80 px-3.5 py-2.5 text-xs text-blue-800">
            Al guardar, las fechas estimadas de tus próximas revisiones se recalcularán automáticamente según este kilometraje.
          </p>

          <button
            type="submit"
            className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition active:scale-[0.98] hover:bg-blue-700 safe-bottom"
          >
            Guardar kilometraje
          </button>
        </form>
      </div>
    </div>
  );
}
