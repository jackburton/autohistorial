import { addDaysISO, addMonthsISO, diffDaysISO, getTodayISO } from '../utils/formatters';

const RITMO_BASE_PRUDENTE_KM_DIA = 35; // ~1.050 km/mes como base conservadora

/**
 * Calcula un ritmo diario prudente de kilómetros (km/día) para el vehículo.
 * Si hay historial con kilómetros, toma el mayor entre el ritmo observado
 * y el ritmo base prudente (o el configurado manualmente por el usuario).
 */
export function estimateDailyKmRate(records, vehicle, customMonthlyKm = null) {
  if (customMonthlyKm && Number(customMonthlyKm) > 0) {
    return Number(customMonthlyKm) / 30;
  }

  const today = getTodayISO();
  const points = (records || [])
    .filter((r) => r.km !== null && r.km !== undefined && r.fecha)
    .map((r) => ({ fecha: r.fecha, km: Number(r.km) }));

  if (vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined) {
    points.push({ fecha: today, km: Number(vehicle.kmActuales) });
  }

  if (points.length < 2) {
    return RITMO_BASE_PRUDENTE_KM_DIA;
  }

  points.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const first = points[0];
  const last = points[points.length - 1];
  const days = diffDaysISO(first.fecha, last.fecha);
  const deltaKm = last.km - first.km;

  if (!days || days < 7 || deltaKm <= 0) {
    return RITMO_BASE_PRUDENTE_KM_DIA;
  }

  const observedRate = deltaKm / days;
  // Criterio precavido: nunca infraestimar por debajo de un mínimo razonable,
  // y si el usuario conduce más, usar el ritmo real observado.
  return Math.max(RITMO_BASE_PRUDENTE_KM_DIA, Math.min(observedRate, 350));
}

/**
 * Calcula la predicción precavida para un apartado del Plan de Mantenimiento.
 * Se recalcula automáticamente cuando cambia `vehicle.kmActuales` o `records`.
 */
