import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  FileText,
  Paperclip,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIAS_REGISTRO, OPCIONES_GARANTIA_MESES } from '../constants/maintenance';
import { addMonthsISO, formatDateES, formatKm, getTodayISO } from '../utils/formatters';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function encodeImageBlob(img, maxDim, quality) {
  return new Promise((resolve) => {
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const scale = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

async function prepareUploadBlob(file, isDemo) {
  const maxBytes = isDemo ? 1.5 * 1024 * 1024 : 650 * 1024;
  if (!file.type.startsWith('image/')) {
    return { blob: file, tipoMime: file.type, tamano: file.size };
  }

  if (file.size <= 350 * 1024) {
    return { blob: file, tipoMime: file.type, tamano: file.size };
  }

  const dataUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      let blob = await encodeImageBlob(img, 1280, 0.72);
      if (blob && blob.size > maxBytes) {
        blob = await encodeImageBlob(img, 960, 0.56);
      }
      if (blob) {
        resolve({ blob, tipoMime: 'image/jpeg', tamano: blob.size });
      } else {
        resolve({ blob: file, tipoMime: file.type, tamano: file.size });
      }
    };
    img.onerror = () => resolve({ blob: file, tipoMime: file.type, tamano: file.size });
    img.src = dataUrl;
  });
}

