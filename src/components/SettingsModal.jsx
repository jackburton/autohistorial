import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  LogOut,
  Upload,
  User,
  X,
} from 'lucide-react';
import { exportUserBackupJSON } from '../services/backupService';
import { importUserBackup } from '../services/storageService';

export default function SettingsModal({ session, onImportSuccess, onLogout, onClose }) {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      await exportUserBackupJSON(session);
      setStatusMsg('Copia de seguridad JSON descargada correctamente.');
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo exportar la copia de seguridad.');
    } finally {
      setBusy(false);
    }
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');

    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      try {
        const parsed = JSON.parse(String(reader.result));
        await importUserBackup(session.usuario_id, parsed, Boolean(session.isDemo));
        setStatusMsg('Datos importados correctamente.');
        await onImportSuccess();
      } catch (err) {
        setErrorMsg(err.message || 'No se pudo importar el archivo JSON.');
      } finally {
        setBusy(false);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-sheet sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ajustes y Copia de Seguridad</h2>
            <p className="text-xs text-slate-500">Portabilidad de tus datos y sesión</p>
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

        <div className="space-y-4">
          {/* Cuenta activa */}
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">{session?.nombre}</p>
              <p className="truncate text-xs text-slate-500">{session?.email}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                {session?.isDemo ? (
                  <>
                    <HardDrive className="h-3 w-3" />
                    <span>Modo demo local (este dispositivo)</span>
                  </>
                ) : (
                  <>
                    <Cloud className="h-3 w-3" />
                    <span>Sincronizado en la nube (Firebase)</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Copia de seguridad JSON */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Portabilidad (JSON)
            </h3>
            <p className="text-xs text-slate-600">
              Descarga todos tus vehículos, mantenimientos, facturas y planes en un único archivo JSON.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleExport}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-blue-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>{busy ? 'Procesando...' : 'Exportar copia de seguridad (.json)'}</span>
            </button>

            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
              <span>Restaurar desde archivo JSON</span>
              <input
                type="file"
                disabled={busy}
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>

          {statusMsg && (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 py-3.5 text-sm font-bold text-red-700 transition hover:bg-red-100 safe-bottom"
          >
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  );
}
