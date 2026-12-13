import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  GripVertical,
  Plus,
  UserCheck,
  X,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { EstadoEstadia, EstadoHabitacion, OrigenReserva, Reserva, TipoHabitacion } from '../types/pms';
import {
  diferenciaDias,
  esFinDeSemana,
  formatearFechaCorta,
  formatearFechaLarga,
  generarRangoFechas,
  sumarDias,
} from '../utils/dates';
import { FeriadoArgentina, obtenerFeriadoArgentina } from '../utils/argentinaHolidays';
import { calcularOcupacionPorFecha, TIPOS_HABITACION_ORDEN } from '../utils/pricing';
import { CheckInModal, CheckOutModal } from './CheckInOutModal';
import { HolidayCalendarPopover } from './HolidayCalendarPopover';
import { ReservationDetailDrawer } from './ReservationDetailDrawer';
import { SideDrawer } from './SideDrawer';

interface AvailabilityGridProps {
  onIrACuentaReserva: (reservaId: string) => void;
  filtroEstadoInicial?: EstadoHabitacion | 'Todos';
}

interface PropuestaMovimiento {
  reserva: Reserva;
  destinoHabitacionId: string;
  nuevaFechaIngreso: string;
  nuevaFechaSalida: string;
  valido: boolean;
  motivoBloqueo?: string;
  advertencias: string[];
}

interface ArrastreActivo {
  reserva: Reserva;
  x: number;
  y: number;
}

interface CeldaDestinoHover {
  habitacionId: string;
  fecha: string;
  valido: boolean;
  motivoBloqueo?: string;
  advertencias: string[];
}

const DIAS_VISIBLES = 14;

function abreviarTipo(tipo: TipoHabitacion): string {
  switch (tipo) {
    case 'Single':
      return 'Single';
    case 'Doble matrimonial':
      return 'D. Mat.';
    case 'Doble twin':
      return 'D. Twin';
    case 'Triple':
      return 'Triple';
    case 'Cuádruple':
      return 'Cuád.';
    case 'Suite':
      return 'Suite';
    case 'Comunicadas / familiares':
      return 'Fam./Com.';
  }
}

function abreviarOrigen(origen: OrigenReserva): string {
  switch (origen) {
    case 'Recepción directa':
      return 'Directa';
    case 'Sin reserva':
      return 'Sin res.';
    case 'Motor web propio':
      return 'Web';
    case 'Agencia corporativa':
      return 'Corp.';
    default:
      return origen;
  }
}

function claseEstadoHabitacion(estado: EstadoHabitacion): string {
  switch (estado) {
    case 'Libre y limpia':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100 dark:text-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-900/60';
    case 'Libre y sucia':
      return 'text-amber-900 bg-amber-50 border-amber-200 hover:bg-amber-100 dark:text-amber-200 dark:bg-amber-950/50 dark:border-amber-900/60';
    case 'En limpieza':
      return 'text-sky-900 bg-sky-50 border-sky-200 hover:bg-sky-100 dark:text-sky-200 dark:bg-sky-950/50 dark:border-sky-900/60';
    case 'Ocupada':
      return 'text-slate-800 bg-slate-100 border-slate-300 dark:text-slate-100 dark:bg-slate-800 dark:border-slate-700';
    case 'Fuera de servicio':
      return 'text-rose-900 bg-rose-50 border-rose-200 hover:bg-rose-100 dark:text-rose-200 dark:bg-rose-950/50 dark:border-rose-900/60';
  }
}

function etiquetaCortaEstadoHab(estado: EstadoHabitacion): string {
  switch (estado) {
    case 'Libre y limpia':
      return 'Limpia';
    case 'Libre y sucia':
      return 'Sucia';
    case 'En limpieza':
      return 'Limpieza';
    case 'Ocupada':
      return 'Ocupada';
    case 'Fuera de servicio':
      return 'Bloq.';
  }
}

function claseBarraEstadia(estado: EstadoEstadia): string {
  switch (estado) {
    case 'Alojado':
      return 'bg-slate-900 text-white border-slate-950 dark:bg-blue-600 dark:text-white dark:border-blue-500';
    case 'Egreso del día':
      return 'bg-amber-600 text-white border-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-400';
    case 'Reservada':
      return 'bg-teal-700 text-white border-teal-800 dark:bg-teal-600 dark:text-white dark:border-teal-500';
    case 'No presentado':
      return 'bg-rose-700 text-white border-rose-800 dark:bg-rose-800 dark:text-rose-100 dark:border-rose-700';
    default:
      return 'bg-slate-500 text-white border-slate-600';
  }
}