export default function RecordFormSheet({
  record,
  vehicle,
  isDemo = false,
  defaultCategory = 'Cambio de aceite',
  defaultPlanItem = null,
  onSave,
  onDelete,
  onClose,
}) {
  const isEditing = Boolean(record?.id);
  const [fecha, setFecha] = useState(record?.fecha || getTodayISO());
  const [categoria, setCategoria] = useState(
    record?.categoria || defaultPlanItem?.categoriasRelacionadas?.[0] || defaultCategory
  );
  const [planItemId, setPlanItemId] = useState(record?.planItemId || defaultPlanItem?.id || null);
  const [titulo, setTitulo] = useState(record?.titulo || defaultPlanItem?.nombre || '');
  const [km, setKm] = useState(
    record?.km !== null && record?.km !== undefined ? String(record.km) : ''
  );
  const [coste, setCoste] = useState(
    record?.coste !== null && record?.coste !== undefined ? String(record.coste) : ''
  );

  // Factura adjunta (existente o nueva pendiente de subir)
  const [existingFactura, setExistingFactura] = useState(record?.factura || null);
  const [pendingFile, setPendingFile] = useState(null);
  const [nombreLegibleFactura, setNombreLegibleFactura] = useState(
    record?.factura?.nombreLegible || ''
  );
  const [fileError, setFileError] = useState('');

  // Garantía
  const [tieneGarantia, setTieneGarantia] = useState(Boolean(record?.garantia?.tieneGarantia));
  const [modoGarantia, setModoGarantia] = useState(
    record?.garantia?.duracionMeses ? String(record.garantia.duracionMeses) : '12'
  );
  const [fechaFinGarantia, setFechaFinGarantia] = useState(
    record?.garantia?.fechaFin || addMonthsISO(record?.fecha || getTodayISO(), 12)
  );

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (tieneGarantia && modoGarantia !== 'custom') {
      setFechaFinGarantia(addMonthsISO(fecha, Number(modoGarantia)));
    }
  }, [fecha, tieneGarantia, modoGarantia]);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError('');

    const maxBytes = isDemo ? 2 * 1024 * 1024 : 650 * 1024;
    if (file.size > maxBytes && !file.type.startsWith('image/')) {
      setFileError(
        isDemo
          ? 'El archivo supera 2 MB para el modo demo local.'
          : 'En el plan gratuito sin Storage, los PDF deben pesar menos de 650 KB (las fotos se comprimen automáticamente).'
      );
      return;
    }

    try {
      const prepared = await prepareUploadBlob(file, isDemo);
      if (!isDemo && prepared.tamano > 650 * 1024) {
        setFileError('La imagen sigue superando los 650 KB tras comprimirla. Prueba con otra más ligera.');
        return;
      }
      const defaultReadable = file.name.replace(/\.[^/.]+$/, '');
      setExistingFactura(null);
      setPendingFile({
        blob: prepared.blob,
        nombreArchivo: file.name,
        tipoMime: prepared.tipoMime,
        tamano: prepared.tamano,
      });
      if (!nombreLegibleFactura.trim()) {
        setNombreLegibleFactura(defaultReadable);
      }
    } catch (err) {
      setFileError(err.message || 'Error al preparar el archivo.');
    }
  }

  function handleClearAttachment() {
    setExistingFactura(null);
    setPendingFile(null);
    setNombreLegibleFactura('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!titulo.trim()) {
      setError('Añade una breve descripción (ej. "Cambio de aceite 5W30").');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: record?.id,
        planItemId,
        fecha,
        categoria,
        titulo: titulo.trim(),
        km,
        coste,
        factura: existingFactura,
        nombreLegibleFactura,
        pendingFile: pendingFile
          ? {
              ...pendingFile,
              nombreLegible:
                nombreLegibleFactura.trim() ||
                pendingFile.nombreArchivo.replace(/\.[^/.]+$/, ''),
            }
          : null,
        garantia: tieneGarantia
          ? {
              tieneGarantia: true,
              duracionMeses: modoGarantia !== 'custom' ? Number(modoGarantia) : null,
              fechaFin: fechaFinGarantia,
            }
          : {
              tieneGarantia: false,
              duracionMeses: null,
              fechaFin: null,
            },
      });
    } catch (err) {
      setError(err.message || 'No se pudo guardar el registro.');
      setSaving(false);
    }
  }

  async function handleDeleteClick() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onDelete(record);
    } catch (err) {
      setError(err.message || 'No se pudo borrar el registro.');
      setSaving(false);
    }
  }

  const activeAttachmentName = pendingFile?.nombreArchivo || existingFactura?.nombreArchivo;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-sheet sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? 'Editar registro' : 'Nuevo registro'}
            </h2>
            <p className="text-xs text-slate-500">{vehicle?.alias} · Solo fecha, tipo y título</p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          id="record-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Categoría en chips táctiles */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tipo / Categoría
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS_REGISTRO.map((cat) => {
                const active = categoria === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoria(cat.id);
                      if (
                        planItemId &&
                        defaultPlanItem?.categoriasRelacionadas?.[0] !== cat.id &&
                        record?.categoria !== cat.id
                      ) {
                        setPlanItemId(null);
                      }
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Título breve */}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Título o descripción breve *
            </label>
            <input
              type="text"
              required
              autoFocus={!isEditing}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder={`Ej. ${categoria === 'ITV' ? 'ITV anual favorable' : categoria}`}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Fecha, Km y Coste */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Fecha
              </label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Km (opc.)
                </label>
                {vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined && (
                  <button
                    type="button"
                    onClick={() => setKm(String(vehicle.kmActuales))}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    Usar {formatKm(vehicle.kmActuales)}
                  </button>
                )}
              </div>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={km}
                onChange={(e) => setKm(e.target.value)}
                placeholder={
                  vehicle?.kmActuales ? String(vehicle.kmActuales) : 'Ej. 84500'
                }
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Coste € (opc.)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={coste}
                onChange={(e) => setCoste(e.target.value)}
                placeholder="Ej. 120"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Factura / Documento adjunto */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                <Paperclip className="h-3.5 w-3.5" />
                Factura o justificante (opc.)
              </span>
              {activeAttachmentName && (
                <button
                  type="button"
                  onClick={handleClearAttachment}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  Quitar archivo
                </button>
              )}
            </div>

            {!activeAttachmentName ? (
              <label className="mt-2.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-blue-400 hover:text-blue-600">
                <Camera className="h-4 w-4" />
                <span>Subir foto o PDF de la factura</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/60 px-3 py-2">
                <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {activeAttachmentName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {pendingFile
                      ? isDemo
                        ? 'Listo para guardar en local'
                        : 'Listo para guardar en la nube'
                      : !isDemo
                        ? 'Guardado en la nube'
                        : 'Guardado localmente'}
                  </p>
                </div>
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              </div>
            )}

            <input
              type="text"
              value={nombreLegibleFactura}
              onChange={(e) => setNombreLegibleFactura(e.target.value)}
              placeholder="Nombre legible de factura (ej. Taller Pepe - Embrague)"
              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500"
            />
            {fileError && <p className="mt-1.5 text-xs text-red-600">{fileError}</p>}
          </div>

          {/* Garantía */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ShieldCheck
                  className={`h-4 w-4 ${tieneGarantia ? 'text-emerald-600' : 'text-slate-400'}`}
                />
                ¿Tiene garantía?
              </span>
              <input
                type="checkbox"
                checked={tieneGarantia}
                onChange={(e) => setTieneGarantia(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            {tieneGarantia && (
              <div className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {OPCIONES_GARANTIA_MESES.map((opt) => (
                    <button
                      key={opt.meses}
                      type="button"
                      onClick={() => setModoGarantia(String(opt.meses))}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        modoGarantia === String(opt.meses)
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setModoGarantia('custom')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      modoGarantia === 'custom'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Otra fecha
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600">Vence el:</span>
                  {modoGarantia === 'custom' ? (
                    <input
                      type="date"
                      value={fechaFinGarantia}
                      onChange={(e) => setFechaFinGarantia(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
                    />
                  ) : (
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      {formatDateES(fechaFinGarantia)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
        </form>

        <div className="flex items-center gap-2 border-t border-slate-100 bg-white px-5 py-3.5 safe-bottom">
          {isEditing && onDelete && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDeleteClick}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-3.5 text-sm font-semibold transition disabled:opacity-50 ${
                confirmDelete
                  ? 'bg-red-600 text-white'
                  : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <Trash2 className="h-4 w-4" />
              <span>{confirmDelete ? 'Confirmar' : 'Borrar'}</span>
            </button>
          )}

          <button
            type="submit"
            form="record-form"
            disabled={saving}
            className="flex-1 rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition active:scale-[0.98] hover:bg-blue-700 disabled:opacity-60"
          >
            {saving
              ? 'Guardando...'
              : isEditing
                ? 'Guardar cambios'
                : 'Guardar registro'}
          </button>
        </div>
      </div>
    </div>
  );
}
