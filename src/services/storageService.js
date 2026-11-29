import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { PLAN_MANTENIMIENTO_POR_DEFECTO } from '../constants/maintenance';
import { addMonthsISO, generateId, getTodayISO } from '../utils/formatters';
import { auth, db } from './firebase';

const DEMO_STORAGE_KEYS = {
  ACTIVE: 'autohistorial_v2_demo_active',
  VEHICLES: 'autohistorial_v1_vehicles',
  RECORDS: 'autohistorial_v1_records',
  PLANS: 'autohistorial_v1_plans',
};

const DEMO_USER_ID = 'usr_demo_autohistorial';

function readLocal(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    if (err?.name === 'QuotaExceededError' || err?.code === 22) {
      throw new Error(
        'Almacenamiento local lleno. Reduce el tamaño de la factura o usa una cuenta en la nube.'
      );
    }
    throw err;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(blob);
  });
}

export function translateFirebaseError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con ese correo.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.';
    case 'auth/operation-not-allowed':
      return 'Activa el acceso por Correo/Contraseña en Firebase Console > Authentication.';
    case 'permission-denied':
      return 'Permiso denegado en Firestore. Revisa las reglas de seguridad de tu proyecto Firebase.';
    case 'storage/unauthorized':
      return 'Permiso denegado al subir la factura. Revisa las reglas de Firebase Storage.';
    case 'unavailable':
      return 'No hay conexión con Firebase en este momento.';
    default:
      return err?.message || 'Ocurrió un error inesperado.';
  }
}

// ============================================================================
// AUTENTICACIÓN (Firebase Auth + Modo Demo Local opcional)
// ============================================================================

function mapFirebaseUser(user) {
  if (!user) return null;
  return {
    usuario_id: user.uid,
    email: user.email || '',
    nombre: user.displayName || user.email?.split('@')[0] || 'Conductor',
    isDemo: false,
  };
}

export function getDemoSession() {
  if (localStorage.getItem(DEMO_STORAGE_KEYS.ACTIVE) !== '1') return null;
  return {
    usuario_id: DEMO_USER_ID,
    email: 'demo@autohistorial.app',
    nombre: 'Conductor Demo (Local)',
    isDemo: true,
  };
}

export function subscribeAuthState(callback) {
  const demo = getDemoSession();
  if (demo) {
    callback(demo);
  }

  return onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      localStorage.removeItem(DEMO_STORAGE_KEYS.ACTIVE);
      callback(mapFirebaseUser(firebaseUser));
    } else if (localStorage.getItem(DEMO_STORAGE_KEYS.ACTIVE) === '1') {
      callback(getDemoSession());
    } else {
      callback(null);
    }
  });
}