export const AvailabilityGrid: React.FC<AvailabilityGridProps> = ({
  onIrACuentaReserva,
  filtroEstadoInicial,
}) => {
  const {
    estado,
    validarMovimientoReserva,
    moverReserva,
    actualizarEstadoHabitacion,
  } = usePms();

  const [fechaInicioVentana, setFechaInicioVentana] = useState<string>(() =>
    sumarDias(estado.config.fechaOperativa, -1)
  );
  const ultimaFechaOpRef = useRef(estado.config.fechaOperativa);
  const [filtroTipo, setFiltroTipo] = useState<TipoHabitacion | 'Todos'>('Todos');
  const [filtroEstadoHab, setFiltroEstadoHab] = useState<EstadoHabitacion | 'Todos'>(
    filtroEstadoInicial || 'Todos'
  );
  const [feriadoDestacado, setFeriadoDestacado] = useState<FeriadoArgentina | null>(null);
  const [habitacionEstadoAbiertoId, setHabitacionEstadoAbiertoId] = useState<string | null>(null);

  useEffect(() => {
    if (ultimaFechaOpRef.current !== estado.config.fechaOperativa) {
      ultimaFechaOpRef.current = estado.config.fechaOperativa;
      setFechaInicioVentana(sumarDias(estado.config.fechaOperativa, -1));
    }
  }, [estado.config.fechaOperativa]);

  useEffect(() => {
    if (filtroEstadoInicial) {
      setFiltroEstadoHab(filtroEstadoInicial);
    }
  }, [filtroEstadoInicial]);

  // Estado unificado de arrastre (ratón, lápiz y táctil con eventos Pointer)
  const [arrastreActivo, setArrastreActivo] = useState<ArrastreActivo | null>(null);
  const [celdaDestinoHover, setCeldaDestinoHover] = useState<CeldaDestinoHover | null>(null);
  const [propuestaMovimiento, setPropuestaMovimiento] = useState<PropuestaMovimiento | null>(null);
  const [registrarNovedadCheck, setRegistrarNovedadCheck] = useState<boolean>(true);

  const scrollGridRef = useRef<HTMLDivElement>(null);
  const arrastreActivoRef = useRef<ArrastreActivo | null>(null);
  const celdaHoverRef = useRef<CeldaDestinoHover | null>(null);
  const suprimirClicHastaRef = useRef<number>(0);
  const arrastrePendienteRef = useRef<{
    reserva: Reserva;
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    timerId?: number;
  } | null>(null);

  const validarRef = useRef(validarMovimientoReserva);
  validarRef.current = validarMovimientoReserva;

  // Drawers
  const [reservaSeleccionada, setReservaSeleccionada] = useState<Reserva | null>(null);
  const [modalNuevaReserva, setModalNuevaReserva] = useState<{
    habitacionId?: string;
    fechaIngreso?: string;
    reservaExistente?: Reserva;
    soloReserva?: boolean;
    modoSinReserva?: boolean;
  } | null>(null);

  const [modalEgresoReserva, setModalEgresoReserva] = useState<Reserva | null>(null);
  const [mensajeFeedback, setMensajeFeedback] = useState<{
    tipo: 'exito' | 'error';
    texto: string;
  } | null>(null);
  const timerFeedbackRef = useRef<number | null>(null);

  useEffect(() => {
    const idsReservas = new Set(estado.reservas.map((r) => r.id));
    if (reservaSeleccionada && !idsReservas.has(reservaSeleccionada.id)) {
      setReservaSeleccionada(null);
    }
    if (modalEgresoReserva && !idsReservas.has(modalEgresoReserva.id)) {
      setModalEgresoReserva(null);
    }
    if (propuestaMovimiento && !idsReservas.has(propuestaMovimiento.reserva.id)) {
      setPropuestaMovimiento(null);
    }
  }, [estado.reservas, reservaSeleccionada, modalEgresoReserva, propuestaMovimiento]);

  useEffect(() => {
    return () => {
      if (timerFeedbackRef.current) window.clearTimeout(timerFeedbackRef.current);
      if (arrastrePendienteRef.current?.timerId) {
        window.clearTimeout(arrastrePendienteRef.current.timerId);
      }
    };
  }, []);

  const fechasVentana = useMemo(
    () => generarRangoFechas(fechaInicioVentana, DIAS_VISIBLES),
    [fechaInicioVentana]
  );

  const finVentana = useMemo(
    () => sumarDias(fechaInicioVentana, DIAS_VISIBLES),
    [fechaInicioVentana]
  );

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );

  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );

  const feriadosPorFecha = useMemo(() => {
    const mapa = new Map<string, FeriadoArgentina | undefined>();
    fechasVentana.forEach((f) => {
      mapa.set(f, obtenerFeriadoArgentina(f));
    });
    return mapa;
  }, [fechasVentana]);

  const habitacionesFiltradas = useMemo(() => {
    return estado.habitaciones.filter((h) => {
      if (filtroTipo !== 'Todos' && h.tipo !== filtroTipo) return false;
      if (filtroEstadoHab !== 'Todos' && h.estado !== filtroEstadoHab) return false;
      return true;
    });
  }, [estado.habitaciones, filtroTipo, filtroEstadoHab]);

  const reservasPorHabitacion = useMemo(() => {
    const mapa = new Map<string, Reserva[]>();
    for (const r of estado.reservas) {
      if (
        r.estado === 'Cancelada' ||
        r.estado === 'Egresado' ||
        r.fechaSalida <= fechaInicioVentana ||
        r.fechaIngreso >= finVentana
      ) {
        continue;
      }
      const lista = mapa.get(r.habitacionId);
      if (lista) {
        lista.push(r);
      } else {
        mapa.set(r.habitacionId, [r]);
      }
    }
    return mapa;
  }, [estado.reservas, fechaInicioVentana, finVentana]);

  const disponibilidadPorFecha = useMemo(() => {
    const operativas = estado.habitaciones.filter((h) => h.estado !== 'Fuera de servicio').length;
    const reservasActivas = estado.reservas.filter(
      (r) =>
        r.estado !== 'Cancelada' &&
        r.estado !== 'No presentado' &&
        r.estado !== 'Egresado'
    );
    return fechasVentana.reduce((acc, fecha) => {
      let ocupadasDia = 0;
      for (const r of reservasActivas) {
        if (r.fechaIngreso <= fecha && r.fechaSalida > fecha) ocupadasDia++;
      }
      const libres = Math.max(0, operativas - ocupadasDia);
      const porcentaje = operativas > 0 ? Math.round((ocupadasDia / operativas) * 100) : 0;
      acc[fecha] = { libres, ocupadas: ocupadasDia, porcentaje };
      return acc;
    }, {} as Record<string, { libres: number; ocupadas: number; porcentaje: number }>);
  }, [fechasVentana, estado.habitaciones, estado.reservas]);

  const ocupacionHoy = useMemo(
    () =>
      calcularOcupacionPorFecha(
        estado.habitaciones,
        estado.reservas,
        estado.config.fechaOperativa
      ),
    [estado.habitaciones, estado.reservas, estado.config.fechaOperativa]
  );

  const reglasActivasCount = useMemo(
    () => estado.config.reglasTarifa.filter((r) => r.activa).length,
    [estado.config.reglasTarifa]
  );

  const saldosPorReserva = useMemo(() => {
    const mapa: Record<string, { cargos: number; pagos: number }> = {};
    estado.cargos.forEach((c) => {
      if (!mapa[c.reservaId]) mapa[c.reservaId] = { cargos: 0, pagos: 0 };
      mapa[c.reservaId].cargos += c.total;
    });
    estado.pagos.forEach((p) => {
      if (!mapa[p.reservaId]) mapa[p.reservaId] = { cargos: 0, pagos: 0 };
      mapa[p.reservaId].pagos += p.monto;
    });
    return mapa;
  }, [estado.cargos, estado.pagos]);

  const mostrarToast = (tipo: 'exito' | 'error', texto: string) => {
    if (timerFeedbackRef.current) window.clearTimeout(timerFeedbackRef.current);
    setMensajeFeedback({ tipo, texto });
    timerFeedbackRef.current = window.setTimeout(() => {
      setMensajeFeedback(null);
      timerFeedbackRef.current = null;
    }, 5000);
  };

  const evaluarCeldaBajoPuntero = (clientX: number, clientY: number, reserva: Reserva) => {
    const elemento = document.elementFromPoint(clientX, clientY);
    const celda = elemento?.closest('[data-celda-hab]') as HTMLElement | null;

    if (!celda) {
      celdaHoverRef.current = null;
      setCeldaDestinoHover(null);
      return;
    }

    const habId = celda.getAttribute('data-celda-hab');
    const fecha = celda.getAttribute('data-celda-fecha');
    if (!habId || !fecha) {
      celdaHoverRef.current = null;
      setCeldaDestinoHover(null);
      return;
    }

    const noches = Math.max(1, diferenciaDias(reserva.fechaIngreso, reserva.fechaSalida));
    const nuevaSalida = sumarDias(fecha, noches);
    const validacion = validarRef.current(reserva.id, habId, fecha, nuevaSalida);

    const siguienteHover: CeldaDestinoHover = {
      habitacionId: habId,
      fecha,
      valido: validacion.valido,
      motivoBloqueo: validacion.motivoBloqueo,
      advertencias: validacion.advertencias,
    };
    celdaHoverRef.current = siguienteHover;
    setCeldaDestinoHover(siguienteHover);
  };

  const activarModoArrastre = (reserva: Reserva, x: number, y: number) => {
    if (arrastrePendienteRef.current?.timerId) {
      window.clearTimeout(arrastrePendienteRef.current.timerId);
    }
    const activo: ArrastreActivo = { reserva, x, y };
    arrastreActivoRef.current = activo;
    setArrastreActivo(activo);
    evaluarCeldaBajoPuntero(x, y, reserva);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignorar si el navegador bloquea vibración
      }
    }
  };

  useEffect(() => {
    const manejarPointerMove = (e: PointerEvent) => {
      const pendiente = arrastrePendienteRef.current;
      const activo = arrastreActivoRef.current;

      if (pendiente && !activo) {
        if (e.pointerId !== pendiente.pointerId) return;
        pendiente.lastX = e.clientX;
        pendiente.lastY = e.clientY;
        const dist = Math.hypot(e.clientX - pendiente.startX, e.clientY - pendiente.startY);

        if (pendiente.pointerType === 'mouse') {
          if (dist > 5) {
            activarModoArrastre(pendiente.reserva, e.clientX, e.clientY);
          }
        } else {
          // En táctil, si desliza antes de mantener presionado, se libera para desplazar la grilla
          if (dist > 8) {
            if (pendiente.timerId) window.clearTimeout(pendiente.timerId);
            arrastrePendienteRef.current = null;
          }
        }
        return;
      }

      if (!activo) return;
      if (arrastrePendienteRef.current && e.pointerId !== arrastrePendienteRef.current.pointerId) {
        return;
      }

      const actualizado: ArrastreActivo = {
        reserva: activo.reserva,
        x: e.clientX,
        y: e.clientY,
      };
      arrastreActivoRef.current = actualizado;
      setArrastreActivo(actualizado);

      // Desplazamiento horizontal suave al acercarse a los bordes de la grilla durante el arrastre
      const contenedor = scrollGridRef.current;
      if (contenedor) {
        const rect = contenedor.getBoundingClientRect();
        if (e.clientX > rect.right - 40) {
          contenedor.scrollLeft += 14;
        } else if (e.clientX < rect.left + 216 && e.clientX > rect.left) {
          contenedor.scrollLeft -= 14;
        }
      }

      evaluarCeldaBajoPuntero(e.clientX, e.clientY, activo.reserva);
    };

    const finalizarArrastre = () => {
      if (arrastrePendienteRef.current?.timerId) {
        window.clearTimeout(arrastrePendienteRef.current.timerId);
      }
      arrastrePendienteRef.current = null;

      const activo = arrastreActivoRef.current;
      const hover = celdaHoverRef.current;

      if (activo) {
        suprimirClicHastaRef.current = Date.now() + 280;
        if (
          hover &&
          (hover.habitacionId !== activo.reserva.habitacionId ||
            hover.fecha !== activo.reserva.fechaIngreso)
        ) {
          const noches = Math.max(
            1,
            diferenciaDias(activo.reserva.fechaIngreso, activo.reserva.fechaSalida)
          );
          const nuevaSalida = sumarDias(hover.fecha, noches);

          setRegistrarNovedadCheck(
            hover.advertencias.length > 0 || activo.reserva.habitacionId !== hover.habitacionId
          );
          setPropuestaMovimiento({
            reserva: activo.reserva,
            destinoHabitacionId: hover.habitacionId,
            nuevaFechaIngreso: hover.fecha,
            nuevaFechaSalida: nuevaSalida,
            valido: hover.valido,
            motivoBloqueo: hover.motivoBloqueo,
            advertencias: hover.advertencias,
          });
        }
      }

      arrastreActivoRef.current = null;
      celdaHoverRef.current = null;
      setArrastreActivo(null);
      setCeldaDestinoHover(null);
    };

    const prevenirScrollTactilSiArrastra = (e: TouchEvent) => {
      if (arrastreActivoRef.current) {
        e.preventDefault();
      }
    };

    window.addEventListener('pointermove', manejarPointerMove);
    window.addEventListener('pointerup', finalizarArrastre);
    window.addEventListener('pointercancel', finalizarArrastre);
    window.addEventListener('touchmove', prevenirScrollTactilSiArrastra, { passive: false });

    return () => {
      window.removeEventListener('pointermove', manejarPointerMove);
      window.removeEventListener('pointerup', finalizarArrastre);
      window.removeEventListener('pointercancel', finalizarArrastre);
      window.removeEventListener('touchmove', prevenirScrollTactilSiArrastra);
    };
  }, []);

  const iniciarPointerBarra = (e: React.PointerEvent, reserva: Reserva) => {
    if (reserva.estado === 'No presentado' || reserva.estado === 'Egresado') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (arrastrePendienteRef.current?.timerId) {
      window.clearTimeout(arrastrePendienteRef.current.timerId);
    }

    const esGrip = Boolean((e.target as HTMLElement).closest('[data-drag-grip]'));

    if (esGrip) {
      // Desde el agarre ⋮⋮ se inicia el arrastre inmediato sin interferir con el scroll táctil
      e.preventDefault();
      arrastrePendienteRef.current = {
        reserva,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
      };
      activarModoArrastre(reserva, e.clientX, e.clientY);
      return;
    }

    if (e.pointerType === 'mouse') {
      arrastrePendienteRef.current = {
        reserva,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
      };
    } else {
      // En táctil sobre el cuerpo de la barra: mantener presionado 220ms activa arrastre; si desliza rápido, desplaza grilla
      const timerId = window.setTimeout(() => {
        const actual = arrastrePendienteRef.current;
        if (actual && actual.pointerId === e.pointerId) {
          activarModoArrastre(actual.reserva, actual.lastX, actual.lastY);
        }
      }, 220);

      arrastrePendienteRef.current = {
        reserva,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        timerId,
      };
    }
  };

  const confirmarMovimiento = () => {
    if (!propuestaMovimiento || !propuestaMovimiento.valido) return;
    const res = moverReserva(
      propuestaMovimiento.reserva.id,
      propuestaMovimiento.destinoHabitacionId,
      propuestaMovimiento.nuevaFechaIngreso,
      propuestaMovimiento.nuevaFechaSalida,
      registrarNovedadCheck
    );
    setPropuestaMovimiento(null);
    mostrarToast(res.ok ? 'exito' : 'error', res.mensaje);
  };

  return (
    <div className="space-y-2.5">
      {/* Barra de herramientas compacta de consola */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setFechaInicioVentana((f) => sumarDias(f, -7))}
              className="min-h-[38px] sm:min-h-[32px] px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-l-md dark:text-slate-200 dark:hover:bg-slate-700"
              title="Retroceder 7 días"
            >
              -7 d
            </button>
            <button
              type="button"
              onClick={() => setFechaInicioVentana((f) => sumarDias(f, -1))}
              className="min-h-[38px] sm:min-h-[32px] border-l border-slate-200 px-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              title="Día anterior"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFechaInicioVentana(sumarDias(estado.config.fechaOperativa, -1))}
              className="min-h-[38px] sm:min-h-[32px] border-l border-slate-200 px-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              Hoy op.
            </button>
            <button
              type="button"
              onClick={() => setFechaInicioVentana((f) => sumarDias(f, 1))}
              className="min-h-[38px] sm:min-h-[32px] border-l border-slate-200 px-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
              title="Día siguiente"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setFechaInicioVentana((f) => sumarDias(f, 7))}
              className="min-h-[38px] sm:min-h-[32px] border-l border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-r-md dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Avanzar 7 días"
            >
              +7 d
            </button>
          </div>

          <HolidayCalendarPopover
            fechaSeleccionada={fechaInicioVentana}
            onSeleccionarFecha={(fechaISO) => setFechaInicioVentana(sumarDias(fechaISO, -1))}
          />

          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoHabitacion | 'Todos')}
            aria-label="Filtrar por categoría de habitación"
            className="h-9 sm:h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="Todos">Categorías ({estado.habitaciones.length})</option>
            {TIPOS_HABITACION_ORDEN.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>

          <select
            value={filtroEstadoHab}
            onChange={(e) => setFiltroEstadoHab(e.target.value as EstadoHabitacion | 'Todos')}
            aria-label="Filtrar por estado de habitación"
            className="h-9 sm:h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="Todos">Todos los estados</option>
            <option value="Libre y limpia">Libre y limpia</option>
            <option value="Libre y sucia">Libre y sucia</option>
            <option value="En limpieza">En limpieza</option>
            <option value="Ocupada">Ocupada</option>
            <option value="Fuera de servicio">Fuera de servicio</option>
          </select>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setModalNuevaReserva({
                fechaIngreso: estado.config.fechaOperativa,
                soloReserva: true,
              })
            }
            className="flex min-h-[40px] sm:min-h-[32px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva reserva</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setModalNuevaReserva({
                fechaIngreso: estado.config.fechaOperativa,
                soloReserva: false,
                modoSinReserva: true,
              })
            }
            className="flex min-h-[40px] sm:min-h-[32px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Sin reserva</span>
          </button>
        </div>
      </div>

      {/* Leyenda operativa compacta */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-xs bg-teal-700 dark:bg-teal-600" />
            Reservada
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-xs bg-slate-900 dark:bg-blue-600" />
            Alojado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-xs bg-amber-600 dark:bg-amber-500" />
            Egreso del día
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-xs bg-rose-700" />
            No presentado
          </span>
          <span className="flex items-center gap-1">
            <Flag className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            Feriado AR
          </span>
          <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
            · Ocup. hoy {ocupacionHoy.porcentaje}% ({reglasActivasCount}{' '}
            {reglasActivasCount === 1 ? 'regla tarifaria' : 'reglas tarifarias'})
          </span>
        </div>
        <span className="hidden lg:inline">
          Entrada/salida a mediodía · Arrastrá barras para mover habitación o fechas
        </span>
        <span className="lg:hidden text-[11px] text-slate-600 dark:text-slate-300">
          Arrastrá desde ⋮⋮ o mantené presionada una barra para cambiar de habitación
        </span>
      </div>

      {mensajeFeedback && (
        <div
          className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs font-medium ${
            mensajeFeedback.tipo === 'exito'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{mensajeFeedback.texto}</span>
          <button type="button" onClick={() => setMensajeFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {feriadoDestacado && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
          <div className="flex items-center gap-2">
            <Flag className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              <strong>{feriadoDestacado.nombre}</strong> ({feriadoDestacado.fecha.split('-').reverse().join('/')}) ·{' '}
              {feriadoDestacado.tipo} — {feriadoDestacado.detalle}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFeriadoDestacado(null)}
            className="text-amber-800 hover:underline dark:text-amber-300 shrink-0"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Grilla Tape Chart profesional con columna izquierda fija y soporte táctil real */}
      <div
        ref={scrollGridRef}
        className={`overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A] ${
          arrastreActivo ? 'touch-none select-none' : 'touch-auto'
        }`}
      >
        <div className="min-w-[1060px]">
          {/* Cabecera de fechas con feriados e indicador de ocupación/disponibilidad */}
          <div
            className="grid border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            style={{
              gridTemplateColumns: `196px repeat(${DIAS_VISIBLES}, minmax(62px, 1fr))`,
            }}
          >
            <div className="sticky left-0 z-20 flex items-center justify-between border-r border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <span>Hab. / Tipo</span>
              <span>Estado</span>
            </div>

            {fechasVentana.map((fecha) => {
              const feriado = feriadosPorFecha.get(fecha);
              const esHoyOperativo = fecha === estado.config.fechaOperativa;
              const finde = esFinDeSemana(fecha);
              const [diaTexto, numDia, mesTexto] = formatearFechaCorta(fecha).split(' ');
              const disp = disponibilidadPorFecha[fecha];

              return (
                <button
                  key={fecha}
                  type="button"
                  onMouseEnter={() => {
                    if (feriado) setFeriadoDestacado(feriado);
                  }}
                  onClick={() => {
                    if (feriado) setFeriadoDestacado(feriado);
                  }}
                  title={
                    feriado
                      ? `Feriado nacional: ${feriado.nombre} (${feriado.tipo}) · ${disp.libres} hab. libres (${disp.porcentaje}% ocup.)`
                      : `${formatearFechaLarga(fecha)} · ${disp.libres} libres (${disp.porcentaje}% ocupación)`
                  }
                  className={`relative border-r border-slate-200 px-1 py-1.5 text-center transition-colors last:border-r-0 dark:border-slate-800 ${
                    esHoyOperativo
                      ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                      : feriado
                      ? 'bg-amber-100/80 text-amber-950 hover:bg-amber-200/80 dark:bg-amber-950/60 dark:text-amber-100'
                      : finde
                      ? 'bg-slate-100/80 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[10px] font-medium opacity-80">
                    <span>{diaTexto}</span>
                    {feriado && (
                      <Flag
                        className={`h-2.5 w-2.5 ${
                          esHoyOperativo ? 'text-amber-300' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      />
                    )}
                  </div>
                  <div className="font-mono-tabular text-xs font-bold leading-tight">
                    {numDia} <span className="font-normal text-[10px] opacity-80">{mesTexto}</span>
                  </div>
                  <div
                    className={`mt-0.5 font-mono-tabular text-[9px] leading-none ${
                      esHoyOperativo ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {disp.libres} lib · {disp.porcentaje}%
                  </div>
                  <div className="mt-1 h-[2px] w-full bg-black/10 dark:bg-white/10 overflow-hidden rounded-full">
                    <div
                      className={`h-full ${
                        esHoyOperativo
                          ? 'bg-amber-400'
                          : disp.porcentaje >= 80
                          ? 'bg-amber-600'
                          : 'bg-teal-600 dark:bg-teal-400'
                      }`}
                      style={{ width: `${disp.porcentaje}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filas compactas de habitaciones */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {habitacionesFiltradas.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No hay habitaciones que coincidan con los filtros activos.
              </div>
            ) : (
              habitacionesFiltradas.map((hab, idx) => {
                const reservasDeHab = reservasPorHabitacion.get(hab.id) || [];
                const selectorAbierto = habitacionEstadoAbiertoId === hab.id;
                const filaHover = celdaDestinoHover?.habitacionId === hab.id;
                const abrirHaciaArriba =
                  habitacionesFiltradas.length > 2 && idx >= habitacionesFiltradas.length - 2;

                return (
                  <div
                    key={hab.id}
                    className="relative grid h-[50px] sm:h-[46px]"
                    style={{
                      gridTemplateColumns: `196px repeat(${DIAS_VISIBLES}, minmax(62px, 1fr))`,
                    }}
                  >
                    {/* Columna izquierda fija con estado clicable */}
                    <div
                      className={`sticky left-0 z-20 flex items-center justify-between gap-1.5 border-r border-slate-200 px-2.5 dark:border-slate-800 transition-colors ${
                        filaHover
                          ? celdaDestinoHover.valido
                            ? 'bg-emerald-50 dark:bg-emerald-950/60'
                            : 'bg-rose-50 dark:bg-rose-950/60'
                          : 'bg-white dark:bg-[#0F172A]'
                      }`}
                    >
                      <div
                        className="min-w-0 leading-tight"
                        title={`Hab. ${hab.numero} · ${hab.tipo} · Piso ${hab.piso} · ${hab.camas} (hasta ${hab.capacidadMaxima} pers.)`}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono-tabular text-xs font-bold text-slate-900 dark:text-slate-100">
                            {hab.numero}
                          </span>
                          <span className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            {abreviarTipo(hab.tipo)}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-slate-400 dark:text-slate-500">
                            {hab.capacidadMaxima}p
                          </span>
                        </div>
                      </div>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          disabled={hab.estado === 'Ocupada'}
                          onClick={() =>
                            setHabitacionEstadoAbiertoId(selectorAbierto ? null : hab.id)
                          }
                          title={
                            hab.estado === 'Ocupada'
                              ? 'Habitación ocupada (se libera al registrar egreso)'
                              : `Estado actual: ${hab.estado}. Clic para cambiar`
                          }
                          className={`rounded border px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap transition-colors ${claseEstadoHabitacion(
                            hab.estado
                          )} ${hab.estado === 'Ocupada' ? 'cursor-default' : 'cursor-pointer'}`}
                        >
                          {etiquetaCortaEstadoHab(hab.estado)}
                        </button>

                        {selectorAbierto && hab.estado !== 'Ocupada' && (
                          <div
                            className={`absolute left-0 z-40 w-44 max-h-48 scroll-tactil rounded-md border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
                              abrirHaciaArriba ? 'bottom-full mb-1' : 'top-full mt-1'
                            }`}
                          >
                            {(
                              [
                                'Libre y limpia',
                                'Libre y sucia',
                                'En limpieza',
                                'Fuera de servicio',
                              ] as EstadoHabitacion[]
                            ).map((est) => (
                              <button
                                key={est}
                                type="button"
                                onClick={() => {
                                  actualizarEstadoHabitacion(
                                    hab.id,
                                    est,
                                    est === 'Fuera de servicio'
                                      ? hab.notaMantenimiento || 'Bloqueo preventivo desde grilla'
                                      : ''
                                  );
                                  setHabitacionEstadoAbiertoId(null);
                                }}
                                className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 ${
                                  hab.estado === est
                                    ? 'font-bold text-slate-900 dark:text-white'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                <span>{est}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Celdas de días (destino de suelta táctil/ratón + clic rápido para reservar) */}
                    {fechasVentana.map((fecha) => {
                      const feriado = feriadosPorFecha.get(fecha);
                      const esHoyOperativo = fecha === estado.config.fechaOperativa;
                      const finde = esFinDeSemana(fecha);
                      const esHoverDrop =
                        celdaDestinoHover?.habitacionId === hab.id &&
                        celdaDestinoHover?.fecha === fecha;

                      return (
                        <div
                          key={fecha}
                          data-celda-hab={hab.id}
                          data-celda-fecha={fecha}
                          onClick={() => {
                            if (Date.now() < suprimirClicHastaRef.current) return;
                            setModalNuevaReserva({
                              habitacionId: hab.id,
                              fechaIngreso: fecha,
                              soloReserva: true,
                            });
                          }}
                          title={`Hab. ${hab.numero} · ${formatearFechaCorta(fecha)} — Tocá para reservar o soltá aquí`}
                          className={`relative border-r border-slate-100 last:border-r-0 cursor-pointer transition-colors dark:border-slate-800/70 ${
                            esHoverDrop
                              ? celdaDestinoHover.valido
                                ? 'bg-emerald-200/80 ring-2 ring-inset ring-emerald-600 dark:bg-emerald-900/60 dark:ring-emerald-400'
                                : 'bg-rose-200/80 ring-2 ring-inset ring-rose-600 dark:bg-rose-900/60 dark:ring-rose-400'
                              : esHoyOperativo
                              ? 'bg-blue-50/40 dark:bg-blue-950/15'
                              : feriado
                              ? 'bg-amber-50/60 dark:bg-amber-950/20'
                              : finde
                              ? 'bg-slate-50/80 dark:bg-slate-900/35'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                          }`}
                        />
                      );
                    })}

                    {/* Capa de barras continuas mediodía-a-mediodía */}
                    <div className="pointer-events-none absolute inset-y-0 left-[196px] right-0">
                      {reservasDeHab.map((res) => {
                        const huesped = mapaHuespedes.get(res.huespedId);
                        const empiezaAntes = res.fechaIngreso < fechaInicioVentana;
                        const terminaDespues = res.fechaSalida > finVentana;

                        const offsetInicio = empiezaAntes
                          ? 0
                          : Math.max(0, diferenciaDias(fechaInicioVentana, res.fechaIngreso)) + 0.48;
                        const offsetFin = terminaDespues
                          ? DIAS_VISIBLES
                          : Math.min(
                              DIAS_VISIBLES,
                              diferenciaDias(fechaInicioVentana, res.fechaSalida) + 0.42
                            );

                        const leftPct = (offsetInicio / DIAS_VISIBLES) * 100;
                        const widthPct = Math.max(
                          2.2,
                          ((offsetFin - offsetInicio) / DIAS_VISIBLES) * 100
                        );

                        const folio = saldosPorReserva[res.id] || { cargos: 0, pagos: 0 };
                        const saldo = folio.cargos - folio.pagos;
                        const estadoCobro =
                          saldo <= 0 && folio.cargos > 0
                            ? 'Cobrada'
                            : folio.pagos > 0
                            ? 'Parcial'
                            : 'Pendiente';

                        const estaSiendoArrastrada = arrastreActivo?.reserva.id === res.id;
                        const puedeMoverse =
                          res.estado !== 'No presentado' && res.estado !== 'Egresado';

                        return (
                          <div
                            key={res.id}
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                            }}
                            className="absolute inset-y-1 z-10 px-0.5"
                          >
                            <div
                              onDragStart={(e) => e.preventDefault()}
                              onPointerDown={(e) => iniciarPointerBarra(e, res)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (Date.now() < suprimirClicHastaRef.current) return;
                                setReservaSeleccionada(res);
                              }}
                              title={`${
                                huesped ? `${huesped.apellido}, ${huesped.nombre}` : res.codigo
                              } · ${res.cantidadHuespedes}p · ${res.origen} · ${
                                res.estado
                              } · Cobro: ${estadoCobro}`}
                              className={`flex h-full w-full items-center justify-between gap-0.5 rounded border pr-1.5 shadow-xs select-none transition-all hover:brightness-105 ${
                                arrastreActivo ? 'pointer-events-none' : 'pointer-events-auto'
                              } ${
                                puedeMoverse
                                  ? 'cursor-grab active:cursor-grabbing'
                                  : 'cursor-pointer'
                              } ${claseBarraEstadia(res.estado)} ${
                                empiezaAntes ? 'rounded-l-none border-l-0' : ''
                              } ${terminaDespues ? 'rounded-r-none border-r-0' : ''} ${
                                estaSiendoArrastrada ? 'opacity-40 ring-2 ring-white/80' : ''
                              }`}
                            >
                              <div className="flex items-center gap-0.5 min-w-0 h-full">
                                {puedeMoverse ? (
                                  <span
                                    data-drag-grip="true"
                                    aria-label="Arrastrar para cambiar habitación"
                                    title="Arrastrar para cambiar de habitación o fechas"
                                    className="touch-none flex h-full min-w-[20px] sm:min-w-[16px] items-center justify-center px-1 sm:px-0.5 opacity-90 hover:opacity-100 cursor-grab active:cursor-grabbing shrink-0"
                                  >
                                    <GripVertical className="h-3.5 w-3.5" />
                                  </span>
                                ) : (
                                  <span className="w-1.5 shrink-0" />
                                )}
                                <div className="min-w-0 leading-tight">
                                  <div className="truncate text-[11px] font-semibold">
                                    {huesped ? `${huesped.apellido}, ${huesped.nombre}` : res.codigo}
                                  </div>
                                  <div className="truncate text-[9px] opacity-90">
                                    {res.cantidadHuespedes}p · {abreviarOrigen(res.origen)} ·{' '}
                                    {estadoCobro}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Indicador flotante al arrastrar (sigue el dedo o puntero con estado válido/inválido en vivo) */}
      {arrastreActivo && (
        <div
          style={{
            left: `${arrastreActivo.x}px`,
            top: `${arrastreActivo.y}px`,
          }}
          className="pointer-events-none fixed z-[95] -translate-x-1/2 -translate-y-16 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white shadow-2xl min-w-[200px] max-w-[280px]"
        >
          {(() => {
            const h = mapaHuespedes.get(arrastreActivo.reserva.huespedId);
            const habDestino = celdaDestinoHover
              ? mapaHabitaciones.get(celdaDestinoHover.habitacionId)
              : null;
            return (
              <div className="space-y-1">
                <div className="font-semibold truncate">
                  {h ? `${h.apellido}, ${h.nombre}` : arrastreActivo.reserva.codigo}
                </div>
                {celdaDestinoHover && habDestino ? (
                  <div
                    className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      celdaDestinoHover.valido
                        ? 'bg-emerald-600/30 text-emerald-200'
                        : 'bg-rose-600/35 text-rose-200'
                    }`}
                  >
                    {celdaDestinoHover.valido ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                    )}
                    <span className="truncate">
                      Hab. {habDestino.numero} ({formatearFechaCorta(celdaDestinoHover.fecha)}) ·{' '}
                      {celdaDestinoHover.valido ? 'Destino válido' : 'No disponible'}
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-300">
                    Deslizá sobre la habitación y fecha destino...
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Confirmación / bloqueo tras Drag & Drop en panel lateral */}
      <SideDrawer
        abierto={!!propuestaMovimiento}
        onCerrar={() => setPropuestaMovimiento(null)}
        etiquetaSuperior={`Movimiento en grilla · ${propuestaMovimiento?.reserva.codigo || ''}`}
        titulo={
          propuestaMovimiento?.valido
            ? 'Confirmar cambio de habitación / fechas'
            : 'Movimiento no permitido'
        }
        ancho="md"
        accionesPie={
          propuestaMovimiento && (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPropuestaMovimiento(null)}
                className="min-h-[40px] sm:min-h-[34px] rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {propuestaMovimiento.valido ? 'Cancelar' : 'Entendido'}
              </button>
              {propuestaMovimiento.valido && (
                <button
                  type="button"
                  onClick={confirmarMovimiento}
                  className="min-h-[40px] sm:min-h-[34px] rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Confirmar movimiento
                </button>
              )}
            </div>
          )
        }
      >
        {propuestaMovimiento && (
          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  propuestaMovimiento.valido
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              />
              <p className="text-slate-700 dark:text-slate-300">
                Pasajero:{' '}
                <strong>
                  {(() => {
                    const h = mapaHuespedes.get(propuestaMovimiento.reserva.huespedId);
                    return h ? `${h.nombre} ${h.apellido}` : propuestaMovimiento.reserva.codigo;
                  })()}
                </strong>
              </p>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Origen: </span>
                <strong className="text-slate-900 dark:text-slate-100">
                  Hab.{' '}
                  {mapaHabitaciones.get(propuestaMovimiento.reserva.habitacionId)?.numero}{' '}
                  ({propuestaMovimiento.reserva.fechaIngreso} al{' '}
                  {propuestaMovimiento.reserva.fechaSalida})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Destino: </span>
                <strong className="text-slate-900 dark:text-slate-100">
                  Hab.{' '}
                  {mapaHabitaciones.get(propuestaMovimiento.destinoHabitacionId)?.numero}{' '}
                  ({propuestaMovimiento.nuevaFechaIngreso} al{' '}
                  {propuestaMovimiento.nuevaFechaSalida})
                </strong>
              </div>
            </div>

            {!propuestaMovimiento.valido && propuestaMovimiento.motivoBloqueo && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {propuestaMovimiento.motivoBloqueo}
              </div>
            )}

            {propuestaMovimiento.valido && propuestaMovimiento.advertencias.length > 0 && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-950 space-y-1 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">Avisos operativos:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {propuestaMovimiento.advertencias.map((adv, idx) => (
                    <li key={idx}>{adv}</li>
                  ))}
                </ul>
              </div>
            )}

            {propuestaMovimiento.valido && (
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={registrarNovedadCheck}
                  onChange={(e) => setRegistrarNovedadCheck(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Registrar este movimiento en el Libro de Novedades</span>
              </label>
            )}
          </div>
        )}
      </SideDrawer>

      {/* Drawer de detalle y gestión de reserva seleccionada (incluye Reubicar / fechas táctil) */}
      <ReservationDetailDrawer
        reserva={reservaSeleccionada}
        onCerrar={() => setReservaSeleccionada(null)}
        onIrACuentaReserva={onIrACuentaReserva}
        onAbrirIngreso={(r) =>
          setModalNuevaReserva({ reservaExistente: r, soloReserva: false })
        }
        onAbrirEgreso={(r) => setModalEgresoReserva(r)}
        onFeedback={mostrarToast}
      />

      {modalNuevaReserva && (
        <CheckInModal
          reservaInicial={modalNuevaReserva.reservaExistente}
          habitacionPreseleccionadaId={modalNuevaReserva.habitacionId}
          fechaIngresoPreseleccionada={modalNuevaReserva.fechaIngreso}
          soloReserva={modalNuevaReserva.soloReserva}
          modoSinReserva={modalNuevaReserva.modoSinReserva}
          onCerrar={() => setModalNuevaReserva(null)}
          onExito={(msg) => mostrarToast('exito', msg)}
        />
      )}

      {modalEgresoReserva && (
        <CheckOutModal
          reserva={modalEgresoReserva}
          onCerrar={() => setModalEgresoReserva(null)}
          onExito={(msg) => mostrarToast('exito', msg)}
        />
      )}
    </div>
  );
};
