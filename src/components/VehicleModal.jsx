import React, { useState } from 'react';
import { Car, Trash2, X } from 'lucide-react';

export default function VehicleModal({ vehicle, onSave, onDelete, onClose }) {
  const isEditing = Boolean(vehicle?.vehiculo_id);
  const [alias, setAlias] = useState(vehicle?.alias || '');
  const [matricula, setMatricula] = useState(vehicle?.matricula || '');
  const [anio, setAnio] = useState(vehicle?.anio ? String(vehicle.anio) : '');
  const [kmActuales, setKmActuales] = useState(
    vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
      ? String(vehicle.kmActuales)
      : ''
  );
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    if (!alias.trim()) {
      setError('Escribe al menos un alias o modelo (ej. "Mi Coche").');
      return;
    }
    onSave({
      vehiculo_id: vehicle?.vehiculo_id,
      alias,
      matricula,
      anio,
      kmActuales,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-sheet sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? 'Editar vehículo' : 'Añadir vehículo'}
              </h2>
              <p className="text-xs text-slate-500">Solo el nombre o modelo es obligatorio</p>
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Alias o modelo *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="Ej. Mi Coche, Golf TDI, Moto..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Matrícula (opc.)
              </label>
              <input
                type="text"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value.toUpperCase())}
                placeholder="1234 ABC"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm uppercase text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Año (opc.)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="1950"
                max="2035"
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                placeholder="2020"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Kilometraje actual (opc.)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={kmActuales}
              onChange={(e) => setKmActuales(e.target.value)}
              placeholder="Ej. 84500"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2 safe-bottom">
            {isEditing && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                  } else {
                    onDelete(vehicle.vehiculo_id);
                  }
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3.5 text-sm font-semibold transition ${
                  confirmDelete
                    ? 'bg-red-600 text-white'
                    : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                }`}
              >
                <Trash2 className="h-4 w-4" />
                <span>{confirmDelete ? 'Confirmar' : 'Eliminar'}</span>
              </button>
            )}
            <button
              type="submit"
              className="flex-1 rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition active:scale-[0.98] hover:bg-blue-700"
            >
              {isEditing ? 'Guardar cambios' : 'Guardar vehículo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
