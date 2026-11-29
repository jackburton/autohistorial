export const CATEGORIAS_REGISTRO = [
  { id: 'Cambio de aceite', label: 'Cambio de aceite', shortLabel: 'Aceite', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'Filtro de aire', label: 'Filtro de aire', shortLabel: 'F. Aire', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  { id: 'Filtro de habitáculo', label: 'Filtro de habitáculo', shortLabel: 'F. Habitáculo', color: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  { id: 'Aire acondicionado', label: 'Aire acondicionado', shortLabel: 'Aire acond.', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  { id: 'Neumáticos', label: 'Neumáticos', shortLabel: 'Neumáticos', color: 'bg-slate-100 text-slate-800 border-slate-200' },
  { id: 'Frenos', label: 'Frenos', shortLabel: 'Frenos', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  { id: 'ITV', label: 'ITV', shortLabel: 'ITV', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'Batería', label: 'Batería', shortLabel: 'Batería', color: 'bg-violet-100 text-violet-800 border-violet-200' },
  { id: 'Revisión general', label: 'Revisión general', shortLabel: 'Revisión', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'Avería mecánica', label: 'Avería mecánica', shortLabel: 'Avería', color: 'bg-red-100 text-red-800 border-red-200' },
  { id: 'Filtros', label: 'Otros filtros', shortLabel: 'Otros filtros', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { id: 'Otro', label: 'Otro', shortLabel: 'Otro', color: 'bg-zinc-100 text-zinc-800 border-zinc-200' },
];

export const OPCIONES_GARANTIA_MESES = [
  { meses: 6, label: '6 meses' },
  { meses: 12, label: '12 meses' },
  { meses: 24, label: '24 meses' },
  { meses: 36, label: '36 meses' },
];

export const PLAN_MANTENIMIENTO_POR_DEFECTO = [
  {
    id: 'aceite',
    nombre: 'Cambio de aceite',
    categoriasRelacionadas: ['Cambio de aceite'],
    intervaloKm: 15000,
    intervaloMeses: 12,
    activo: true,
  },
  {
    id: 'filtro_aire',
    nombre: 'Filtro de aire',
    categoriasRelacionadas: ['Filtro de aire'],
    intervaloKm: 20000,
    intervaloMeses: 12,
    activo: true,
  },
  {
    id: 'filtro_habitaculo',
    nombre: 'Filtro de habitáculo',
    categoriasRelacionadas: ['Filtro de habitáculo'],
    intervaloKm: 15000,
    intervaloMeses: 12,
    activo: true,
  },
  {
    id: 'aire_acondicionado',
    nombre: 'Aire acondicionado',
    categoriasRelacionadas: ['Aire acondicionado'],
    intervaloKm: null,
    intervaloMeses: 24,
    activo: true,
  },
  {
    id: 'itv',
    nombre: 'ITV',
    categoriasRelacionadas: ['ITV'],
    intervaloKm: null,
    intervaloMeses: 12,
    activo: true,
  },
  {
    id: 'neumaticos',
    nombre: 'Ruedas / Neumáticos',
    categoriasRelacionadas: ['Neumáticos'],
    intervaloKm: 40000,
    intervaloMeses: 36,
    activo: true,
  },
  {
    id: 'frenos',
    nombre: 'Frenos (pastillas y líquido)',
    categoriasRelacionadas: ['Frenos'],
    intervaloKm: 30000,
    intervaloMeses: 24,
    activo: true,
  },
  {
    id: 'revision_general',
    nombre: 'Revisión general',
    categoriasRelacionadas: ['Revisión general'],
    intervaloKm: 20000,
    intervaloMeses: 12,
    activo: true,
  },
];

export const SUGERENCIAS_PLAN_MANTENIMIENTO = [
  { nombre: 'Aire acondicionado', categoria: 'Aire acondicionado', km: '', meses: '24' },
  { nombre: 'Filtro de aire', categoria: 'Filtro de aire', km: '20000', meses: '12' },
  { nombre: 'Filtro de habitáculo', categoria: 'Filtro de habitáculo', km: '15000', meses: '12' },
  { nombre: 'Filtro de combustible', categoria: 'Filtros', km: '30000', meses: '24' },
  { nombre: 'Correa de distribución', categoria: 'Revisión general', km: '100000', meses: '60' },
  { nombre: 'Líquido de frenos', categoria: 'Frenos', km: '40000', meses: '24' },
  { nombre: 'Batería', categoria: 'Batería', km: '', meses: '48' },
  { nombre: 'Bujías / Calentadores', categoria: 'Otro', km: '60000', meses: '48' },
];

export function getCategoryStyle(categoria) {
  const found = CATEGORIAS_REGISTRO.find((c) => c.id === categoria);
  return found ? found.color : 'bg-zinc-100 text-zinc-800 border-zinc-200';
}
