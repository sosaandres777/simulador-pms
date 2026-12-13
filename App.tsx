import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PmsProvider, usePms } from './context/PmsContext';
import { AvailabilityGrid } from './components/AvailabilityGrid';
import { BillingAndCashier } from './components/BillingAndCashier';
import { CheckInModal, CheckOutModal } from './components/CheckInOutModal';
import { DepartmentsView } from './components/DepartmentsView';
import { FrontDeskMovements } from './components/FrontDeskMovements';
import { GuestDirectory } from './components/GuestDirectory';
import { HeaderBar } from './components/HeaderBar';
import { HotelSettings } from './components/HotelSettings';
import { HousekeepingBoard } from './components/HousekeepingBoard';
import { NightAuditAndReports } from './components/NightAuditAndReports';
import { PointOfSaleModule } from './components/PointOfSaleModule';
import { PracticeMode } from './components/PracticeMode';
import { ReservationDetailDrawer } from './components/ReservationDetailDrawer';
import { SalesChannels } from './components/SalesChannels';
import { NavegacionContextual, ShiftKpiStrip } from './components/ShiftKpiStrip';
import { ShiftLogbook } from './components/ShiftLogbook';
import { SidebarNav } from './components/SidebarNav';
import { EstadoHabitacion, ModuloActivo, Reserva } from './types/pms';

