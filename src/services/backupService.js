import {
  getAllUserPlans,
  getAllUserRecords,
  getVehiclesByUser,
} from './storageService';
import { getTodayISO } from '../utils/formatters';

export async function exportUserBackupJSON(session) {
  if (!session?.usuario_id) return;

  const isDemo = Boolean(session.isDemo);
  const [vehiculos, registros, planes] = await Promise.all([
    getVehiclesByUser(session.usuario_id, isDemo),
    getAllUserRecords(session.usuario_id, isDemo),
    getAllUserPlans(session.usuario_id, isDemo),
  ]);

  const payload = {
    app: 'AutoHistorial',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    usuario: {
      usuario_id: session.usuario_id,
      email: session.email,
      nombre: session.nombre,
    },
    vehiculos,
    registros,
    planes,
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `autohistorial-copia-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
