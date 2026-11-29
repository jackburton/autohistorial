import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  FileText,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORIAS_REGISTRO, getCategoryStyle } from '../constants/maintenance';
import {
  diffDaysISO,
  formatDateES,
  formatDateLongES,
  formatEuro,
  formatKm,
  getTodayISO,
} from '../utils/formatters';

function getWarrantySummary(record, today) {
  if (!record.garantia?.tieneGarantia || !record.garantia?.fechaFin) {
    return { label: 'Sin garantía', isActive: false, hasWarranty: false };
  }
  const days = diffDaysISO(today, record.garantia.fechaFin);
  if (days !== null && days >= 0) {
    return {
      label: `Vigente hasta ${formatDateES(record.garantia.fechaFin)}`,
      isActive: true,
      hasWarranty: true,
    };
  }
  return {
    label: `Caducada (${formatDateES(record.garantia.fechaFin)})`,
    isActive: false,
    hasWarranty: true,
  };
}

export default function HistoryPrintView({
  vehicle,
  records,
  onOpenInvoice,
  onEditRecord,
}) {
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [query, setQuery] = useState('');
  const today = getTodayISO();

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records
      .filter((r) => {
        if (categoryFilter !== 'todas' && r.categoria !== categoryFilter) return false;
        if (!q) return true;
        return (
          r.titulo?.toLowerCase().includes(q) ||
          r.categoria?.toLowerCase().includes(q) ||
          r.factura?.nombreLegible?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const cmp = a.fecha.localeCompare(b.fecha);
        return sortOrder === 'desc' ? -cmp : cmp;
      });
  }, [records, categoryFilter, query, sortOrder]);

  const totalSpent = filteredRecords.reduce((acc, r) => acc + (Number(r.coste) || 0), 0);

  return (
    <div className="print-container space-y-4">
      {/* Cabecera solo visible al imprimir / guardar PDF */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Informe de Mantenimiento · AutoHistorial
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {vehicle?.alias || 'Vehículo'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {[
                vehicle?.matricula ? `Matrícula: ${vehicle.matricula}` : null,
                vehicle?.anio ? `Año: ${vehicle.anio}` : null,
                vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
                  ? `Kilometraje actual: ${formatKm(vehicle.kmActuales)}`
                  : null,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>Fecha de emisión</p>
            <p className="font-bold text-slate-800">{formatDateLongES(today)}</p>
            <p className="mt-1">
              {filteredRecords.length} registros · Total: {formatEuro(totalSpent)}
            </p>
          </div>
        </div>
      </div>

      {/* Controles interactivos (ocultos al imprimir) */}
      <div className="no-print rounded-3xl border border-slate-200/90 bg-white p-4 shadow-soft space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Historial completo</h2>
            <p className="text-xs text-slate-500">
              {filteredRecords.length} intervenciones · {formatEuro(totalSpent)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar reparación, factura..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            <span>{sortOrder === 'desc' ? 'Recientes' : 'Antiguos'}</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilter('todas')}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              categoryFilter === 'todas'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Todas
          </button>
          {CATEGORIAS_REGISTRO.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                categoryFilter === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-700">No hay registros que mostrar</p>
          <p className="mt-1 text-xs text-slate-500">
            Prueba a limpiar los filtros o añade el primer mantenimiento del vehículo.
          </p>
        </div>
      ) : (
        <>
          {/* Cronograma móvil (oculto al imprimir y en pantallas md+) */}
          <div className="no-print space-y-2.5 md:hidden">
            {filteredRecords.map((rec) => {
              const w = getWarrantySummary(rec, today);
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-soft"
                >
                  <button
                    type="button"
                    onClick={() => onEditRecord(rec)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">
                        {formatDateES(rec.fecha)}
                      </span>
                      <span className="text-xs font-extrabold text-slate-800">
                        {formatKm(rec.km)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${getCategoryStyle(
                          rec.categoria
                        )}`}
                      >
                        {rec.categoria}
                      </span>
                      {rec.coste !== null && rec.coste !== undefined && (
                        <span className="text-xs font-bold text-slate-700">
                          {formatEuro(rec.coste)}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-sm font-bold text-slate-900">{rec.titulo}</p>
                  </button>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        w.isActive
                          ? 'text-emerald-700'
                          : w.hasWarranty
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {w.hasWarranty && <ShieldCheck className="h-3.5 w-3.5" />}
                      {w.label}
                    </span>

                    {rec.factura ? (
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(rec.factura)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span className="max-w-[160px] truncate">
                          {rec.factura.nombreLegible || rec.factura.nombreArchivo}
                        </span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Sin factura</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabla limpia (visible en escritorio y SIEMPRE al imprimir) */}
          <div className="hidden overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft md:block print:block print:rounded-none print:border-0 print:shadow-none">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 print:bg-slate-100">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Kilómetros</th>
                  <th className="px-4 py-3">Concepto / Reparación</th>
                  <th className="px-4 py-3">Garantía</th>
                  <th className="px-4 py-3">Factura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const w = getWarrantySummary(rec, today);
                  return (
                    <tr
                      key={rec.id}
                      onClick={() => onEditRecord(rec)}
                      className="print-break-avoid cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                        {formatDateES(rec.fecha)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {formatKm(rec.km)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{rec.titulo}</p>
                        <p className="text-[11px] text-slate-500">
                          {rec.categoria}
                          {rec.coste !== null && rec.coste !== undefined
                            ? ` · ${formatEuro(rec.coste)}`
                            : ''}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`font-semibold ${
                            w.isActive
                              ? 'text-emerald-700'
                              : w.hasWarranty
                                ? 'text-slate-500'
                                : 'text-slate-400'
                          }`}
                        >
                          {w.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {rec.factura ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenInvoice(rec.factura);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline print:text-slate-800 print:no-underline"
                          >
                            <FileText className="no-print h-3.5 w-3.5 shrink-0" />
                            <span>{rec.factura.nombreLegible || rec.factura.nombreArchivo}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
