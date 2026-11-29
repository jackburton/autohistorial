import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  Gauge,
  Plus,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import CalendarButtons from './CalendarButtons';
import {
  CATEGORIAS_REGISTRO,
  PLAN_MANTENIMIENTO_POR_DEFECTO,
  SUGERENCIAS_PLAN_MANTENIMIENTO,
} from '../constants/maintenance';
import { buildRevisionCalendarPayload } from '../services/calendarService';
import { formatDateES, formatKm, generateId } from '../utils/formatters';

function getStatusBadge(estado) {
  switch (estado) {
    case 'vencido':
      return {
        label: 'Vencido / Revisar ya',
        classes: 'bg-red-100 text-red-700 border-red-200',
        cardBorder: 'border-red-200',
      };
    case 'pronto':
      return {
        label: 'Próximo · Precaución',
        classes: 'bg-amber-100 text-amber-800 border-amber-200',
        cardBorder: 'border-amber-200',
      };
    case 'al_dia':
      return {
        label: 'Al día',
        classes: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        cardBorder: 'border-slate-200',
      };
    default:
      return {
        label: 'Sin historial previo',
        classes: 'bg-slate-100 text-slate-600 border-slate-200',
        cardBorder: 'border-slate-200',
      };
  }
}

export default function MaintenancePlanView({
  vehicle,
  plan,
  predictions,
  onSavePlan,
  onOpenOdometer,
  onQuickRegisterPlanItem,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Otro');
  const [editKm, setEditKm] = useState('');
  const [editMeses, setEditMeses] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Aire acondicionado');
  const [customKm, setCustomKm] = useState('');
  const [customMeses, setCustomMeses] = useState('24');

  const [showOptions, setShowOptions] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [monthlyKmInput, setMonthlyKmInput] = useState(
    plan?.kmMensualesEstimados ? String(plan.kmMensualesEstimados) : ''
  );

  const allItems = plan?.items || [];
  const pausedItems = useMemo(
    () => allItems.filter((it) => it.activo === false),
    [allItems]
  );

  function startEdit(item) {
    setEditingId(item.id);
    setEditName(item.nombre || '');
    setEditCategory(item.categoriasRelacionadas?.[0] || 'Otro');
    setEditKm(item.intervaloKm ? String(item.intervaloKm) : '');
    setEditMeses(item.intervaloMeses ? String(item.intervaloMeses) : '');
    setEditActive(item.activo !== false);
    setConfirmDeleteId(null);
  }

  function saveItemChanges(itemId) {
    if (!editName.trim()) return;
    const nextItems = allItems.map((it) => {
      if (it.id !== itemId) return it;
      return {
        ...it,
        nombre: editName.trim(),
        categoriasRelacionadas: [editCategory],
        intervaloKm: editKm !== '' && Number(editKm) > 0 ? Number(editKm) : null,
        intervaloMeses: editMeses !== '' && Number(editMeses) > 0 ? Number(editMeses) : null,
        activo: editActive,
      };
    });
    onSavePlan({ ...plan, items: nextItems });
    setEditingId(null);
    setConfirmDeleteId(null);
  }

  function toggleItemActive(itemId) {
    const nextItems = allItems.map((it) =>
      it.id === itemId ? { ...it, activo: it.activo === false } : it
    );
    onSavePlan({ ...plan, items: nextItems });
    if (editingId === itemId) setEditingId(null);
  }

  function deletePlanItem(itemId) {
    if (confirmDeleteId !== itemId) {
      setConfirmDeleteId(itemId);
      return;
    }
    const nextItems = allItems.filter((it) => it.id !== itemId);
    onSavePlan({ ...plan, items: nextItems });
    setEditingId(null);
    setConfirmDeleteId(null);
  }

  function handleSaveMonthlyRate(e) {
    e.preventDefault();
    onSavePlan({
      ...plan,
      kmMensualesEstimados:
        monthlyKmInput !== '' && Number(monthlyKmInput) > 0 ? Number(monthlyKmInput) : null,
    });
    setShowOptions(false);
  }

  function handleResetSuggestedPlan() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onSavePlan({
      ...plan,
      items: PLAN_MANTENIMIENTO_POR_DEFECTO.map((it) => ({ ...it })),
    });
    setConfirmReset(false);
    setShowOptions(false);
    setEditingId(null);
  }

  function applySuggestion(sug) {
    setCustomName(sug.nombre);
    setCustomCategory(sug.categoria);
    setCustomKm(sug.km);
    setCustomMeses(sug.meses);
  }

  function handleAddCustomItem(e) {
    e.preventDefault();
    if (!customName.trim()) return;
    const newItem = {
      id: generateId('planitem'),
      nombre: customName.trim(),
      categoriasRelacionadas: [customCategory],
      intervaloKm: customKm !== '' && Number(customKm) > 0 ? Number(customKm) : null,
      intervaloMeses: customMeses !== '' && Number(customMeses) > 0 ? Number(customMeses) : null,
      activo: true,
    };
    onSavePlan({
      ...plan,
      items: [...allItems, newItem],
    });
    setCustomName('');
    setCustomKm('');
    setCustomMeses('12');
    setShowAddCustom(false);
  }

  const orderedPredictions = [...predictions].sort((a, b) => {
    const priority = { vencido: 0, pronto: 1, al_dia: 2, sin_datos: 3 };
    if (priority[a.estado] !== priority[b.estado]) {
      return priority[a.estado] - priority[b.estado];
    }
    return (a.fechaSugerida || '9999-12-31').localeCompare(b.fechaSugerida || '9999-12-31');
  });

  return (
    <div className="space-y-4">
      {/* Cabecera explicativa + acceso a odómetro y gestión del plan */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Plan de Mantenimiento y Revisiones
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Elige qué elementos controlar, ajusta sus plazos en km/meses o añade nuevos apartados como aire acondicionado.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowOptions((v) => !v);
              setConfirmReset(false);
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            title="Opciones del plan"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenOdometer}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Odómetro: {formatKm(vehicle?.kmActuales)}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddCustom((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
              showAddCustom
                ? 'bg-slate-900 text-white'
                : 'border border-blue-200 bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Añadir elemento</span>
          </button>
          <span className="ml-auto text-[11px] font-semibold text-slate-400">
            {orderedPredictions.length} activos
            {pausedItems.length > 0 ? ` · ${pausedItems.length} sin controlar` : ''}
          </span>
        </div>

        {showOptions && (
          <div className="mt-3 space-y-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5">
            <form onSubmit={handleSaveMonthlyRate} className="space-y-2">
              <label className="block text-xs font-semibold text-blue-900">
                Uso mensual estimado (opcional, km/mes)
              </label>
              <p className="text-[11px] text-blue-700">
                Si lo dejas vacío, se calcula automáticamente de forma prudente con tu historial (mín. ~1.050 km/mes).
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="100"
                  value={monthlyKmInput}
                  onChange={(e) => setMonthlyKmInput(e.target.value)}
                  placeholder="Ej. 1200"
                  className="flex-1 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Aplicar
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between gap-2 border-t border-blue-200/70 pt-2.5">
              <span className="text-[11px] text-slate-600">
                ¿Quieres cargar la lista recomendada (incluye Aire acond. y filtros separados)?
              </span>
              <button
                type="button"
                onClick={handleResetSuggestedPlan}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  confirmReset
                    ? 'bg-red-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{confirmReset ? 'Confirmar' : 'Restablecer'}</span>
              </button>
            </div>
          </div>
        )}

        {showAddCustom && (
          <form
            onSubmit={handleAddCustomItem}
            className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">Añadir elemento al plan</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Elige una sugerencia rápida o escribe el tuyo propio:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGERENCIAS_PLAN_MANTENIMIENTO.map((sug) => (
                  <button
                    key={sug.nombre}
                    type="button"
                    onClick={() => applySuggestion(sug)}
                    className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                      customName === sug.nombre
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    + {sug.nombre}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Nombre del apartado *
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Ej. Aire acondicionado, Filtro de aire..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Categoría asociada
                </label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                >
                  {CATEGORIAS_REGISTRO.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Cada cuántos km (opc.)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customKm}
                  onChange={(e) => setCustomKm(e.target.value)}
                  placeholder="Ej. 15000 (vacío = no)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Cada cuántos meses (opc.)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={customMeses}
                  onChange={(e) => setCustomMeses(e.target.value)}
                  placeholder="Ej. 12 o 24"
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddCustom(false)}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
              >
                Añadir al plan
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Lista de apartados activos */}
      {orderedPredictions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-700">No hay elementos activos en el plan</p>
          <p className="mt-1 text-xs text-slate-500">
            Pulsa “Añadir elemento” arriba o reactiva alguno de los elementos pausados abajo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {orderedPredictions.map((pred) => {
            const { planItem } = pred;
            const badge = getStatusBadge(pred.estado);
            const isEditing = editingId === planItem.id;
            const calPayload = pred.fechaSugerida
              ? buildRevisionCalendarPayload(pred, vehicle)
              : null;

            const maxProgress = Math.min(
              100,
              Math.max(0, pred.progresoKm ?? 0, pred.progresoTiempo ?? 0)
            );

            return (
              <div
                key={planItem.id}
                className={`rounded-3xl border bg-white p-4 shadow-soft ${badge.cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{planItem.nombre}</h3>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Intervalo:{' '}
                      <span className="font-semibold text-slate-700">
                        {[
                          planItem.intervaloKm ? formatKm(planItem.intervaloKm) : null,
                          planItem.intervaloMeses ? `${planItem.intervaloMeses} meses` : null,
                        ]
                          .filter(Boolean)
                          .join(' o ') || 'Sin configurar'}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleItemActive(planItem.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                      title="Dejar de controlar este elemento"
                      aria-label={`Dejar de controlar ${planItem.nombre}`}
                    >
                      <EyeOff className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingId(null) : startEdit(planItem))}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                        isEditing
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Editar o eliminar elemento"
                      aria-label={`Configurar ${planItem.nombre}`}
                    >
                      <Settings2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Editor completo del apartado (nombre, categoría, km, meses, pausar o eliminar) */}
                {isEditing && (
                  <div className="mt-3 space-y-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Nombre del elemento
                        </label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Categoría de registro
                        </label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                        >
                          {CATEGORIAS_REGISTRO.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Cada cuántos km
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={editKm}
                          onChange={(e) => setEditKm(e.target.value)}
                          placeholder="Vacío = sin límite"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Cada cuántos meses
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={editMeses}
                          onChange={(e) => setEditMeses(e.target.value)}
                          placeholder="Ej. 6, 12, 24"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[3500, 7000, 15000, 20000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEditKm(String(preset))}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          {preset.toLocaleString('es-ES')} km
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setEditKm('')}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100"
                      >
                        Sin km
                      </button>
                    </div>

                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Controlar este mantenimiento
                      </span>
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                    </label>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => deletePlanItem(planItem.id)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          confirmDeleteId === planItem.id
                            ? 'bg-red-600 text-white'
                            : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>
                          {confirmDeleteId === planItem.id ? 'Confirmar borrado' : 'Eliminar'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => saveItemChanges(planItem.id)}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                      >
                        Guardar cambios
                      </button>
                    </div>
                  </div>
                )}

                {/* Datos de predicción */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3">
                  <div>
                    <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Próxima fecha estimada
                    </span>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                      {pred.fechaSugerida ? formatDateES(pred.fechaSugerida) : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {pred.kmObjetivo ? 'Límite / Restante' : 'Último registro'}
                    </span>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                      {pred.kmObjetivo
                        ? pred.kmRestantes !== null
                          ? pred.kmRestantes <= 0
                            ? `Superado (${formatKm(Math.abs(pred.kmRestantes))})`
                            : `Faltan ${formatKm(pred.kmRestantes)}`
                          : formatKm(pred.kmObjetivo)
                        : pred.ultimoRegistro
                          ? formatDateES(pred.ultimoRegistro.fecha)
                          : 'Ninguno'}
                    </p>
                  </div>
                </div>

                {(pred.progresoKm !== null || pred.progresoTiempo !== null) && (
                  <div className="mt-2.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pred.estado === 'vencido'
                            ? 'bg-red-500'
                            : pred.estado === 'pronto'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${maxProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {pred.avisoKilometraje && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs ${
                      pred.estado === 'vencido'
                        ? 'bg-red-50 text-red-700'
                        : pred.estado === 'pronto'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-slate-50 text-slate-600'
                    }`}
                  >
                    {pred.estado === 'vencido' || pred.estado === 'pronto' ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    )}
                    <span>{pred.avisoKilometraje}</span>
                  </div>
                )}

                {pred.ultimoRegistro && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Última vez: {formatDateES(pred.ultimoRegistro.fecha)}
                    {pred.ultimoRegistro.km !== null && pred.ultimoRegistro.km !== undefined
                      ? ` con ${formatKm(pred.ultimoRegistro.km)}`
                      : ''}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  {calPayload && <CalendarButtons payload={calPayload} compact />}
                  <button
                    type="button"
                    onClick={() => onQuickRegisterPlanItem(planItem)}
                    className="mt-2 inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{pred.ultimoRegistro ? 'Registrar nuevo' : 'Registrar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Elementos pausados / no controlados */}
      {pausedItems.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white/80 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Elementos sin controlar ({pausedItems.length})
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Estos apartados están pausados y no generan avisos. Puedes activarlos o eliminarlos cuando quieras.
          </p>
          <div className="mt-3 space-y-2">
            {pausedItems.map((it) => (
              <div
                key={it.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-700">{it.nombre}</p>
                  <p className="text-[11px] text-slate-400">
                    {[
                      it.intervaloKm ? formatKm(it.intervaloKm) : null,
                      it.intervaloMeses ? `${it.intervaloMeses} meses` : null,
                    ]
                      .filter(Boolean)
                      .join(' o ') || 'Sin intervalo'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleItemActive(it.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Controlar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePlanItem(it.id)}
                    className={`flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition ${
                      confirmDeleteId === it.id
                        ? 'bg-red-600 text-white'
                        : 'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                    }`}
                    title="Eliminar elemento"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmDeleteId === it.id && <span>Confirmar</span>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
