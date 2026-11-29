import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Car,
  ChevronDown,
  ClipboardList,
  Home,
  Loader2,
  Plus,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import AuthScreen from './components/AuthScreen';
import DashboardView from './components/DashboardView';
import HistoryPrintView from './components/HistoryPrintView';
import InvoicePreviewModal from './components/InvoicePreviewModal';
import MaintenancePlanView from './components/MaintenancePlanView';
import OdometerSheet from './components/OdometerSheet';
import RecordFormSheet from './components/RecordFormSheet';
import SettingsModal from './components/SettingsModal';
import VehicleModal from './components/VehicleModal';
import VehicleSwitcher from './components/VehicleSwitcher';
import WarrantiesView from './components/WarrantiesView';
import { calculatePlanPrediction } from './services/maintenancePredictor';
import {
  deleteRecord,
  deleteVehicle,
  getRecordsByVehicle,
  getVehiclePlan,
  getVehiclesByUser,
  logoutUser,
  saveRecord,
  saveVehicle,
  saveVehiclePlan,
  subscribeAuthState,
  updateVehicleOdometer,
} from './services/storageService';

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'plan', label: 'Plan', icon: CalendarClock },
  { id: 'garantias', label: 'Garantías', icon: ShieldCheck },
  { id: 'historial', label: 'Historial', icon: ClipboardList },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [activeVehicleId, setActiveVehicleId] = useState(null);
  const [records, setRecords] = useState([]);
  const [plan, setPlan] = useState(null);
  const [activeTab, setActiveTab] = useState('inicio');
  const [loadingData, setLoadingData] = useState(false);
  const [appError, setAppError] = useState('');

  // Modales y hojas inferiores
  const [showVehicleSwitcher, setShowVehicleSwitcher] = useState(false);
  const [vehicleModalState, setVehicleModalState] = useState(null);
  const [showOdometerSheet, setShowOdometerSheet] = useState(false);
  const [recordSheetState, setRecordSheetState] = useState(null);
  const [previewFactura, setPreviewFactura] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const loadUserVehicles = useCallback(async (currentSession, preferredVehicleId = null) => {
    if (!currentSession?.usuario_id) {
      setVehicles([]);
      setActiveVehicleId(null);
      return;
    }

    setLoadingData(true);
    setAppError('');
    try {
      const list = await getVehiclesByUser(
        currentSession.usuario_id,
        Boolean(currentSession.isDemo)
      );
      setVehicles(list);

      const savedId =
        preferredVehicleId ||
        localStorage.getItem(`autohistorial_v1_active_vehicle_${currentSession.usuario_id}`);
      const valid = list.find((v) => v.vehiculo_id === savedId);
      const nextId = valid ? valid.vehiculo_id : list[0]?.vehiculo_id || null;

      setActiveVehicleId(nextId);
      if (nextId) {
        localStorage.setItem(
          `autohistorial_v1_active_vehicle_${currentSession.usuario_id}`,
          nextId
        );
      }
    } catch (err) {
      setAppError(err.message || 'No se pudieron cargar tus vehículos.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  const loadVehicleData = useCallback(async (currentSession, vehiculo_id) => {
    if (!currentSession?.usuario_id || !vehiculo_id) {
      setRecords([]);
      setPlan(null);
      return;
    }

    setAppError('');
    try {
      const isDemo = Boolean(currentSession.isDemo);
      const [vehicleRecords, vehiclePlan] = await Promise.all([
        getRecordsByVehicle(currentSession.usuario_id, vehiculo_id, isDemo),
        getVehiclePlan(currentSession.usuario_id, vehiculo_id, isDemo),
      ]);
      setRecords(vehicleRecords);
      setPlan(vehiclePlan);
    } catch (err) {
      setAppError(err.message || 'No se pudieron cargar los datos del vehículo.');
    }
  }, []);

  useEffect(() => {
    if (session?.usuario_id) {
      loadUserVehicles(session);
    } else {
      setVehicles([]);
      setActiveVehicleId(null);
      setRecords([]);
      setPlan(null);
    }
  }, [session?.usuario_id, session?.isDemo, loadUserVehicles]);

  useEffect(() => {
    if (session?.usuario_id && activeVehicleId) {
      loadVehicleData(session, activeVehicleId);
    } else {
      setRecords([]);
      setPlan(null);
    }
  }, [session?.usuario_id, session?.isDemo, activeVehicleId, loadVehicleData]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, session?.usuario_id, activeVehicleId]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.vehiculo_id === activeVehicleId) || null,
    [vehicles, activeVehicleId]
  );

  const predictions = useMemo(() => {
    if (!plan?.items || !activeVehicle) return [];
    return plan.items
      .filter((item) => item.activo !== false)
      .map((item) =>
        calculatePlanPrediction(item, records, activeVehicle, plan.kmMensualesEstimados)
      );
  }, [plan, records, activeVehicle]);

  function handleAuthenticated(nextSession) {
    setSession(nextSession);
    setActiveTab('inicio');
  }

  async function handleLogout() {
    await logoutUser();
    setSession(null);
    setVehicles([]);
    setActiveVehicleId(null);
    setRecords([]);
    setPlan(null);
    setShowSettings(false);
    setAppError('');
  }

  function handleSelectVehicle(vehiculo_id) {
    setActiveVehicleId(vehiculo_id);
    if (session?.usuario_id) {
      localStorage.setItem(`autohistorial_v1_active_vehicle_${session.usuario_id}`, vehiculo_id);
    }
    setShowVehicleSwitcher(false);
  }

  async function handleSaveVehicle(vehicleInput) {
    try {
      const saved = await saveVehicle(
        session.usuario_id,
        vehicleInput,
        Boolean(session.isDemo)
      );
      await loadUserVehicles(session, saved.vehiculo_id);
      setVehicleModalState(null);
    } catch (err) {
      setAppError(err.message || 'No se pudo guardar el vehículo.');
    }
  }

  async function handleDeleteVehicle(vehiculo_id) {
    try {
      await deleteVehicle(session.usuario_id, vehiculo_id, Boolean(session.isDemo));
      localStorage.removeItem(`autohistorial_v1_active_vehicle_${session.usuario_id}`);
      await loadUserVehicles(session);
      setVehicleModalState(null);
    } catch (err) {
      setAppError(err.message || 'No se pudo eliminar el vehículo.');
    }
  }

  async function handleSaveOdometer(newKm) {
    if (!activeVehicle) return;
    try {
      await updateVehicleOdometer(
        session.usuario_id,
        activeVehicle.vehiculo_id,
        newKm,
        Boolean(session.isDemo)
      );
      await loadUserVehicles(session, activeVehicle.vehiculo_id);
      setShowOdometerSheet(false);
    } catch (err) {
      setAppError(err.message || 'No se pudo actualizar el kilometraje.');
    }
  }

  async function handleSaveRecord(recordInput) {
    if (!activeVehicle) return;
    await saveRecord(
      session.usuario_id,
      activeVehicle.vehiculo_id,
      recordInput,
      Boolean(session.isDemo)
    );
    await Promise.all([
      loadUserVehicles(session, activeVehicle.vehiculo_id),
      loadVehicleData(session, activeVehicle.vehiculo_id),
    ]);
    setRecordSheetState(null);
  }

  async function handleDeleteRecord(record) {
    await deleteRecord(session.usuario_id, record, Boolean(session.isDemo));
    await loadVehicleData(session, activeVehicle.vehiculo_id);
    setRecordSheetState(null);
  }

  async function handleSavePlan(updatedPlan) {
    if (!activeVehicle) return;
    try {
      const savedPlan = await saveVehiclePlan(
        session.usuario_id,
        activeVehicle.vehiculo_id,
        updatedPlan,
        Boolean(session.isDemo)
      );
      setPlan(savedPlan);
    } catch (err) {
      setAppError(err.message || 'No se pudo guardar el plan de mantenimiento.');
    }
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="mt-3 text-sm font-semibold">Cargando AutoHistorial...</p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28 sm:pb-24 print:bg-white print:pb-0">
      {/* Cabecera móvil y escritorio */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          {activeVehicle ? (
            <button
              type="button"
              onClick={() => setShowVehicleSwitcher(true)}
              className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition active:scale-[0.98] hover:bg-slate-100"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Car className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-sm font-extrabold text-slate-900">
                    {activeVehicle.alias}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                </div>
                {activeVehicle.matricula && (
                  <p className="truncate text-[11px] font-semibold text-slate-500">
                    {activeVehicle.matricula}
                  </p>
                )}
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Car className="h-5 w-5" />
              </div>
              <span className="text-base font-extrabold text-slate-900">AutoHistorial</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {activeVehicle && (
              <button
                type="button"
                onClick={() => setRecordSheetState({})}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/20 transition active:scale-95 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Nuevo registro</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
              aria-label="Ajustes y copia de seguridad"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="mx-auto max-w-3xl px-4 pt-4 print:max-w-full print:px-0 print:pt-0">
        {appError && (
          <div className="no-print mb-4 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{appError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAppError('')}
              className="shrink-0 text-red-500 hover:text-red-700"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loadingData && vehicles.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            <p className="mt-2 text-xs font-semibold">Cargando tus vehículos...</p>
          </div>
        ) : !activeVehicle ? (
          <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-soft">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Car className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              ¡Bienvenido, {session.nombre}!
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Añade tu primer vehículo en 10 segundos. Solo necesitas ponerle un nombre o modelo.
            </p>
            <button
              type="button"
              onClick={() => setVehicleModalState({})}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition active:scale-[0.98] hover:bg-blue-700 sm:w-auto"
            >
              <Plus className="h-5 w-5" />
              <span>Añadir mi primer vehículo</span>
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'inicio' && (
              <DashboardView
                vehicle={activeVehicle}
                records={records}
                predictions={predictions}
                onOpenOdometer={() => setShowOdometerSheet(true)}
                onOpenNewRecord={() => setRecordSheetState({})}
                onEditRecord={(rec) => setRecordSheetState({ record: rec })}
                onOpenInvoice={(factura) => setPreviewFactura(factura)}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'plan' && (
              <MaintenancePlanView
                key={activeVehicle.vehiculo_id}
                vehicle={activeVehicle}
                plan={plan}
                predictions={predictions}
                onSavePlan={handleSavePlan}
                onOpenOdometer={() => setShowOdometerSheet(true)}
                onQuickRegisterPlanItem={(planItem) =>
                  setRecordSheetState({ defaultPlanItem: planItem })
                }
              />
            )}

            {activeTab === 'garantias' && (
              <WarrantiesView
                vehicle={activeVehicle}
                records={records}
                onOpenInvoice={(factura) => setPreviewFactura(factura)}
                onEditRecord={(rec) => setRecordSheetState({ record: rec })}
              />
            )}

            {activeTab === 'historial' && (
              <HistoryPrintView
                vehicle={activeVehicle}
                records={records}
                onOpenInvoice={(factura) => setPreviewFactura(factura)}
                onEditRecord={(rec) => setRecordSheetState({ record: rec })}
              />
            )}
          </>
        )}
      </main>

      {/* Navegación inferior ergonómica para una sola mano */}
      {activeVehicle && (
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md safe-bottom">
          <div className="mx-auto grid max-w-3xl grid-cols-4 px-2 pt-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition ${
                    isActive ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                  <span className={`text-[11px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modales y hojas inferiores */}
      {showVehicleSwitcher && (
        <VehicleSwitcher
          vehicles={vehicles}
          activeVehicleId={activeVehicleId}
          onSelect={handleSelectVehicle}
          onAddNew={() => {
            setShowVehicleSwitcher(false);
            setVehicleModalState({});
          }}
          onEditVehicle={(v) => {
            setShowVehicleSwitcher(false);
            setVehicleModalState({ vehicle: v });
          }}
          onClose={() => setShowVehicleSwitcher(false)}
        />
      )}

      {vehicleModalState !== null && (
        <VehicleModal
          vehicle={vehicleModalState.vehicle}
          onSave={handleSaveVehicle}
          onDelete={vehicleModalState.vehicle ? handleDeleteVehicle : null}
          onClose={() => setVehicleModalState(null)}
        />
      )}

      {showOdometerSheet && activeVehicle && (
        <OdometerSheet
          vehicle={activeVehicle}
          onSave={handleSaveOdometer}
          onClose={() => setShowOdometerSheet(false)}
        />
      )}

      {recordSheetState !== null && activeVehicle && (
        <RecordFormSheet
          record={recordSheetState.record}
          defaultCategory={recordSheetState.defaultCategory}
          defaultPlanItem={recordSheetState.defaultPlanItem}
          vehicle={activeVehicle}
          isDemo={Boolean(session.isDemo)}
          onSave={handleSaveRecord}
          onDelete={recordSheetState.record ? handleDeleteRecord : null}
          onClose={() => setRecordSheetState(null)}
        />
      )}

      {previewFactura && (
        <InvoicePreviewModal
          factura={previewFactura}
          onClose={() => setPreviewFactura(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          session={session}
          onImportSuccess={async () => {
            await loadUserVehicles(session);
            if (activeVehicleId) {
              await loadVehicleData(session, activeVehicleId);
            }
          }}
          onLogout={handleLogout}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
