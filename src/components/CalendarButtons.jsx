import React from 'react';
import { CalendarPlus, Download } from 'lucide-react';
import { buildGoogleCalendarUrl, downloadICSFile } from '../services/calendarService';

export default function CalendarButtons({ payload, compact = false }) {
  if (!payload?.dateISO) return null;

  const googleUrl = buildGoogleCalendarUrl(payload);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? 'mt-2' : 'mt-3'}`}>
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition active:scale-[0.98] hover:bg-blue-100"
      >
        <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
        <span>Google Calendar</span>
      </a>
      <button
        type="button"
        onClick={() => downloadICSFile(payload)}
        className="inline-flex flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition active:scale-[0.98] hover:bg-slate-50"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Evento (.ics)</span>
      </button>
    </div>
  );
}