const WorkspaceShell: React.FC = () => {
  const { propiedadActivaId } = usePms();
  const [moduloActivo, setModuloActivo] = useState<ModuloActivo>('grilla');
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const [reservaCuentaFocoId, setReservaCuentaFocoId] = useState<string | null>(null);
  const [huespedFocoId, setHuespedFocoId] = useState<string | null>(null);
  const [pestanaMovimientos, setPestanaMovimientos] = useState<'llegadas' | 'salidas' | 'alojados'>(
    'llegadas'
  );
  const [filtroEstadoGrilla, setFiltroEstadoGrilla] = useState<EstadoHabitacion | 'Todos'>('Todos');
  const [filtroEstadoLimpieza, setFiltroEstadoLimpieza] = useState<EstadoHabitacion | 'Todos'>(
    'Todos'
  );

  // Gestión global desde el buscador rápido del encabezado
  const [reservaDetalleGlobal, setReservaDetalleGlobal] = useState<Reserva | null>(null);
  const [modalIngresoGlobal, setModalIngresoGlobal] = useState<Reserva | null>(null);
  const [modalEgresoGlobal, setModalEgresoGlobal] = useState<Reserva | null>(null);
  const [feedbackGlobal, setFeedbackGlobal] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);

  const irACuentaReserva = (reservaId: string) => {
    setReservaCuentaFocoId(reservaId);
    setModuloActivo('cuentas');
  };

  const manejarNavegacionContexto = (ctx: NavegacionContextual) => {
    setModuloActivo(ctx.modulo);
    if (ctx.modulo === 'movimientos' && ctx.pestanaMovimientos) {
      setPestanaMovimientos(ctx.pestanaMovimientos);
    }
    if (ctx.modulo === 'grilla') {
      setFiltroEstadoGrilla(ctx.filtroEstadoHabitacion || 'Todos');
    }
    if (ctx.modulo === 'limpieza') {
      setFiltroEstadoLimpieza(ctx.filtroEstadoHabitacion || 'Todos');
    }
  };

  const manejarCambioModulo = (mod: ModuloActivo) => {
    if (mod !== 'cuentas') setReservaCuentaFocoId(null);
    if (mod !== 'huespedes') setHuespedFocoId(null);
    if (mod === 'grilla') setFiltroEstadoGrilla('Todos');
    if (mod === 'limpieza') setFiltroEstadoLimpieza('Todos');
    setModuloActivo(mod);
  };

  const timerFeedbackRef = useRef<number | null>(null);

  useEffect(() => {
    setReservaCuentaFocoId(null);
    setHuespedFocoId(null);
    setReservaDetalleGlobal(null);
    setModalIngresoGlobal(null);
    setModalEgresoGlobal(null);
  }, [propiedadActivaId]);

  useEffect(() => {
    return () => {
      if (timerFeedbackRef.current) window.clearTimeout(timerFeedbackRef.current);
    };
  }, []);

  const mostrarFeedback = (tipo: 'exito' | 'error', texto: string) => {
    if (timerFeedbackRef.current) window.clearTimeout(timerFeedbackRef.current);
    setFeedbackGlobal({ tipo, texto });
    timerFeedbackRef.current = window.setTimeout(() => {
      setFeedbackGlobal(null);
      timerFeedbackRef.current = null;
    }, 5000);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] text-slate-900 dark:bg-[#0B111A] dark:text-slate-100">
      <HeaderBar
        onSeleccionarReservaBusqueda={(reserva) => setReservaDetalleGlobal(reserva)}
        onSeleccionarHuespedBusqueda={(huespedId) => {
          setHuespedFocoId(huespedId);
          setModuloActivo('huespedes');
        }}
        onSeleccionarHabitacionBusqueda={() => manejarCambioModulo('limpieza')}
        onAbrirMenu={() => setMenuMovilAbierto(true)}
      />

      <ShiftKpiStrip
        moduloActivo={moduloActivo}
        onNavegarContexto={manejarNavegacionContexto}
      />

      <div className="flex flex-1 flex-col lg:flex-row min-h-0">
        <SidebarNav
          moduloActivo={moduloActivo}
          onCambiarModulo={manejarCambioModulo}
          menuMovilAbierto={menuMovilAbierto}
          onCerrarMenuMovil={() => setMenuMovilAbierto(false)}
          onAbrirMenuMovil={() => setMenuMovilAbierto(true)}
        />

        <main className="flex-1 min-w-0 p-2.5 sm:p-4 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] lg:pb-12">
          {feedbackGlobal && (
            <div
              className={`mb-3 flex items-center justify-between gap-2 rounded-md border px-3.5 py-2 text-xs font-medium ${
                feedbackGlobal.tipo === 'exito'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              <span>{feedbackGlobal.texto}</span>
              <button type="button" onClick={() => setFeedbackGlobal(null)} className="p-1">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {moduloActivo === 'grilla' && (
            <AvailabilityGrid
              onIrACuentaReserva={irACuentaReserva}
              filtroEstadoInicial={filtroEstadoGrilla}
            />
          )}
          {moduloActivo === 'movimientos' && (
            <FrontDeskMovements
              onIrACuentaReserva={irACuentaReserva}
              pestanaInicial={pestanaMovimientos}
            />
          )}
          {moduloActivo === 'huespedes' && <GuestDirectory huespedInicialId={huespedFocoId} />}
          {moduloActivo === 'limpieza' && (
            <HousekeepingBoard filtroEstadoInicial={filtroEstadoLimpieza} />
          )}
          {moduloActivo === 'cuentas' && (
            <BillingAndCashier reservaInicialId={reservaCuentaFocoId} />
          )}
          {moduloActivo === 'puntoventa' && <PointOfSaleModule />}
          {moduloActivo === 'canales' && <SalesChannels />}
          {moduloActivo === 'auditoria' && <NightAuditAndReports />}
          {moduloActivo === 'novedades' && <ShiftLogbook />}
          {moduloActivo === 'departamentos' && (
            <DepartmentsView onNavegarModulo={manejarCambioModulo} />
          )}
          {moduloActivo === 'practica' && (
            <PracticeMode onNavegarModulo={manejarCambioModulo} />
          )}
          {moduloActivo === 'configuracion' && <HotelSettings />}
        </main>
      </div>

      <ReservationDetailDrawer
        reserva={reservaDetalleGlobal}
        onCerrar={() => setReservaDetalleGlobal(null)}
        onIrACuentaReserva={(resId) => {
          setReservaDetalleGlobal(null);
          irACuentaReserva(resId);
        }}
        onAbrirIngreso={(res) => {
          setReservaDetalleGlobal(null);
          setModalIngresoGlobal(res);
        }}
        onAbrirEgreso={(res) => {
          setReservaDetalleGlobal(null);
          setModalEgresoGlobal(res);
        }}
        onFeedback={mostrarFeedback}
      />

      {modalIngresoGlobal && (
        <CheckInModal
          reservaInicial={modalIngresoGlobal}
          onCerrar={() => setModalIngresoGlobal(null)}
          onExito={(msg) => {
            setModalIngresoGlobal(null);
            mostrarFeedback('exito', msg);
          }}
        />
      )}

      {modalEgresoGlobal && (
        <CheckOutModal
          reserva={modalEgresoGlobal}
          onCerrar={() => setModalEgresoGlobal(null)}
          onExito={(msg) => {
            setModalEgresoGlobal(null);
            mostrarFeedback('exito', msg);
          }}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <PmsProvider>
      <WorkspaceShell />
    </PmsProvider>
  );
}
