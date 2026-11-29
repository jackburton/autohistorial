import React from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';

export async function downloadFactura(factura) {
  const sourceUrl = factura?.downloadUrl || factura?.dataUrl;
  if (!sourceUrl) return;
  const filename = factura.nombreArchivo || `${factura.nombreLegible || 'factura'}`;

  if (sourceUrl.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = sourceUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) throw new Error('fetch failed');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(sourceUrl, '_blank', 'noopener,noreferrer');
  }
}

export async function openFacturaInNewTab(factura) {
  const sourceUrl = factura?.downloadUrl || factura?.dataUrl;
  if (!sourceUrl) return;
  if (!sourceUrl.startsWith('data:')) {
    window.open(sourceUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    const res = await fetch(sourceUrl);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  } catch {
    downloadFactura(factura);
  }
}

export default function InvoicePreviewModal({ factura, onClose }) {
  if (!factura) return null;

  const sourceUrl = factura.downloadUrl || factura.dataUrl;
  const isImage = factura.tipoMime?.startsWith('image/');
  const isPdf = factura.tipoMime === 'application/pdf';
  const isText = factura.tipoMime?.startsWith('text/') && Boolean(factura.dataUrl);

  let decodedText = '';
  if (isText && factura.dataUrl?.includes(',')) {
    try {
      decodedText = decodeURIComponent(factura.dataUrl.split(',')[1]);
    } catch {
      decodedText = '';
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-sheet sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="min-w-0 pr-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Factura / Documento
            </p>
            <h3 className="truncate text-base font-bold text-slate-900">
              {factura.nombreLegible || factura.nombreArchivo || 'Documento adjunto'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
            aria-label="Cerrar previsualización"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {isImage && sourceUrl && (
            <img
              src={sourceUrl}
              alt={factura.nombreLegible || 'Factura'}
              className="mx-auto max-h-[60vh] rounded-2xl border border-slate-200 bg-white object-contain shadow-sm"
            />
          )}

          {isPdf && sourceUrl && (
            <iframe
              src={sourceUrl}
              title={factura.nombreLegible || 'Factura PDF'}
              className="h-[60vh] w-full rounded-2xl border border-slate-200 bg-white"
            />
          )}

          {isText && (
            <pre className="whitespace-pre-wrap rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
              {decodedText || 'Archivo de texto adjunto.'}
            </pre>
          )}

          {!isImage && !isPdf && !isText && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <FileText className="mb-3 h-12 w-12 text-slate-400" />
              <p className="text-sm font-medium text-slate-700">{factura.nombreArchivo}</p>
              <p className="mt-1 text-xs text-slate-500">
                Previsualización no disponible para este formato. Puedes abrirlo o descargarlo abajo.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-5 py-4 safe-bottom">
          <span className="min-w-0 truncate text-xs text-slate-500">
            {factura.nombreArchivo}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {sourceUrl && (
              <button
                type="button"
                onClick={() => openFacturaInNewTab(factura)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Abrir</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadFactura(factura)}
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              <span>Descargar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