export function calculatePlanPrediction(planItem, records, vehicle, customMonthlyKm = null) {
  const today = getTodayISO();
  const planNameLower = (planItem.nombre || '').trim().toLowerCase();
  const matchingRecords = (records || [])
    .filter((r) => {
      if (r.planItemId) {
        return r.planItemId === planItem.id;
      }
      if (!planItem.categoriasRelacionadas?.includes(r.categoria)) {
        return false;
      }
      // Para categorías genéricas ('Otro'), evitar cruzar registros no relacionados
      if (r.categoria === 'Otro' && planNameLower) {
        return (r.titulo || '').toLowerCase().includes(planNameLower);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
      return (b.km ?? -1) - (a.km ?? -1);
    });

  const ultimoRegistro = matchingRecords[0] || null;
  const kmActuales =
    vehicle?.kmActuales !== null && vehicle?.kmActuales !== undefined
      ? Number(vehicle.kmActuales)
      : null;

  const intervaloKm = planItem.intervaloKm ? Number(planItem.intervaloKm) : null;
  const intervaloMeses = planItem.intervaloMeses ? Number(planItem.intervaloMeses) : null;
  const dailyRate = estimateDailyKmRate(records, vehicle, customMonthlyKm);

  // Sin ningún registro previo todavía
  if (!ultimoRegistro) {
    const fechaTentativaPorTiempo = intervaloMeses ? addMonthsISO(today, intervaloMeses) : null;
    const diasTentativosKm =
      intervaloKm && kmActuales !== null ? Math.round((intervaloKm * 0.9) / dailyRate) : null;
    const fechaTentativaPorKm = diasTentativosKm ? addDaysISO(today, diasTentativosKm) : null;

    let fechaSugerida = null;
    if (fechaTentativaPorTiempo && fechaTentativaPorKm) {
      fechaSugerida =
        fechaTentativaPorTiempo <= fechaTentativaPorKm
          ? fechaTentativaPorTiempo
          : fechaTentativaPorKm;
    } else {
      fechaSugerida = fechaTentativaPorTiempo || fechaTentativaPorKm;
    }

    return {
      planItem,
      ultimoRegistro: null,
      estado: 'sin_datos',
      fechaSugerida,
      fechaPorTiempo: fechaTentativaPorTiempo,
      fechaPorKm: fechaTentativaPorKm,
      kmObjetivo: kmActuales !== null && intervaloKm ? kmActuales + intervaloKm : null,
      kmRestantes: intervaloKm ?? null,
      diasRestantes: fechaSugerida ? diffDaysISO(today, fechaSugerida) : null,
      progresoKm: null,
      progresoTiempo: null,
      ritmoDiarioKm: Math.round(dailyRate),
      motivoPrincipal: 'sin_datos',
      avisoKilometraje:
        'Aún no hay registros de este apartado. Anota el último o el próximo para ajustar la predicción exacta.',
    };
  }

  // Cálculo por tiempo
  const fechaPorTiempo = intervaloMeses
    ? addMonthsISO(ultimoRegistro.fecha, intervaloMeses)
    : null;
  const diasTotalesIntervalo = fechaPorTiempo
    ? Math.max(1, diffDaysISO(ultimoRegistro.fecha, fechaPorTiempo) || 1)
    : null;
  const diasTranscurridos = diffDaysISO(ultimoRegistro.fecha, today) || 0;
  const progresoTiempo = diasTotalesIntervalo
    ? Math.round((diasTranscurridos / diasTotalesIntervalo) * 100)
    : null;

  // Cálculo por kilometraje
  const kmUltimo =
    ultimoRegistro.km !== null && ultimoRegistro.km !== undefined ? Number(ultimoRegistro.km) : null;

  let kmObjetivo = null;
  let kmRestantes = null;
  let progresoKm = null;
  let fechaPorKm = null;

  if (intervaloKm && kmUltimo !== null) {
    kmObjetivo = kmUltimo + intervaloKm;
    if (kmActuales !== null) {
      kmRestantes = kmObjetivo - kmActuales;
      const recorridos = Math.max(0, kmActuales - kmUltimo);
      progresoKm = Math.round((recorridos / intervaloKm) * 100);

      if (kmRestantes <= 0) {
        fechaPorKm = today;
      } else {
        // Factor precavido del 90% sobre los km restantes para avisar con margen antes del límite
        const diasPrudentes = Math.max(1, Math.round((kmRestantes * 0.9) / dailyRate));
        fechaPorKm = addDaysISO(today, diasPrudentes);
      }
    }
  }

  // Elegir la fecha más temprana (principio de precaución)
  let fechaSugerida = null;
  let motivoPrincipal = 'tiempo';

  if (fechaPorTiempo && fechaPorKm) {
    if (fechaPorKm <= fechaPorTiempo) {
      fechaSugerida = fechaPorKm;
      motivoPrincipal = 'km';
    } else {
      fechaSugerida = fechaPorTiempo;
      motivoPrincipal = 'tiempo';
    }
  } else if (fechaPorKm) {
    fechaSugerida = fechaPorKm;
    motivoPrincipal = 'km';
  } else if (fechaPorTiempo) {
    fechaSugerida = fechaPorTiempo;
    motivoPrincipal = 'tiempo';
  }

  const diasRestantes = fechaSugerida ? diffDaysISO(today, fechaSugerida) : null;

  // Determinar estado y aviso precavido de kilometraje
  const umbralAvisoKm = intervaloKm ? Math.min(1200, Math.round(intervaloKm * 0.15)) : 0;
  const kmVencido = kmRestantes !== null && kmRestantes <= 0;
  const tiempoVencido = fechaPorTiempo !== null && diffDaysISO(today, fechaPorTiempo) <= 0;

  const kmPronto = kmRestantes !== null && kmRestantes > 0 && kmRestantes <= umbralAvisoKm;
  const tiempoPronto = diasRestantes !== null && diasRestantes > 0 && diasRestantes <= 30;

  let estado = 'al_dia';
  if (kmVencido || tiempoVencido) {
    estado = 'vencido';
  } else if (kmPronto || tiempoPronto) {
    estado = 'pronto';
  }

  let avisoKilometraje = null;
  if (intervaloKm && kmUltimo === null) {
    avisoKilometraje =
      'El último registro no incluye kilometraje. Añade los km en el registro para vigilar el límite por uso.';
  } else if (intervaloKm && kmActuales === null) {
    avisoKilometraje =
      'Actualiza los kilómetros actuales del vehículo para calcular la distancia restante.';
  } else if (kmVencido) {
    avisoKilometraje = `Límite de ${kmObjetivo.toLocaleString('es-ES')} km superado. Conviene realizar esta revisión cuanto antes.`;
  } else if (kmPronto) {
    avisoKilometraje = `Quedan ${kmRestantes.toLocaleString('es-ES')} km para el límite (${kmObjetivo.toLocaleString('es-ES')} km). Conviene revisar el kilometraje antes de llegar al límite.`;
  } else if (motivoPrincipal === 'km' && kmRestantes !== null) {
    avisoKilometraje = `Estimación ajustada por kilometraje (~${Math.round(dailyRate * 30).toLocaleString('es-ES')} km/mes, con margen precavido del 10%).`;
  }

  return {
    planItem,
    ultimoRegistro,
    estado,
    fechaSugerida,
    fechaPorTiempo,
    fechaPorKm,
    kmObjetivo,
    kmRestantes,
    diasRestantes,
    progresoKm,
    progresoTiempo,
    ritmoDiarioKm: Math.round(dailyRate),
    motivoPrincipal,
    avisoKilometraje,
  };
}
