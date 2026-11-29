import { addDaysISO, formatKm } from '../utils/formatters';

function formatGoogleDate(isoDate) {
  return isoDate.replaceAll('-', '');
}

/**
 * Construye la URL oficial de creación de evento en Google Calendar.
 */
export function buildGoogleCalendarUrl({ title, dateISO, details = '' }) {
  if (!dateISO) return '#';
  const start = formatGoogleDate(dateISO);
  const end = formatGoogleDate(addDaysISO(dateISO, 1));

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeICS(text = '') {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Genera y descarga un archivo .ics válido con recordatorio (VALARM) para móvil/escritorio.
 */
export function downloadICSFile({ title, dateISO, details = '', filename = 'recordatorio.ics' }) {
  if (!dateISO) return;
  const start = formatGoogleDate(dateISO);
  const end = formatGoogleDate(addDaysISO(dateISO, 1));
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const uid = `autohistorial-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@autohistorial.local`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AutoHistorial//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeICS(title)}`,
    `DESCRIPTION:${escapeICS(details)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Recordatorio de AutoHistorial',
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildRevisionCalendarPayload(prediction, vehicle) {
  const vehLabel = vehicle?.alias || 'Vehículo';
  const matLabel = vehicle?.matricula ? ` (${vehicle.matricula})` : '';
  const kmInfo = prediction.kmObjetivo ? `Objetivo: ${formatKm(prediction.kmObjetivo)}.` : '';
  const remainingInfo =
    prediction.kmRestantes !== null
      ? ` Quedan aprox. ${formatKm(Math.max(0, prediction.kmRestantes))}.`
      : '';

  return {
    title: `${prediction.planItem.nombre} - ${vehLabel}${matLabel}`,
    dateISO: prediction.fechaSugerida,
    details: `Próxima revisión estimada por AutoHistorial para ${vehLabel}${matLabel}. ${kmInfo}${remainingInfo}\n${prediction.avisoKilometraje || ''}`.trim(),
    filename: `revision-${prediction.planItem.id}-${prediction.fechaSugerida}.ics`,
  };
}

export function buildWarrantyCalendarPayload(record, vehicle) {
  const vehLabel = vehicle?.alias || 'Vehículo';
  const matLabel = vehicle?.matricula ? ` (${vehicle.matricula})` : '';
  const facturaInfo = record.factura?.nombreLegible
    ? `Factura asociada: ${record.factura.nombreLegible}.`
    : '';

  return {
    title: `Fin garantía: ${record.titulo} - ${vehLabel}${matLabel}`,
    dateISO: record.garantia?.fechaFin,
    details: `Vencimiento de garantía (${record.categoria}) del vehículo ${vehLabel}${matLabel}. ${facturaInfo} Revisa antes de que caduque si necesitas reclamar.`.trim(),
    filename: `garantia-${record.garantia?.fechaFin || 'evento'}.ics`,
  };
}
