import React from 'react';
import { Car, Check, Pencil, Plus, X } from 'lucide-react';
import { formatKm } from '../utils/formatters';

export default function VehicleSwitcher({
  vehicles,
  activeVehicleId,
  onSelect,
  onAddNew,
  onEditVehicle,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-sheet sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Tus vehículos</h2>
            <p className="text-xs text-slate-500">Cambia rápido o añade otro vehículo</p>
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

        <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
          {vehicles.map((v) => {
            const isSelected = v.vehiculo_id === activeVehicleId;
            return (
              <div
                key={v.vehiculo_id}
                className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(v.vehiculo_id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Car className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">{v.alias}</p>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {[v.matricula, v.anio, formatKm(v.kmActuales)]
                        .filter((item) => item && item !== '—')
                        .join(' · ') || 'Sin detalles adicionales'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onEditVehicle(v)}
                  className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  aria-label={`Editar ${v.alias}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-300 bg-blue-50/50 py-3.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50 safe-bottom"
        >
          <Plus className="h-4 w-4" />
          <span>Añadir otro vehículo</span>
        </button>
      </div>
    </div>
  );
}