export async function registerUser({ email, password, nombre = '' }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Introduce un correo y una contraseña.');
  }
  if (password.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  try {
    localStorage.removeItem(DEMO_STORAGE_KEYS.ACTIVE);
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const cleanName = nombre.trim() || cleanEmail.split('@')[0];
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    return {
      usuario_id: cred.user.uid,
      email: cred.user.email || cleanEmail,
      nombre: cleanName,
      isDemo: false,
    };
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Introduce tu correo y contraseña.');
  }

  try {
    localStorage.removeItem(DEMO_STORAGE_KEYS.ACTIVE);
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return mapFirebaseUser(cred.user);
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function resetUserPassword(email) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Escribe primero tu correo electrónico para enviarte el enlace.');
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function logoutUser() {
  localStorage.removeItem(DEMO_STORAGE_KEYS.ACTIVE);
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function loginDemoUser() {
  if (auth.currentUser) {
    await signOut(auth);
  }
  localStorage.setItem(DEMO_STORAGE_KEYS.ACTIVE, '1');

  const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []);
  const hasDemoVehicle = vehicles.some((v) => v.usuario_id === DEMO_USER_ID);

  if (!hasDemoVehicle) {
    const demoVehicleId = 'veh_demo_1';
    writeLocal(DEMO_STORAGE_KEYS.VEHICLES, [
      ...vehicles,
      {
        vehiculo_id: demoVehicleId,
        usuario_id: DEMO_USER_ID,
        alias: 'Seat León',
        matricula: '4829 KLP',
        anio: 2020,
        kmActuales: 84200,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    const today = getTodayISO();
    const sixMonthsAgo = addMonthsISO(today, -6);
    const tenMonthsAgo = addMonthsISO(today, -10);
    const fourteenMonthsAgo = addMonthsISO(today, -14);

    const existingRecords = readLocal(DEMO_STORAGE_KEYS.RECORDS, []);
    writeLocal(DEMO_STORAGE_KEYS.RECORDS, [
      ...existingRecords,
      {
        id: generateId('rec'),
        usuario_id: DEMO_USER_ID,
        vehiculo_id: demoVehicleId,
        fecha: sixMonthsAgo,
        categoria: 'Cambio de aceite',
        titulo: 'Aceite 5W30 + filtro de aceite',
        km: 75400,
        coste: 115,
        factura: {
          nombreLegible: 'Factura Taller Norte - Aceite 5W30',
          nombreArchivo: 'factura-aceite-ejemplo.txt',
          tipoMime: 'text/plain',
          tamano: 120,
          dataUrl:
            'data:text/plain;charset=utf-8,' +
            encodeURIComponent(
              'Taller Norte\nConcepto: Cambio de aceite 5W30 + filtro\nImporte: 115 EUR\nGarantía mano de obra: 12 meses'
            ),
        },
        garantia: {
          tieneGarantia: true,
          duracionMeses: 12,
          fechaFin: addMonthsISO(sixMonthsAgo, 12),
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: generateId('rec'),
        usuario_id: DEMO_USER_ID,
        vehiculo_id: demoVehicleId,
        fecha: tenMonthsAgo,
        categoria: 'ITV',
        titulo: 'Inspección Técnica Periódica favorable',
        km: 71200,
        coste: 46,
        factura: null,
        garantia: {
          tieneGarantia: false,
          duracionMeses: null,
          fechaFin: null,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: generateId('rec'),
        usuario_id: DEMO_USER_ID,
        vehiculo_id: demoVehicleId,
        fecha: fourteenMonthsAgo,
        categoria: 'Batería',
        titulo: 'Sustitución batería AGM Start-Stop 70Ah',
        km: 67800,
        coste: 175,
        factura: {
          nombreLegible: 'Factura Recambios Sur - Batería AGM',
          nombreArchivo: 'factura-bateria-ejemplo.txt',
          tipoMime: 'text/plain',
          tamano: 110,
          dataUrl:
            'data:text/plain;charset=utf-8,' +
            encodeURIComponent(
              'Recambios Sur\nProducto: Batería AGM 70Ah\nImporte: 175 EUR\nGarantía fabricante: 24 meses'
            ),
        },
        garantia: {
          tieneGarantia: true,
          duracionMeses: 24,
          fechaFin: addMonthsISO(fourteenMonthsAgo, 24),
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    await ensureVehiclePlan(DEMO_USER_ID, demoVehicleId, true);
  }

  return getDemoSession();
}

// ============================================================================
// VEHÍCULOS (Firestore collection: 'vehicles', aislados por usuario_id)
// ============================================================================

export async function getVehiclesByUser(usuario_id, isDemo = false) {
  if (!usuario_id) return [];
  if (isDemo) {
    return readLocal(DEMO_STORAGE_KEYS.VEHICLES, []).filter(
      (v) => v.usuario_id === usuario_id
    );
  }

  try {
    const q = query(collection(db, 'vehicles'), where('usuario_id', '==', usuario_id));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data())
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function saveVehicle(usuario_id, vehicleInput, isDemo = false) {
  const now = new Date().toISOString();
  const isEditing = Boolean(vehicleInput.vehiculo_id);
  const vehiculo_id = vehicleInput.vehiculo_id || generateId('veh');

  const payload = {
    vehiculo_id,
    usuario_id,
    alias: vehicleInput.alias.trim(),
    matricula: vehicleInput.matricula?.trim().toUpperCase() || '',
    anio: vehicleInput.anio ? Number(vehicleInput.anio) : null,
    kmActuales:
      vehicleInput.kmActuales !== '' &&
      vehicleInput.kmActuales !== null &&
      vehicleInput.kmActuales !== undefined
        ? Number(vehicleInput.kmActuales)
        : null,
    updatedAt: now,
  };

  if (!isEditing) {
    payload.createdAt = now;
  }

  if (isDemo) {
    const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []);
    const next = isEditing
      ? vehicles.map((v) =>
          v.vehiculo_id === vehiculo_id && v.usuario_id === usuario_id
            ? { ...v, ...payload }
            : v
        )
      : [...vehicles, payload];
    writeLocal(DEMO_STORAGE_KEYS.VEHICLES, next);
    if (!isEditing) {
      await ensureVehiclePlan(usuario_id, vehiculo_id, true);
    }
    return next.find((v) => v.vehiculo_id === vehiculo_id);
  }

  try {
    await setDoc(doc(db, 'vehicles', vehiculo_id), payload, { merge: true });
    if (!isEditing) {
      await ensureVehiclePlan(usuario_id, vehiculo_id, false);
    }
    return payload;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function updateVehicleOdometer(
  usuario_id,
  vehiculo_id,
  kmActuales,
  isDemo = false
) {
  const now = new Date().toISOString();
  const numericKm =
    kmActuales === '' || kmActuales === null || kmActuales === undefined
      ? null
      : Math.max(0, Number(kmActuales));

  if (isDemo) {
    const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []);
    const updated = vehicles.map((v) =>
      v.vehiculo_id === vehiculo_id && v.usuario_id === usuario_id
        ? { ...v, kmActuales: numericKm, updatedAt: now }
        : v
    );
    writeLocal(DEMO_STORAGE_KEYS.VEHICLES, updated);
    return updated.find((v) => v.vehiculo_id === vehiculo_id && v.usuario_id === usuario_id);
  }

  try {
    await updateDoc(doc(db, 'vehicles', vehiculo_id), {
      kmActuales: numericKm,
      updatedAt: now,
    });
    return { vehiculo_id, kmActuales: numericKm, updatedAt: now };
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function deleteVehicle(usuario_id, vehiculo_id, isDemo = false) {
  if (isDemo) {
    const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []);
    const records = readLocal(DEMO_STORAGE_KEYS.RECORDS, []);
    const plans = readLocal(DEMO_STORAGE_KEYS.PLANS, []);

    writeLocal(
      DEMO_STORAGE_KEYS.VEHICLES,
      vehicles.filter((v) => !(v.vehiculo_id === vehiculo_id && v.usuario_id === usuario_id))
    );
    writeLocal(
      DEMO_STORAGE_KEYS.RECORDS,
      records.filter((r) => !(r.vehiculo_id === vehiculo_id && r.usuario_id === usuario_id))
    );
    writeLocal(
      DEMO_STORAGE_KEYS.PLANS,
      plans.filter((p) => !(p.vehiculo_id === vehiculo_id && p.usuario_id === usuario_id))
    );
    return;
  }

  try {
    const vehicleRecords = await getRecordsByVehicle(usuario_id, vehiculo_id, false);
    await Promise.all(
      vehicleRecords.map((r) => deleteDoc(doc(db, 'records', r.id)))
    );
    await deleteDoc(doc(db, 'plans', `${usuario_id}_${vehiculo_id}`));
    await deleteDoc(doc(db, 'vehicles', vehiculo_id));
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

// ============================================================================
// REGISTROS DE MANTENIMIENTO Y FACTURAS (Firestore + Firebase Storage)
// ============================================================================

export async function getRecordsByVehicle(usuario_id, vehiculo_id, isDemo = false) {
  if (!usuario_id || !vehiculo_id) return [];

  if (isDemo) {
    return readLocal(DEMO_STORAGE_KEYS.RECORDS, [])
      .filter((r) => r.usuario_id === usuario_id && r.vehiculo_id === vehiculo_id)
      .sort((a, b) => {
        if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }

  try {
    const q = query(
      collection(db, 'records'),
      where('usuario_id', '==', usuario_id),
      where('vehiculo_id', '==', vehiculo_id)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data())
      .sort((a, b) => {
        if (a.fecha !== b.fecha) return b.fecha.localeCompare(a.fecha);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function getAllUserRecords(usuario_id, isDemo = false) {
  if (!usuario_id) return [];
  if (isDemo) {
    return readLocal(DEMO_STORAGE_KEYS.RECORDS, []).filter(
      (r) => r.usuario_id === usuario_id
    );
  }

  try {
    const q = query(collection(db, 'records'), where('usuario_id', '==', usuario_id));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data());
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function saveRecord(usuario_id, vehiculo_id, recordInput, isDemo = false) {
  const now = new Date().toISOString();
  const isEditing = Boolean(recordInput.id);
  const recordId = recordInput.id || generateId('rec');

  let facturaData = recordInput.factura || null;

  // Guardar nuevo archivo adjunto directamente en Firestore (plan Spark gratis) o localStorage (demo)
  if (recordInput.pendingFile) {
    const { blob, nombreArchivo, tipoMime, tamano, nombreLegible } = recordInput.pendingFile;
    const dataUrl = await blobToDataUrl(blob);

    if (!isDemo && dataUrl.length > 900000) {
      throw new Error(
        'La factura supera el límite (~650 KB) del plan gratuito sin Storage. Prueba con una foto o un PDF más ligero.'
      );
    }

    facturaData = {
      nombreLegible: nombreLegible || nombreArchivo,
      nombreArchivo,
      tipoMime,
      tamano,
      dataUrl,
    };
  } else if (facturaData && recordInput.nombreLegibleFactura !== undefined) {
    facturaData = {
      ...facturaData,
      nombreLegible:
        recordInput.nombreLegibleFactura.trim() ||
        facturaData.nombreLegible ||
        facturaData.nombreArchivo,
    };
  }

  const normalized = {
    id: recordId,
    usuario_id,
    vehiculo_id,
    planItemId: recordInput.planItemId || null,
    fecha: recordInput.fecha || getTodayISO(),
    categoria: recordInput.categoria || 'Otro',
    titulo: recordInput.titulo.trim(),
    km:
      recordInput.km !== '' && recordInput.km !== null && recordInput.km !== undefined
        ? Number(recordInput.km)
        : null,
    coste:
      recordInput.coste !== '' && recordInput.coste !== null && recordInput.coste !== undefined
        ? Number(recordInput.coste)
        : null,
    factura: facturaData,
    garantia: recordInput.garantia?.tieneGarantia
      ? {
          tieneGarantia: true,
          duracionMeses: recordInput.garantia.duracionMeses
            ? Number(recordInput.garantia.duracionMeses)
            : null,
          fechaFin: recordInput.garantia.fechaFin || null,
        }
      : {
          tieneGarantia: false,
          duracionMeses: null,
          fechaFin: null,
        },
    updatedAt: now,
  };

  if (!isEditing) {
    normalized.createdAt = now;
  }

  if (isDemo) {
    const records = readLocal(DEMO_STORAGE_KEYS.RECORDS, []);
    const exists = records.some((r) => r.id === normalized.id && r.usuario_id === usuario_id);
    const nextRecords = exists
      ? records.map((r) =>
          r.id === normalized.id && r.usuario_id === usuario_id ? { ...r, ...normalized } : r
        )
      : [normalized, ...records];
    writeLocal(DEMO_STORAGE_KEYS.RECORDS, nextRecords);

    if (normalized.km !== null) {
      const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []);
      const target = vehicles.find(
        (v) => v.vehiculo_id === vehiculo_id && v.usuario_id === usuario_id
      );
      if (target && (target.kmActuales === null || normalized.km > target.kmActuales)) {
        await updateVehicleOdometer(usuario_id, vehiculo_id, normalized.km, true);
      }
    }
    return normalized;
  }

  try {
    await setDoc(doc(db, 'records', recordId), normalized, { merge: true });

    if (normalized.km !== null) {
      const vehicleSnap = await getDoc(doc(db, 'vehicles', vehiculo_id));
      const vehicleData = vehicleSnap.data();
      if (
        vehicleData &&
        (vehicleData.kmActuales === null ||
          vehicleData.kmActuales === undefined ||
          normalized.km > vehicleData.kmActuales)
      ) {
        await updateVehicleOdometer(usuario_id, vehiculo_id, normalized.km, false);
      }
    }
    return normalized;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function deleteRecord(usuario_id, recordOrId, isDemo = false) {
  const recordId = typeof recordOrId === 'string' ? recordOrId : recordOrId?.id;

  if (!recordId) return;

  if (isDemo) {
    const records = readLocal(DEMO_STORAGE_KEYS.RECORDS, []);
    writeLocal(
      DEMO_STORAGE_KEYS.RECORDS,
      records.filter((r) => !(r.id === recordId && r.usuario_id === usuario_id))
    );
    return;
  }

  try {
    await deleteDoc(doc(db, 'records', recordId));
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

// ============================================================================
// PLAN DE MANTENIMIENTO CONFIGURABLE (Firestore doc: plans/{usuario_id}_{vehiculo_id})
// ============================================================================

export async function ensureVehiclePlan(usuario_id, vehiculo_id, isDemo = false) {
  if (isDemo) {
    const plans = readLocal(DEMO_STORAGE_KEYS.PLANS, []);
    const existing = plans.find(
      (p) => p.usuario_id === usuario_id && p.vehiculo_id === vehiculo_id
    );
    if (existing) return existing;

    const newPlan = {
      id: generateId('plan'),
      usuario_id,
      vehiculo_id,
      kmMensualesEstimados: null,
      items: PLAN_MANTENIMIENTO_POR_DEFECTO.map((item) => ({ ...item })),
      updatedAt: new Date().toISOString(),
    };
    writeLocal(DEMO_STORAGE_KEYS.PLANS, [...plans, newPlan]);
    return newPlan;
  }

  try {
    const planDocId = `${usuario_id}_${vehiculo_id}`;
    const planRef = doc(db, 'plans', planDocId);
    const snap = await getDoc(planRef);
    if (snap.exists()) return snap.data();

    const newPlan = {
      id: planDocId,
      usuario_id,
      vehiculo_id,
      kmMensualesEstimados: null,
      items: PLAN_MANTENIMIENTO_POR_DEFECTO.map((item) => ({ ...item })),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(planRef, newPlan);
    return newPlan;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function getVehiclePlan(usuario_id, vehiculo_id, isDemo = false) {
  if (!usuario_id || !vehiculo_id) return null;
  return ensureVehiclePlan(usuario_id, vehiculo_id, isDemo);
}

export async function saveVehiclePlan(usuario_id, vehiculo_id, planUpdates, isDemo = false) {
  const current = await ensureVehiclePlan(usuario_id, vehiculo_id, isDemo);
  const updatedPlan = {
    ...current,
    ...planUpdates,
    usuario_id,
    vehiculo_id,
    updatedAt: new Date().toISOString(),
  };

  if (isDemo) {
    const plans = readLocal(DEMO_STORAGE_KEYS.PLANS, []);
    const nextPlans = plans.some(
      (p) => p.usuario_id === usuario_id && p.vehiculo_id === vehiculo_id
    )
      ? plans.map((p) =>
          p.usuario_id === usuario_id && p.vehiculo_id === vehiculo_id ? updatedPlan : p
        )
      : [...plans, updatedPlan];
    writeLocal(DEMO_STORAGE_KEYS.PLANS, nextPlans);
    return updatedPlan;
  }

  try {
    const planDocId = `${usuario_id}_${vehiculo_id}`;
    await setDoc(doc(db, 'plans', planDocId), { ...updatedPlan, id: planDocId }, { merge: true });
    return updatedPlan;
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

export async function getAllUserPlans(usuario_id, isDemo = false) {
  if (!usuario_id) return [];
  if (isDemo) {
    return readLocal(DEMO_STORAGE_KEYS.PLANS, []).filter(
      (p) => p.usuario_id === usuario_id
    );
  }

  try {
    const q = query(collection(db, 'plans'), where('usuario_id', '==', usuario_id));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data());
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}

// ============================================================================
// IMPORTAR COPIA DE SEGURIDAD (JSON)
// ============================================================================

export async function importUserBackup(usuario_id, backupPayload, isDemo = false) {
  if (!backupPayload || !Array.isArray(backupPayload.vehiculos)) {
    throw new Error('El archivo JSON no tiene un formato válido de AutoHistorial.');
  }

  if (isDemo) {
    const vehicles = readLocal(DEMO_STORAGE_KEYS.VEHICLES, []).filter(
      (v) => v.usuario_id !== usuario_id
    );
    const records = readLocal(DEMO_STORAGE_KEYS.RECORDS, []).filter(
      (r) => r.usuario_id !== usuario_id
    );
    const plans = readLocal(DEMO_STORAGE_KEYS.PLANS, []).filter(
      (p) => p.usuario_id !== usuario_id
    );

    writeLocal(DEMO_STORAGE_KEYS.VEHICLES, [
      ...vehicles,
      ...backupPayload.vehiculos.map((v) => ({ ...v, usuario_id })),
    ]);
    writeLocal(DEMO_STORAGE_KEYS.RECORDS, [
      ...records,
      ...(backupPayload.registros || []).map((r) => ({ ...r, usuario_id })),
    ]);
    writeLocal(DEMO_STORAGE_KEYS.PLANS, [
      ...plans,
      ...(backupPayload.planes || []).map((p) => ({ ...p, usuario_id })),
    ]);
    return;
  }

  try {
    const vehicleWrites = backupPayload.vehiculos.map((v) => {
      const vid = v.vehiculo_id || generateId('veh');
      return setDoc(doc(db, 'vehicles', vid), { ...v, vehiculo_id: vid, usuario_id }, { merge: true });
    });

    const recordWrites = (backupPayload.registros || []).map((r) => {
      const rid = r.id || generateId('rec');
      return setDoc(doc(db, 'records', rid), { ...r, id: rid, usuario_id }, { merge: true });
    });

    const planWrites = (backupPayload.planes || []).map((p) => {
      const planDocId = `${usuario_id}_${p.vehiculo_id}`;
      return setDoc(
        doc(db, 'plans', planDocId),
        { ...p, id: planDocId, usuario_id },
        { merge: true }
      );
    });

    await Promise.all([...vehicleWrites, ...recordWrites, ...planWrites]);
  } catch (err) {
    throw new Error(translateFirebaseError(err));
  }
}
