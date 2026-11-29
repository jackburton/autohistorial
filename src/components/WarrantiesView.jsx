import React from 'react';
import { Download, Eye, FileText, ShieldAlert, ShieldCheck } from 'lucide-react';
import CalendarButtons from './CalendarButtons';
import { downloadFactura } from './InvoicePreviewModal';
import { getCategoryStyle } from '../constants/maintenance';
import { buildWarrantyCalendarPayload } from '../services/calendarService';
import { diffDaysISO, formatDateES, formatEuro, getTodayISO } from '../utils/formatters';

export default function WarrantiesView({ vehicle, records, onOpenInvoice, onEditRecord }) {
  const today = getTodayISO();

  const warrantyRecords = records
    .filter((r) => r.garantia?.tieneGarantia && r.garantia?.fechaFin)
    .map((r) => {
      const diasRestantes = diffDaysISO(today, r.garantia.fechaFin);
      const vigente = diasRestantes !== null && diasRestantes >= 0;
      return {
        record: r,
        diasRestantes,
        vigente,
      };
    });

  const vigentes = warrantyRecords
    .filter((w) => w.vigente)
    .sort((a, b) => a.diasRestantes - b.diasRestantes);

  const caducadas = warrantyRecords
    .filter((w) => !w.vigente)
    .sort((a, b) => b.diasRestantes - a.diasRestantes);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wide">Vigentes</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-900">{vigentes.length}</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-slate-500">
            <ShieldAlert className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wide">Caducadas</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-700">{caducadas.length}</p>
        </div>
      </div>

      {warrantyRecords.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">Sin garantías registradas</p>
          <p className="mt-1 text-xs text-slate-500">
            Al añadir una reparación o pieza nueva, activa “¿Tiene garantía?” para controlar sus días restantes y tener la factura a mano.
          </p>
        </div>
      ) : (
        <>
          {vigentes.length > 0 && (
            <section className="space-y-3">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
                Garantías vigentes ({vigentes.length})
              </h2>
              {vigentes.map(({ record, diasRestantes }) => {
                const soon = diasRestantes <= 30;
                const calPayload = buildWarrantyCalendarPayload(record, vehicle);

                return (
                  <div
                    key={record.id}
                    className={`rounded-3xl border bg-white p-4 shadow-soft ${
                      soon ? 'border-amber-300' : 'border-emerald-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${getCategoryStyle(
                              record.categoria
                            )}`}
                          >
                            {record.categoria}
                          </span>
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                              soon
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {diasRestantes === 0
                              ? 'VIGENTE · Vence hoy'
                              : `VIGENTE · Quedan ${diasRestantes} días`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEditRecord(record)}
                          className="mt-1.5 text-left text-sm font-bold text-slate-900 hover:underline"
                        >
                          {record.titulo}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Reparación: {formatDateES(record.fecha)} · Vence:{' '}
                          <span className="font-semibold text-slate-700">
                            {formatDateES(record.garantia.fechaFin)}
                          </span>
                          {record.coste !== null && record.coste !== undefined
                            ? ` · ${formatEuro(record.coste)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {/* Acceso directo a factura para reclamar */}
                    <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                      {record.factura ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                            <span className="truncate text-xs font-semibold text-slate-800">
                              {record.factura.nombreLegible || record.factura.nombreArchivo}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(record.factura)}
                              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Ver factura</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFactura(record.factura)}
                              className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                              title="Descargar factura"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEditRecord(record)}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          + Adjuntar factura para tenerla lista si necesitas reclamar
                        </button>
                      )}
                    </div>

                    <CalendarButtons payload={calPayload} compact />
                  </div>
                );
              })}
            </section>
          )}

          {caducadas.length > 0 && (
            <section className="space-y-3 pt-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                Garantías caducadas ({caducadas.length})
              </h2>
              {caducadas.map(({ record, diasRestantes }) => (
                <div
                  key={record.id}
                  className="rounded-3xl border border-slate-200 bg-white/80 p-4 opacity-90"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {record.categoria}
                    </span>
                    <span className="rounded-lg bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                      CADUCADA · Hace {Math.abs(diasRestantes)} días
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-slate-800">{record.titulo}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Caducó el {formatDateES(record.garantia.fechaFin)}
                  </p>
                  {record.factura && (
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(record.factura)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <FileText className="h-3.5 w-3.5 text-blue-600" />
                      <span>{record.factura.nombreLegible || record.factura.nombreArchivo}</span>
                    </button>
                  )}
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
