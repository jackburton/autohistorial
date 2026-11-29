import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Cloud,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import {
  loginDemoUser,
  loginUser,
  registerUser,
  resetUserPassword,
} from '../services/storageService';

export default function AuthScreen({ onAuthenticated }) {
  const [showCover, setShowCover] = useState(true);
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  function openAuth(targetMode) {
    setMode(targetMode);
    setError('');
    setInfoMsg('');
    setShowCover(false);
    window.scrollTo(0, 0);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const session =
        mode === 'login'
          ? await loginUser({ email, password })
          : await registerUser({ email, password, nombre });
      onAuthenticated(session);
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      await resetUserPassword(email);
      setInfoMsg(
        'Si existe una cuenta con ese correo, recibirás un enlace para restablecer tu contraseña.'
      );
    } catch (err) {
      setError(err.message || 'No se pudo enviar el correo de recuperación.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const session = await loginDemoUser();
      onAuthenticated(session);
    } finally {
      setLoading(false);
    }
  }

  if (showCover) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-slate-950 text-white">
        {/* Portada visual */}
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between px-4 py-5 sm:justify-center sm:py-8">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
              <img
                src="/portada-taller.jpg"
                alt="AutoHistorial - Mantenimiento & Historial"
                className="h-full w-full object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-900 to-transparent" />
            </div>

            <div className="space-y-4 px-5 pb-6 pt-3">
              <p className="text-center text-sm font-medium leading-snug text-slate-200">
                Todo el historial de tu vehículo en tu bolsillo, claro y sin formularios pesados.
              </p>

              <div className="grid grid-cols-1 gap-2.5 text-xs">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <CalendarClock className="h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <span className="font-bold text-white">Plan y kilometraje: </span>
                    <span className="text-slate-300">
                      aviso precavido de próximas revisiones
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <span className="font-bold text-white">Garantías y facturas: </span>
                    <span className="text-slate-300">
                      días restantes y justificante a un toque
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-sky-400" />
                  <div>
                    <span className="font-bold text-white">Informe para venta: </span>
                    <span className="text-slate-300">
                      historial cronológico listo en PDF
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => openAuth('login')}
                  className="w-full rounded-2xl bg-amber-400 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-400/20 transition active:scale-[0.98] hover:bg-amber-300 disabled:opacity-60"
                >
                  Iniciar sesión
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => openAuth('register')}
                  className="w-full rounded-2xl border border-white/20 bg-white/10 py-3.5 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-white/15 disabled:opacity-60"
                >
                  Crear cuenta gratis
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoLogin}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold text-amber-300 transition hover:text-amber-200 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Probar vehículo de ejemplo (local)</span>
                </button>
              </div>
            </div>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            <Cloud className="h-3.5 w-3.5 shrink-0" />
            <span>Sincronizado en la nube con Firebase · Listo para móvil (PWA)</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-slate-100 via-slate-50 to-white px-4 py-6">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => setShowCover(true)}
          className="mb-3 inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver a la portada</span>
        </button>

        {/* Mini cabecera con la portada */}
        <div className="mb-5 overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 shadow-soft">
          <div className="relative h-36 w-full overflow-hidden">
            <img
              src="/portada-taller.jpg"
              alt="AutoHistorial"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/90 to-transparent" />
          </div>
          <p className="px-4 py-2.5 text-center text-xs font-medium text-slate-200">
            Accede a tus vehículos, revisiones y facturas
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft">
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMsg('');
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setInfoMsg('');
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Nombre (opcional)
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Laura"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  autoComplete="email"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Contraseña
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleForgotPassword}
                    className="text-xs font-semibold text-blue-600 hover:underline disabled:opacity-50"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition active:scale-[0.99] hover:bg-blue-700 disabled:opacity-60"
            >
              {loading
                ? 'Conectando...'
                : mode === 'login'
                  ? 'Entrar'
                  : 'Crear mi cuenta'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">o prueba sin registro</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 py-3 text-sm font-semibold text-blue-700 transition active:scale-[0.99] hover:bg-blue-100 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>Entrar con vehículo de ejemplo (local)</span>
          </button>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs leading-relaxed text-slate-400">
          <Cloud className="h-3.5 w-3.5 shrink-0" />
          <span>Cuentas reales sincronizadas en la nube con Firebase.</span>
        </p>
      </div>
    </div>
  );
}
