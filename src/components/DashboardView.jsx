import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Gauge,
  Plus,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { getCategoryStyle } from '../constants/maintenance';
import { diffDaysISO, formatDateES, formatEuro, formatKm, getTodayISO } from '../utils/formatters';

export default function DashboardView({
  vehicle,
  records,
  predictions,
  onOpenOdometer,
  onOpenNewRecord,
  onEditRecord,
  onOpenInvoice,
  onNavigate,
}) {
  const today = getTodayISO();

  const urgentPredictions = predictions
    .filter((p) => p.estado === 'vencido' || p.estado === 'pronto')
    .sort((a, b) => (a.diasRestantes ?? 9999) - (b.diasRestantes ?? 9999));

  const nextPrediction =
    urgentPredictions[0] ||
    predictions
      .filter((p) => p.fechaSugerida)
      .sort((a, b) => a.fechaSugerida.localeCompare(b.fechaSugerida))[0];

  const activeWarranties = records.filter((r) => {
    if (!r.garantia?.tieneGarantia || !r.garantia?.fechaFin) return false;
    const days = diffDaysISO(today, r.garantia.fechaFin);
    return days !== null && days >= 0;
  });

  const totalCost = records.reduce((acc, r) => acc + (Number(r.coste) || 0), 0);

  return (
    <div className="space-y-4">
      {/* Tarjeta principal de Odómetro - ultra accesible para 1 mano */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white shadow-lg shadow-blue-600/20">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-50">
              <Gauge className="h-3.5 w-3.5" />
              Kilometraje actual
            </span>
            <p className="mt-2.5 text-3xl font-extrabold tracking-tight">
              {vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
                ? formatKm(vehicle.kmActuales)
                : 'Sin registrar'}
            </p>
            <p className="mt-1 text-xs text-blue-100">
              {[vehicle?.matricula, vehicle?.anio].filter(Boolean).join(' · ') ||
                'Actualiza el marcador para ajustar tus próximas revisiones'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onOpenOdometer}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-blue-700 shadow-sm transition active:scale-[0.98] hover:bg-blue-50"
          >
            <Gauge className="h-4 w-4" />
            <span>Actualizar kilómetros actuales</span>
          </button>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('garantias')}
          className="flex flex-col items-start rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-soft transition active:scale-[0.98] hover:border-emerald-300"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900">{activeWarranties.length}</p>
          <p className="text-xs font-medium text-slate-500">
            {activeWarranties.length === 1 ? 'Garantía vigente' : 'Garantías vigentes'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('historial')}
          className="flex flex-col items-start rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-soft transition active:scale-[0.98] hover:border-blue-300"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Wrench className="h-5 w-5" />
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900">{records.length}</p>
          <p className="text-xs font-medium text-slate-500">
            Registros · {formatEuro(totalCost)}
          </p>
        </button>
      </div>

      {/* Aviso precavido de próximas revisiones */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Próxima revisión sugerida</h2>
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Ver plan completo
          </button>
        </div>

        {urgentPredictions.length > 0 ? (
          <div className="space-y-2.5">
            {urgentPredictions.slice(0, 2).map((pred) => {
              const isOverdue = pred.estado === 'vencido';
              return (
                <button
                  key={pred.planItem.id}
                  type="button"
                  onClick={() => onNavigate('plan')}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    isOverdue
                      ? 'border-red-200 bg-red-50/70'
                      : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <AlertTriangle
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      isOverdue ? 'text-red-600' : 'text-amber-600'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {pred.planItem.nombre}
                      </p>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          isOverdue
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isOverdue ? 'Vencido' : 'Revisar pronto'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{pred.avisoKilometraje}</p>
                    {pred.fechaSugerida && (
                      <p className="mt-1 text-[11px] font-semibold text-slate-500">
                        Fecha estimada: {formatDateES(pred.fechaSugerida)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : nextPrediction ? (
          <button
            type="button"
            onClick={() => onNavigate('plan')}
            className="flex w-full items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-left"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">
                {nextPrediction.planItem.nombre}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Estimada para {formatDateES(nextPrediction.fechaSugerida)}
                {nextPrediction.kmRestantes !== null
                  ? ` · Quedan ${formatKm(Math.max(0, nextPrediction.kmRestantes))}`
                  : ''}
              </p>
            </div>
            <Clock className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        ) : (
          <p className="text-xs text-slate-500">
            Configura tu plan de mantenimiento para recibir predicciones precavidas.
          </p>
        )}
      </div>

      {/* Últimos movimientos */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Últimos registros</h2>
          <button
            type="button"
            onClick={onOpenNewRecord}
            className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nuevo</span>
          </button>
        </div>

        {records.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">Aún no hay registros</p>
            <p className="mt-1 text-xs text-slate-500">
              Pulsa “+ Nuevo registro” para anotar un cambio de aceite, ITV o reparación en segundos.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-slate-200 hover:bg-slate-100/70"
              >
                <button
                  type="button"
                  onClick={() => onEditRecord(rec)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${getCategoryStyle(
                        rec.categoria
                      )}`}
                    >
                      {rec.categoria}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {formatDateES(rec.fecha)}
                    </span>
                    {rec.garantia?.tieneGarantia && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
                        <ShieldCheck className="h-3 w-3" />
                        Garantía
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                    {rec.titulo}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {[
                      rec.km !== null && rec.km !== undefined ? formatKm(rec.km) : null,
                      rec.coste !== null && rec.coste !== undefined ? formatEuro(rec.coste) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Sin km ni coste'}
                  </p>
                </button>

                {rec.factura && (
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(rec.factura)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
                    title={rec.factura.nombreLegible || 'Ver factura'}
                  >
                    <FileText className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
