import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  crearAlmacenInicialMultiPropiedad,
  crearCatalogoPuntoVentaInicial,
  crearDatosIniciales,
  crearPropiedadPersonalizada,
  crearReglasTarifaIniciales,
} from '../data/seedData';
import {
  AlmacenMultiPropiedad,
  CanalComunicacion,
  CategoriaEstrellas,
  CategoriaExtra,
  ComprobanteEmitido,
  EntradaNovedad,
  EstadoEstadia,
  EstadoHabitacion,
  EstadoPMS,
  EtapaComunicacion,
  Habitacion,
  HotelConfig,
  Huesped,
  ItemVentaPuntoVenta,
  MedioPago,
  MensajeHuesped,
  OrigenReserva,
  PresupuestoEvento,
  ProductoPuntoVenta,
  PropiedadAlmacen,
  RegistroQueja,
  ReglaTarifa,
  Reserva,
  SolicitudCanal,
  TemaAplicacion,
  TipoDesayuno,
  TipoFactura,
  TipoHabitacion,
  TipoPropiedad,
  TurnoRecepcion,
  VentaPuntoVenta,
} from '../types/pms';
import {
  esHorarioNocturnoDispositivo,
  formatearFechaHoraActual,
  obtenerTurnoActualSegunHora,
  rangosSeSuperponen,
  sumarDias,
} from '../utils/dates';
import {
  calcularAdicionalesSugeridosPorEstrellas,
  calcularOcupacionPorFecha,
  calcularTarifaDinamica,
  calcularTarifasDesayunoPorEstrellas,
  calcularTarifasSugeridasPorEstrellas,
  esTipoCompatibleConCapacidad,
  ResultadoTarifaDinamica,
} from '../utils/pricing';

const STORAGE_KEY_MULTI = 'simulador_pms_multipropiedad_es_v1';
const LEGACY_STORAGE_KEY = 'simulador_pms_hotelero_es_v1';

let secuenciaId = 0;
function generarId(prefijo: string): string {
  secuenciaId += 1;
  return `${prefijo}-${Date.now()}-${secuenciaId}`;
}

function limpiarEntero(valor: number, minimo = 0): number {
  if (!Number.isFinite(valor)) return minimo;
  return Math.max(minimo, Math.round(valor));
}

interface ResultadoOperacion {
  ok: boolean;
  mensaje: string;
  idGenerado?: string;
}

interface DatosNuevoIngreso {
  reservaExistenteId?: string;
  huesped: Omit<Huesped, 'id'> & { id?: string };
  habitacionId: string;
  fechaIngreso: string;
  fechaSalida: string;
  cantidadHuespedes: number;
  origen: OrigenReserva;
  tipoDesayuno?: TipoDesayuno;
  tarifaNoche: number;
  garantiaTarjeta: string;
  numeroLlave: string;
  recordatoriosEntregados: boolean;
  observaciones: string;
  soloReserva?: boolean;
}

interface DatosNuevaQueja {
  reservaId: string;
  motivo: RegistroQueja['motivo'];
  descripcion: string;
  disculpasRegistradas: boolean;
  accionHabitacion: RegistroQueja['accionHabitacion'];
  nuevaHabitacionId?: string;
  atencionPerjuicio: string;
  operador: string;
}

interface PmsContextValue {
  estado: EstadoPMS;
  propiedades: PropiedadAlmacen[];
  propiedadActivaId: string;
  cambiarPropiedadActiva: (propiedadId: string) => void;
  crearNuevaPropiedad: (params: {
    nombre: string;
    tipoPropiedad: TipoPropiedad;
    estrellas: CategoriaEstrellas;
  }) => ResultadoOperacion;
  temaEfectivoOscuro: boolean;
  resetearDatosPrueba: (todasLasPropiedades?: boolean) => void;
  actualizarIdentidadHotel: (nombre: string, estrellas: CategoriaEstrellas, recalcularTarifas?: boolean) => void;
  actualizarFichaEstablecimiento: (parcial: Partial<HotelConfig>) => void;
  actualizarTarifaTipo: (tipo: TipoHabitacion, tarifa: number) => void;
  actualizarAdicionalSugerido: (categoria: Exclude<CategoriaExtra, 'Alojamiento'>, monto: number) => void;
  actualizarTarifaDesayuno: (tipo: Exclude<TipoDesayuno, 'Sin desayuno'>, monto: number) => void;
  guardarReglaTarifa: (regla: Omit<ReglaTarifa, 'id'> & { id?: string }) => ResultadoOperacion;
  alternarReglaTarifa: (reglaId: string) => void;
  eliminarReglaTarifa: (reglaId: string) => void;
  cotizarTarifaParaRango: (
    tarifaBase: number,
    fechaIngreso: string,
    fechaSalida: string
  ) => ResultadoTarifaDinamica;
  cambiarTema: (tema: TemaAplicacion) => void;
  validarMovimientoReserva: (
    reservaId: string,
    nuevaHabitacionId: string,
    nuevaFechaIngreso: string,
    nuevaFechaSalida: string
  ) => {
    valido: boolean;
    requiereConfirmacion: boolean;
    motivoBloqueo?: string;
    advertencias: string[];
  };
  moverReserva: (
    reservaId: string,
    nuevaHabitacionId: string,
    nuevaFechaIngreso: string,
    nuevaFechaSalida: string,
    registrarEnNovedades?: boolean
  ) => ResultadoOperacion;
  registrarIngresoOReserva: (datos: DatosNuevoIngreso) => ResultadoOperacion;
  registrarEgreso: (reservaId: string, forzarSinSaldo?: boolean) => ResultadoOperacion;
  marcarNoPresentado: (reservaId: string) => ResultadoOperacion;
  cancelarReserva: (reservaId: string, motivo: string) => ResultadoOperacion;
  actualizarEstadoHabitacion: (
    habitacionId: string,
    nuevoEstado: EstadoHabitacion,
    notaMantenimiento?: string
  ) => void;
  guardarHuesped: (huesped: Omit<Huesped, 'id'> & { id?: string }) => string;
  agregarCargo: (
    reservaId: string,
    categoria: CategoriaExtra,
    descripcion: string,
    cantidad: number,
    montoUnitario: number
  ) => void;
  registrarPagoYComprobante: (params: {
    reservaId: string;
    monto: number;
    medioPago: MedioPago;
    referencia: string;
    emitirFactura?: TipoFactura;
    detalleFactura?: string;
  }) => ComprobanteEmitido | null;
  emitirComprobanteDirecto: (params: {
    reservaId: string;
    tipo: TipoFactura;
    medioPago: MedioPago;
    monto: number;
    detalle: string;
  }) => ComprobanteEmitido | null;
  abrirTurnoCaja: (turno: TurnoRecepcion, recepcionista: string, saldoInicial: number) => void;
  registrarMovimientoCaja: (
    tipo: 'Ingreso' | 'Egreso',
    concepto: string,
    medioPago: MedioPago,
    monto: number
  ) => ResultadoOperacion;
  cerrarTurnoCajaActual: (observacionCierre: string) => ResultadoOperacion;
  procesarSolicitudCanal: (solicitudId: string, habitacionIdPreferida?: string) => ResultadoOperacion;
  rechazarSolicitudCanal: (solicitudId: string) => void;
  simularNuevaReservaCanal: () => void;
  ejecutarAuditoriaNocturna: (marcarPendientesComoNoPresentado: boolean, observaciones: string) => ResultadoOperacion;
  agregarNovedad: (params: {
    categoria: EntradaNovedad['categoria'];
    mensaje: string;
    autor: string;
    habitacionNumero?: string;
    turno?: TurnoRecepcion;
    horaDespertador?: string;
    seguimientoPendiente?: string;
  }) => void;
  alternarNovedadResuelta: (novedadId: string) => void;
  registrarProtocoloQueja: (datos: DatosNuevaQueja) => ResultadoOperacion;
  alternarSeguimientoQueja: (quejaId: string) => void;
  agregarPresupuestoEvento: (
    presupuesto: Omit<PresupuestoEvento, 'id' | 'codigo' | 'fechaCreacion'>
  ) => PresupuestoEvento;
  actualizarEstadoPresupuestoEvento: (
    presupuestoId: string,
    estadoNuevo: PresupuestoEvento['estado']
  ) => void;
  alternarPasoPractica: (pasoId: string) => void;
  obtenerHabitacionesDisponiblesParaRango: (
    fechaIngreso: string,
    fechaSalida: string,
    ignorarReservaId?: string
  ) => Habitacion[];
  registrarMensajeHuesped: (params: {
    reservaId: string;
    huespedId: string;
    etapa: EtapaComunicacion;
    canal: CanalComunicacion;
    asunto: string;
    contenido: string;
    operador: string;
    estadoEnvio: 'Enviado' | 'Borrador guardado';
  }) => ResultadoOperacion;
  registrarVentaPuntoVenta: (params: {
    destino: 'Cargo a habitación' | 'Venta directa en mostrador';
    reservaId?: string;
    medioPago?: MedioPago;
    items: { productoId: string; cantidad: number }[];
    operador: string;
    observacion?: string;
  }) => ResultadoOperacion;
  guardarProductoPuntoVenta: (
    producto: Omit<ProductoPuntoVenta, 'id'> & { id?: string }
  ) => ResultadoOperacion;
  reponerInsumoPuntoVenta: (productoId: string, cantidadSumar: number) => void;
}

const PmsContext = createContext<PmsContextValue | null>(null);

function normalizarEstadoPms(parsed: Partial<EstadoPMS>, base: EstadoPMS): EstadoPMS {
  return {
    ...base,
    ...parsed,
    config: {
      ...base.config,
      ...parsed.config,
      tipoPropiedad: parsed.config?.tipoPropiedad || base.config.tipoPropiedad,
      serviciosIncluidos: {
        ...base.config.serviciosIncluidos,
        ...(parsed.config?.serviciosIncluidos || {}),
      },
      tarifasDesayuno: {
        ...base.config.tarifasDesayuno,
        ...(parsed.config?.tarifasDesayuno || {}),
      },
      tarifasPorTipo: {
        ...base.config.tarifasPorTipo,
        ...(parsed.config?.tarifasPorTipo || {}),
      },
      adicionalesSugeridos: {
        ...base.config.adicionalesSugeridos,
        ...(parsed.config?.adicionalesSugeridos || {}),
      },
      reglasTarifa: Array.isArray(parsed.config?.reglasTarifa)
        ? parsed.config.reglasTarifa
        : base.config.reglasTarifa || crearReglasTarifaIniciales(base.config.fechaOperativa),
    },
    habitaciones: Array.isArray(parsed.habitaciones) ? parsed.habitaciones : base.habitaciones,
    huespedes: Array.isArray(parsed.huespedes) ? parsed.huespedes : base.huespedes,
    reservas: Array.isArray(parsed.reservas)
      ? parsed.reservas.map((r) => ({
          ...r,
          tipoDesayuno: r.tipoDesayuno || 'Desayuno continental',
          historial: Array.isArray(r.historial) ? r.historial : [],
        }))
      : base.reservas,
    cargos: Array.isArray(parsed.cargos) ? parsed.cargos : base.cargos,
    pagos: Array.isArray(parsed.pagos) ? parsed.pagos : base.pagos,
    comprobantes: Array.isArray(parsed.comprobantes) ? parsed.comprobantes : base.comprobantes,
    turnosCaja: Array.isArray(parsed.turnosCaja) ? parsed.turnosCaja : base.turnosCaja,
    solicitudesCanal: Array.isArray(parsed.solicitudesCanal)
      ? parsed.solicitudesCanal
      : base.solicitudesCanal,
    novedades: Array.isArray(parsed.novedades) ? parsed.novedades : base.novedades,
    quejas: Array.isArray(parsed.quejas) ? parsed.quejas : base.quejas,
    presupuestosEventos: Array.isArray(parsed.presupuestosEventos)
      ? parsed.presupuestosEventos
      : base.presupuestosEventos,
    auditorias: Array.isArray(parsed.auditorias) ? parsed.auditorias : base.auditorias,
    mensajesHuesped: Array.isArray(parsed.mensajesHuesped)
      ? parsed.mensajesHuesped
      : base.mensajesHuesped,
    productosPuntoVenta: Array.isArray(parsed.productosPuntoVenta)
      ? parsed.productosPuntoVenta
      : base.productosPuntoVenta || crearCatalogoPuntoVentaInicial(base.config.estrellas),
    ventasPuntoVenta: Array.isArray(parsed.ventasPuntoVenta)
      ? parsed.ventasPuntoVenta
      : base.ventasPuntoVenta,
    pasosPracticaCompletados:
      parsed.pasosPracticaCompletados && typeof parsed.pasosPracticaCompletados === 'object'
        ? parsed.pasosPracticaCompletados
        : base.pasosPracticaCompletados,
  };
}

function cargarAlmacenInicial(): AlmacenMultiPropiedad {
  const inicial = crearAlmacenInicialMultiPropiedad();
  try {
    const rawMulti = localStorage.getItem(STORAGE_KEY_MULTI);
    if (rawMulti) {
      const parsed = JSON.parse(rawMulti) as Partial<AlmacenMultiPropiedad>;
      if (parsed && Array.isArray(parsed.propiedades) && parsed.propiedades.length > 0) {
        const propiedadesLimpias: PropiedadAlmacen[] = parsed.propiedades
          .filter((p) => p && p.id && p.estado && p.estado.config)
          .map((p) => {
            const baseProp = crearDatosIniciales(p.id);
            return {
              id: p.id,
              estado: normalizarEstadoPms(p.estado, baseProp),
            };
          });
        if (propiedadesLimpias.length > 0) {
          const activaValida = propiedadesLimpias.some((p) => p.id === parsed.propiedadActivaId)
            ? parsed.propiedadActivaId!
            : propiedadesLimpias[0].id;
          return {
            propiedadActivaId: activaValida,
            propiedades: propiedadesLimpias,
          };
        }
      }
    }

    // Migración transparente desde almacenamiento único previo
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as Partial<EstadoPMS>;
      if (parsedLegacy && parsedLegacy.config && Array.isArray(parsedLegacy.habitaciones)) {
        return {
          propiedadActivaId: 'prop-principal',
          propiedades: [
            {
              id: 'prop-principal',
              estado: normalizarEstadoPms(parsedLegacy, inicial.propiedades[0].estado),
            },
            inicial.propiedades[1],
          ],
        };
      }
    }
  } catch {
    // Restaurar datos iniciales ante error de lectura
  }
  return inicial;
}

function escribirEnLocalStorage(datos: AlmacenMultiPropiedad) {
  try {
    localStorage.setItem(STORAGE_KEY_MULTI, JSON.stringify(datos));
  } catch {
    // Ignorar si el almacenamiento local está lleno
  }
}

export const PmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [almacen, setAlmacen] = useState<AlmacenMultiPropiedad>(() => cargarAlmacenInicial());
  const almacenRef = useRef<AlmacenMultiPropiedad>(almacen);
  almacenRef.current = almacen;

  const estado = useMemo(
    () =>
      almacen.propiedades.find((p) => p.id === almacen.propiedadActivaId)?.estado ||
      almacen.propiedades[0].estado,
    [almacen]
  );

  const estadoRef = useRef<EstadoPMS>(estado);
  estadoRef.current = estado;

  const setEstado = useCallback((actualizador: React.SetStateAction<EstadoPMS>) => {
    setAlmacen((prevAlmacen) => {
      const idx = prevAlmacen.propiedades.findIndex((p) => p.id === prevAlmacen.propiedadActivaId);
      const indiceFinal = idx >= 0 ? idx : 0;
      const estadoPrevio = prevAlmacen.propiedades[indiceFinal].estado;
      const nuevoEstado =
        typeof actualizador === 'function'
          ? (actualizador as (prev: EstadoPMS) => EstadoPMS)(estadoPrevio)
          : actualizador;

      const propiedadesAct = prevAlmacen.propiedades.map((p, i) =>
        i === indiceFinal ? { ...p, estado: nuevoEstado } : p
      );
      return {
        ...prevAlmacen,
        propiedades: propiedadesAct,
      };
    });
  }, []);

  const esPrimerRenderRef = useRef(true);
  const pendienteGuardarRef = useRef(false);
  const timerGuardadoRef = useRef<number | null>(null);

  const [horaDispositivoNocturna, setHoraDispositivoNocturna] = useState<boolean>(() =>
    esHorarioNocturnoDispositivo()
  );

  // Persistencia local ágil con debounce y volcado garantizado al salir/recargar
  useEffect(() => {
    if (esPrimerRenderRef.current) {
      esPrimerRenderRef.current = false;
      return;
    }
    pendienteGuardarRef.current = true;
    if (timerGuardadoRef.current) {
      window.clearTimeout(timerGuardadoRef.current);
    }
    timerGuardadoRef.current = window.setTimeout(() => {
      escribirEnLocalStorage(almacenRef.current);
      pendienteGuardarRef.current = false;
      timerGuardadoRef.current = null;
    }, 220);

    return () => {
      if (timerGuardadoRef.current) {
        window.clearTimeout(timerGuardadoRef.current);
      }
    };
  }, [almacen]);

  useEffect(() => {
    const volcarSiPendiente = () => {
      if (pendienteGuardarRef.current) {
        escribirEnLocalStorage(almacenRef.current);
        pendienteGuardarRef.current = false;
      }
    };
    window.addEventListener('pagehide', volcarSiPendiente);
    window.addEventListener('beforeunload', volcarSiPendiente);
    return () => {
      volcarSiPendiente();
      window.removeEventListener('pagehide', volcarSiPendiente);
      window.removeEventListener('beforeunload', volcarSiPendiente);
    };
  }, []);

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      setHoraDispositivoNocturna(esHorarioNocturnoDispositivo());
    }, 30000);
    return () => window.clearInterval(intervalo);
  }, []);

  const temaEfectivoOscuro =
    estado.config.tema === 'nocturno' ||
    (estado.config.tema === 'automatico' && horaDispositivoNocturna);

  useEffect(() => {
    const root = document.documentElement;
    if (temaEfectivoOscuro) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [temaEfectivoOscuro]);

  const cambiarPropiedadActiva = useCallback((propiedadId: string) => {
    setAlmacen((prev) => {
      if (prev.propiedadActivaId === propiedadId) return prev;
      if (!prev.propiedades.some((p) => p.id === propiedadId)) return prev;
      return {
        ...prev,
        propiedadActivaId: propiedadId,
      };
    });
  }, []);

  const crearNuevaPropiedad = useCallback(
    (params: {
      nombre: string;
      tipoPropiedad: TipoPropiedad;
      estrellas: CategoriaEstrellas;
    }): ResultadoOperacion => {
      const nombreLimpio = params.nombre.trim();
      if (!nombreLimpio) {
        return { ok: false, mensaje: 'Ingresá un nombre para la propiedad o unidad especial.' };
      }
      const idNuevo = generarId('prop');
      const estadoNuevo = crearPropiedadPersonalizada({
        nombre: nombreLimpio,
        tipoPropiedad: params.tipoPropiedad,
        estrellas: params.estrellas,
      });
      setAlmacen((prev) => ({
        propiedadActivaId: idNuevo,
        propiedades: [...prev.propiedades, { id: idNuevo, estado: estadoNuevo }],
      }));
      return {
        ok: true,
        idGenerado: idNuevo,
        mensaje: `Propiedad "${nombreLimpio}" creada y seleccionada con inventario independiente.`,
      };
    },
    []
  );

  const resetearDatosPrueba = useCallback((todasLasPropiedades = false) => {
    if (timerGuardadoRef.current) {
      window.clearTimeout(timerGuardadoRef.current);
      timerGuardadoRef.current = null;
    }
    pendienteGuardarRef.current = false;

    if (todasLasPropiedades) {
      const nuevoAlmacen = crearAlmacenInicialMultiPropiedad();
      almacenRef.current = nuevoAlmacen;
      estadoRef.current = nuevoAlmacen.propiedades[0].estado;
      setAlmacen(nuevoAlmacen);
      escribirEnLocalStorage(nuevoAlmacen);
      return;
    }

    const activaId = almacenRef.current.propiedadActivaId;
    const activaActual = almacenRef.current.propiedades.find((p) => p.id === activaId);
    const nuevoEstadoProp =
      activaId === 'prop-principal' || activaId === 'prop-anexo'
        ? crearDatosIniciales(activaId)
        : crearPropiedadPersonalizada({
            nombre: activaActual?.estado.config.nombre || 'Unidad especial',
            tipoPropiedad: activaActual?.estado.config.tipoPropiedad || 'Unidades especiales',
            estrellas: activaActual?.estado.config.estrellas || 3,
          });

    const nuevoAlmacen: AlmacenMultiPropiedad = {
      ...almacenRef.current,
      propiedades: almacenRef.current.propiedades.map((p) =>
        p.id === activaId ? { ...p, estado: nuevoEstadoProp } : p
      ),
    };
    almacenRef.current = nuevoAlmacen;
    estadoRef.current = nuevoEstadoProp;
    setAlmacen(nuevoAlmacen);
    escribirEnLocalStorage(nuevoAlmacen);
  }, []);

  const actualizarIdentidadHotel = useCallback(
    (nombre: string, estrellas: CategoriaEstrellas, recalcularTarifas = true) => {
      setEstado((prev) => {
        const tarifasNuevas = recalcularTarifas
          ? calcularTarifasSugeridasPorEstrellas(estrellas)
          : prev.config.tarifasPorTipo;
        const adicionalesNuevos = recalcularTarifas
          ? calcularAdicionalesSugeridosPorEstrellas(estrellas)
          : prev.config.adicionalesSugeridos;
        const desayunosNuevos = recalcularTarifas
          ? calcularTarifasDesayunoPorEstrellas(estrellas)
          : prev.config.tarifasDesayuno;

        return {
          ...prev,
          config: {
            ...prev.config,
            nombre: nombre.trim() || prev.config.nombre,
            estrellas,
            tarifasPorTipo: tarifasNuevas,
            adicionalesSugeridos: adicionalesNuevos,
            tarifasDesayuno: desayunosNuevos,
          },
          habitaciones: recalcularTarifas
            ? prev.habitaciones.map((hab) => ({
                ...hab,
                tarifaBase: tarifasNuevas[hab.tipo],
              }))
            : prev.habitaciones,
        };
      });
    },
    []
  );

  const actualizarFichaEstablecimiento = useCallback((parcial: Partial<HotelConfig>) => {
    setEstado((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        ...parcial,
        serviciosIncluidos: parcial.serviciosIncluidos
          ? { ...prev.config.serviciosIncluidos, ...parcial.serviciosIncluidos }
          : prev.config.serviciosIncluidos,
      },
    }));
  }, []);

  const actualizarTarifaTipo = useCallback((tipo: TipoHabitacion, tarifa: number) => {
    const montoLimpio = limpiarEntero(tarifa, 1000);
    setEstado((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        tarifasPorTipo: {
          ...prev.config.tarifasPorTipo,
          [tipo]: montoLimpio,
        },
      },
      habitaciones: prev.habitaciones.map((h) =>
        h.tipo === tipo ? { ...h, tarifaBase: montoLimpio } : h
      ),
    }));
  }, []);

  const actualizarAdicionalSugerido = useCallback(
    (categoria: Exclude<CategoriaExtra, 'Alojamiento'>, monto: number) => {
      const montoLimpio = limpiarEntero(monto, 0);
      setEstado((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          adicionalesSugeridos: {
            ...prev.config.adicionalesSugeridos,
            [categoria]: montoLimpio,
          },
        },
      }));
    },
    []
  );

  const actualizarTarifaDesayuno = useCallback(
    (tipo: Exclude<TipoDesayuno, 'Sin desayuno'>, monto: number) => {
      const montoLimpio = limpiarEntero(monto, 0);
      setEstado((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          tarifasDesayuno: {
            ...prev.config.tarifasDesayuno,
            [tipo]: montoLimpio,
          },
        },
      }));
    },
    []
  );

  const guardarReglaTarifa = useCallback(
    (datos: Omit<ReglaTarifa, 'id'> & { id?: string }): ResultadoOperacion => {
      const nombreLimpio = datos.nombre.trim();
      if (!nombreLimpio) {
        return { ok: false, mensaje: 'Ingresá un nombre descriptivo para la regla de tarifa.' };
      }
      const porcentajeLimpio = Math.min(200, limpiarEntero(datos.porcentaje, 1));
      const umbralLimpio =
        datos.umbralOcupacion !== undefined
          ? Math.min(100, limpiarEntero(datos.umbralOcupacion, 0))
          : undefined;
      const idFinal = datos.id || generarId('reg');
      const reglaFinal: ReglaTarifa = {
        ...datos,
        id: idFinal,
        nombre: nombreLimpio,
        porcentaje: porcentajeLimpio,
        umbralOcupacion: umbralLimpio,
      };
      setEstado((prev) => {
        const existe = prev.config.reglasTarifa.some((r) => r.id === idFinal);
        return {
          ...prev,
          config: {
            ...prev.config,
            reglasTarifa: existe
              ? prev.config.reglasTarifa.map((r) => (r.id === idFinal ? reglaFinal : r))
              : [...prev.config.reglasTarifa, reglaFinal],
          },
        };
      });
      return {
        ok: true,
        idGenerado: idFinal,
        mensaje: `Regla "${nombreLimpio}" guardada correctamente.`,
      };
    },
    []
  );

  const alternarReglaTarifa = useCallback((reglaId: string) => {
    setEstado((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        reglasTarifa: prev.config.reglasTarifa.map((r) =>
          r.id === reglaId ? { ...r, activa: !r.activa } : r
        ),
      },
    }));
  }, []);

  const eliminarReglaTarifa = useCallback((reglaId: string) => {
    setEstado((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        reglasTarifa: prev.config.reglasTarifa.filter((r) => r.id !== reglaId),
      },
    }));
  }, []);

  const cotizarTarifaParaRango = useCallback(
    (tarifaBase: number, fechaIngreso: string, fechaSalida: string): ResultadoTarifaDinamica => {
      const actual = estadoRef.current;
      const ocup = calcularOcupacionPorFecha(actual.habitaciones, actual.reservas, fechaIngreso);
      return calcularTarifaDinamica({
        tarifaBase,
        fechaIngreso,
        fechaSalida,
        porcentajeOcupacionGrilla: ocup.porcentaje,
        reglas: actual.config.reglasTarifa,
      });
    },
    []
  );

  const cambiarTema = useCallback((tema: TemaAplicacion) => {
    setEstado((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        tema,
      },
    }));
  }, []);

  const obtenerHabitacionesDisponiblesParaRango = useCallback(
    (fechaIngreso: string, fechaSalida: string, ignorarReservaId?: string): Habitacion[] => {
      const actual = estadoRef.current;
      return actual.habitaciones.filter((hab) => {
        if (hab.estado === 'Fuera de servicio') return false;
        const haySuperposicion = actual.reservas.some(
          (res) =>
            res.id !== ignorarReservaId &&
            res.habitacionId === hab.id &&
            res.estado !== 'Cancelada' &&
            res.estado !== 'No presentado' &&
            res.estado !== 'Egresado' &&
            rangosSeSuperponen(fechaIngreso, fechaSalida, res.fechaIngreso, res.fechaSalida)
        );
        return !haySuperposicion;
      });
    },
    []
  );

  const validarMovimientoReserva = useCallback(
    (
      reservaId: string,
      nuevaHabitacionId: string,
      nuevaFechaIngreso: string,
      nuevaFechaSalida: string
    ) => {
      const actual = estadoRef.current;
      const reserva = actual.reservas.find((r) => r.id === reservaId);
      const destino = actual.habitaciones.find((h) => h.id === nuevaHabitacionId);
      if (!reserva || !destino) {
        return {
          valido: false,
          requiereConfirmacion: false,
          motivoBloqueo: 'No se encontró la reserva o la habitación de destino.',
          advertencias: [],
        };
      }

      if (nuevaFechaSalida <= nuevaFechaIngreso) {
        return {
          valido: false,
          requiereConfirmacion: false,
          motivoBloqueo: 'La fecha de egreso debe ser posterior a la de ingreso.',
          advertencias: [],
        };
      }

      const superposicion = actual.reservas.find(
        (r) =>
          r.id !== reservaId &&
          r.habitacionId === nuevaHabitacionId &&
          r.estado !== 'Cancelada' &&
          r.estado !== 'No presentado' &&
          r.estado !== 'Egresado' &&
          rangosSeSuperponen(nuevaFechaIngreso, nuevaFechaSalida, r.fechaIngreso, r.fechaSalida)
      );

      if (superposicion) {
        return {
          valido: false,
          requiereConfirmacion: false,
          motivoBloqueo: `Existe una superposición con la reserva ${superposicion.codigo} en la habitación ${destino.numero}.`,
          advertencias: [],
        };
      }

      if (!esTipoCompatibleConCapacidad(destino.tipo, reserva.cantidadHuespedes)) {
        return {
          valido: false,
          requiereConfirmacion: false,
          motivoBloqueo: `La habitación ${destino.numero} (${destino.tipo}) admite hasta ${destino.capacidadMaxima} huésped(es) y la estadía tiene ${reserva.cantidadHuespedes}.`,
          advertencias: [],
        };
      }

      const advertencias: string[] = [];

      if (destino.tipo !== reserva.tipoSolicitado) {
        advertencias.push(
          `Cambio de categoría: de "${reserva.tipoSolicitado}" a "${destino.tipo}" (tarifa base ${destino.tarifaBase.toLocaleString('es-AR')}).`
        );
      }

      if (destino.estado === 'Fuera de servicio') {
        advertencias.push(
          `La habitación ${destino.numero} figura "Fuera de servicio"${destino.notaMantenimiento ? ` (${destino.notaMantenimiento})` : ''}.`
        );
      } else if (destino.estado === 'Libre y sucia') {
        advertencias.push(
          `La habitación ${destino.numero} figura "Libre y sucia". Se recomienda coordinar con limpieza antes del ingreso.`
        );
      } else if (destino.estado === 'En limpieza') {
        advertencias.push(
          `La habitación ${destino.numero} se encuentra "En limpieza" en este momento.`
        );
      }

      if (
        (reserva.estado === 'Alojado' || reserva.estado === 'Egreso del día') &&
        nuevaFechaIngreso !== reserva.fechaIngreso
      ) {
        advertencias.push(
          'El huésped ya está alojado: modificará la fecha de inicio registrada en su estadía.'
        );
      }

      return {
        valido: true,
        requiereConfirmacion: advertencias.length > 0,
        advertencias,
      };
    },
    []
  );

  const moverReserva = useCallback(
    (
      reservaId: string,
      nuevaHabitacionId: string,
      nuevaFechaIngreso: string,
      nuevaFechaSalida: string,
      registrarEnNovedades = false
    ): ResultadoOperacion => {
      const validacion = validarMovimientoReserva(
        reservaId,
        nuevaHabitacionId,
        nuevaFechaIngreso,
        nuevaFechaSalida
      );

      if (!validacion.valido) {
        return { ok: false, mensaje: validacion.motivoBloqueo || 'Movimiento no permitido.' };
      }

      const actual = estadoRef.current;
      const reservaOriginal = actual.reservas.find((r) => r.id === reservaId);
      const habOrigen = actual.habitaciones.find((h) => h.id === reservaOriginal?.habitacionId);
      const habDestino = actual.habitaciones.find((h) => h.id === nuevaHabitacionId);
      const huesped = actual.huespedes.find((g) => g.id === reservaOriginal?.huespedId);

      if (!reservaOriginal || !habDestino) {
        return { ok: false, mensaje: 'No se pudo completar el movimiento.' };
      }

      const ahoraStr = formatearFechaHoraActual();
      const descripcionHistorial = `Reubicación en grilla: Hab. ${habOrigen?.numero ?? '-'} -> Hab. ${habDestino.numero} (${nuevaFechaIngreso} al ${nuevaFechaSalida}).`;
      const histId = generarId('hist');
      const novId = generarId('nov');

      setEstado((prev) => {
        const estaAlojado =
          reservaOriginal.estado === 'Alojado' || reservaOriginal.estado === 'Egreso del día';
        const cambioHabitacion = reservaOriginal.habitacionId !== nuevaHabitacionId;

        const nuevoEstadoEstadia: EstadoEstadia =
          estaAlojado && nuevaFechaSalida === prev.config.fechaOperativa
            ? 'Egreso del día'
            : estaAlojado
            ? 'Alojado'
            : reservaOriginal.estado;

        const habitacionesActualizadas = prev.habitaciones.map((h) => {
          if (estaAlojado && cambioHabitacion) {
            if (h.id === reservaOriginal.habitacionId) {
              return {
                ...h,
                estado: 'Libre y sucia' as EstadoHabitacion,
                ultimaActualizacionLimpieza: ahoraStr,
              };
            }
            if (h.id === nuevaHabitacionId) {
              return {
                ...h,
                estado: 'Ocupada' as EstadoHabitacion,
              };
            }
          }
          return h;
        });

        const reservasActualizadas = prev.reservas.map((r) => {
          if (r.id !== reservaId) return r;
          return {
            ...r,
            habitacionId: nuevaHabitacionId,
            fechaIngreso: nuevaFechaIngreso,
            fechaSalida: nuevaFechaSalida,
            estado: nuevoEstadoEstadia,
            tarifaNoche:
              habDestino.tipo !== r.tipoSolicitado ? habDestino.tarifaBase : r.tarifaNoche,
            historial: [
              {
                id: histId,
                fechaHora: ahoraStr,
                descripcion: descripcionHistorial,
                operador: 'Recepción',
              },
              ...r.historial,
            ],
          };
        });

        const novedadesActualizadas = registrarEnNovedades
          ? [
              {
                id: novId,
                fechaHora: ahoraStr,
                fechaOperativa: prev.config.fechaOperativa,
                turno: obtenerTurnoActualSegunHora(),
                autor: 'Recepción',
                categoria: 'Movimiento de habitación' as const,
                habitacionNumero: habDestino.numero,
                mensaje: `${huesped ? `${huesped.nombre} ${huesped.apellido}` : reservaOriginal.codigo}: ${descripcionHistorial}${
                  estaAlojado && cambioHabitacion && habOrigen
                    ? ` La habitación ${habOrigen.numero} pasó a Libre y sucia.`
                    : ''
                }`,
                resuelta: false,
              },
              ...prev.novedades,
            ]
          : prev.novedades;

        return {
          ...prev,
          habitaciones: habitacionesActualizadas,
          reservas: reservasActualizadas,
          novedades: novedadesActualizadas,
        };
      });

      return {
        ok: true,
        mensaje: `Reserva ${reservaOriginal.codigo} movida a habitación ${habDestino.numero}.`,
      };
    },
    [validarMovimientoReserva]
  );

  const guardarHuesped = useCallback((datos: Omit<Huesped, 'id'> & { id?: string }): string => {
    const idFinal = datos.id || generarId('hue');
    setEstado((prev) => {
      const existe = prev.huespedes.some((h) => h.id === idFinal);
      const huespedNormalizado: Huesped = { ...datos, id: idFinal };
      return {
        ...prev,
        huespedes: existe
          ? prev.huespedes.map((h) => (h.id === idFinal ? huespedNormalizado : h))
          : [huespedNormalizado, ...prev.huespedes],
      };
    });
    return idFinal;
  }, []);

  const registrarIngresoOReserva = useCallback((datos: DatosNuevoIngreso): ResultadoOperacion => {
    const actual = estadoRef.current;
    const hab = actual.habitaciones.find((h) => h.id === datos.habitacionId);
    if (!hab) {
      return { ok: false, mensaje: 'Seleccioná una habitación válida.' };
    }
    if (datos.fechaSalida <= datos.fechaIngreso) {
      return { ok: false, mensaje: 'La fecha de salida debe ser posterior al ingreso.' };
    }
    const cantHuespedes = limpiarEntero(datos.cantidadHuespedes, 1);
    const tarifaNocheLimpia = limpiarEntero(datos.tarifaNoche, 1000);

    if (!esTipoCompatibleConCapacidad(hab.tipo, cantHuespedes)) {
      return {
        ok: false,
        mensaje: `La habitación ${hab.numero} (${hab.tipo}) tiene capacidad máxima para ${hab.capacidadMaxima} personas.`,
      };
    }

    const haySuperposicion = actual.reservas.some(
      (r) =>
        r.id !== datos.reservaExistenteId &&
        r.habitacionId === hab.id &&
        r.estado !== 'Cancelada' &&
        r.estado !== 'No presentado' &&
        r.estado !== 'Egresado' &&
        rangosSeSuperponen(datos.fechaIngreso, datos.fechaSalida, r.fechaIngreso, r.fechaSalida)
    );

    if (haySuperposicion) {
      return {
        ok: false,
        mensaje: `La habitación ${hab.numero} ya tiene otra reserva superpuesta en esas fechas.`,
      };
    }

    if (!datos.soloReserva && hab.estado === 'Fuera de servicio') {
      return {
        ok: false,
        mensaje: `La habitación ${hab.numero} está Fuera de servicio y no puede recibir ingresos.`,
      };
    }

    const ahoraStr = formatearFechaHoraActual();
    const huespedId = datos.huesped.id || generarId('hue');
    const reservaId = datos.reservaExistenteId || generarId('res');
    const codigosUsados = new Set(actual.reservas.map((r) => r.codigo));
    let codigoNuevo =
      datos.reservaExistenteId
        ? actual.reservas.find((r) => r.id === datos.reservaExistenteId)?.codigo || ''
        : '';
    if (!codigoNuevo) {
      do {
        codigoNuevo = `RES-${Math.floor(1100 + Math.random() * 8800)}`;
      } while (codigosUsados.has(codigoNuevo));
    }

    const estadoEstadia: EstadoEstadia = datos.soloReserva
      ? 'Reservada'
      : datos.fechaSalida === actual.config.fechaOperativa
      ? 'Egreso del día'
      : 'Alojado';

    const tipoDesayunoFinal: TipoDesayuno = datos.tipoDesayuno || 'Desayuno continental';
    const histId = generarId('hist');
    const carId = generarId('car');

    setEstado((prev) => {
      const existeHuesped = prev.huespedes.some((h) => h.id === huespedId);
      const huespedObj: Huesped = { ...datos.huesped, id: huespedId };
      const huespedesAct = existeHuesped
        ? prev.huespedes.map((h) => (h.id === huespedId ? huespedObj : h))
        : [huespedObj, ...prev.huespedes];

      const previa = prev.reservas.find((r) => r.id === reservaId);
      const historialEntrada = {
        id: histId,
        fechaHora: ahoraStr,
        descripcion: datos.soloReserva
          ? `Reserva creada en habitación ${hab.numero} (${datos.fechaIngreso} al ${datos.fechaSalida}) · ${tipoDesayunoFinal}.`
          : `Ingreso completado (${datos.origen}) en habitación ${hab.numero}. Llave: ${datos.numeroLlave || 'Sin especificar'} · ${tipoDesayunoFinal}.`,
        operador: 'Recepción',
      };

      const reservaNueva: Reserva = {
        id: reservaId,
        codigo: codigoNuevo,
        huespedId,
        habitacionId: hab.id,
        tipoSolicitado: hab.tipo,
        fechaIngreso: datos.fechaIngreso,
        fechaSalida: datos.fechaSalida,
        fechaCreacion: previa?.fechaCreacion || prev.config.fechaOperativa,
        cantidadHuespedes: cantHuespedes,
        estado: estadoEstadia,
        origen: datos.origen,
        tipoDesayuno: tipoDesayunoFinal,
        tarifaNoche: tarifaNocheLimpia,
        garantiaTarjeta: datos.garantiaTarjeta,
        numeroLlave: datos.numeroLlave,
        recordatoriosEntregados: datos.recordatoriosEntregados,
        observaciones: datos.observaciones,
        historial: previa ? [historialEntrada, ...previa.historial] : [historialEntrada],
      };

      const reservasAct = previa
        ? prev.reservas.map((r) => (r.id === reservaId ? reservaNueva : r))
        : [reservaNueva, ...prev.reservas];

      const habitacionesAct = datos.soloReserva
        ? prev.habitaciones
        : prev.habitaciones.map((item) =>
            item.id === hab.id ? { ...item, estado: 'Ocupada' as EstadoHabitacion } : item
          );

      const yaTieneAlojamientoHoy = prev.cargos.some(
        (c) =>
          c.reservaId === reservaId &&
          c.categoria === 'Alojamiento' &&
          c.fecha === prev.config.fechaOperativa
      );

      const cargosAct =
        !datos.soloReserva && !yaTieneAlojamientoHoy
          ? [
              ...prev.cargos,
              {
                id: carId,
                reservaId,
                fecha: prev.config.fechaOperativa,
                categoria: 'Alojamiento' as const,
                descripcion: `Noche de alojamiento · Habitación ${hab.numero} (${hab.tipo})`,
                cantidad: 1,
                montoUnitario: tarifaNocheLimpia,
                total: tarifaNocheLimpia,
              },
            ]
          : prev.cargos;

      return {
        ...prev,
        huespedes: huespedesAct,
        reservas: reservasAct,
        habitaciones: habitacionesAct,
        cargos: cargosAct,
      };
    });

    return {
      ok: true,
      idGenerado: reservaId,
      mensaje: datos.soloReserva
        ? `Reserva ${codigoNuevo} registrada en habitación ${hab.numero}.`
        : `Ingreso registrado para ${datos.huesped.nombre} ${datos.huesped.apellido} en habitación ${hab.numero}.`,
    };
  }, []);

  const registrarEgreso = useCallback((reservaId: string, forzarSinSaldo = false): ResultadoOperacion => {
    const actual = estadoRef.current;
    const reserva = actual.reservas.find((r) => r.id === reservaId);
    if (!reserva) {
      return { ok: false, mensaje: 'No se encontró la estadía seleccionada.' };
    }
    const hab = actual.habitaciones.find((h) => h.id === reserva.habitacionId);
    const huesped = actual.huespedes.find((g) => g.id === reserva.huespedId);

    const totalCargos = actual.cargos
      .filter((c) => c.reservaId === reservaId)
      .reduce((acc, c) => acc + c.total, 0);
    const totalPagos = actual.pagos
      .filter((p) => p.reservaId === reservaId)
      .reduce((acc, p) => acc + p.monto, 0);
    const saldo = totalCargos - totalPagos;

    if (saldo > 0 && !forzarSinSaldo) {
      return {
        ok: false,
        mensaje: `La cuenta corriente tiene un saldo pendiente de $${saldo.toLocaleString('es-AR')}. Registrá el cobro antes de egresar.`,
      };
    }

    const ahoraStr = formatearFechaHoraActual();
    const histId = generarId('hist');
    const novId = generarId('nov');

    setEstado((prev) => ({
      ...prev,
      reservas: prev.reservas.map((r) =>
        r.id === reservaId
          ? {
              ...r,
              estado: 'Egresado',
              historial: [
                {
                  id: histId,
                  fechaHora: ahoraStr,
                  descripcion: `Egreso completado. Habitación ${hab?.numero ?? ''} liberada a Limpieza.`,
                  operador: 'Recepción',
                },
                ...r.historial,
              ],
            }
          : r
      ),
      habitaciones: prev.habitaciones.map((h) =>
        h.id === reserva.habitacionId
          ? {
              ...h,
              estado: 'Libre y sucia',
              ultimaActualizacionLimpieza: ahoraStr,
            }
          : h
      ),
      novedades: [
        {
          id: novId,
          fechaHora: ahoraStr,
          fechaOperativa: prev.config.fechaOperativa,
          turno: obtenerTurnoActualSegunHora(),
          autor: 'Recepción (Egreso automático)',
          categoria: 'Limpieza',
          habitacionNumero: hab?.numero,
          mensaje: `Aviso a Gobernanta: Egreso de ${huesped ? `${huesped.nombre} ${huesped.apellido}` : reserva.codigo}. Habitación ${hab?.numero ?? ''} liberada y marcada como "Libre y sucia".`,
          resuelta: false,
        },
        ...prev.novedades,
      ],
    }));

    return {
      ok: true,
      mensaje: `Egreso realizado. La habitación ${hab?.numero ?? ''} pasó a "Libre y sucia" con aviso enviado a Gobernanta.`,
    };
  }, []);

  const marcarNoPresentado = useCallback((reservaId: string): ResultadoOperacion => {
    const reserva = estadoRef.current.reservas.find((r) => r.id === reservaId);
    if (!reserva) return { ok: false, mensaje: 'Reserva no encontrada.' };
    const ahoraStr = formatearFechaHoraActual();
    const histId = generarId('hist');
    setEstado((prev) => ({
      ...prev,
      reservas: prev.reservas.map((r) =>
        r.id === reservaId
          ? {
              ...r,
              estado: 'No presentado',
              historial: [
                {
                  id: histId,
                  fechaHora: ahoraStr,
                  descripcion: 'Estadía marcada como "No presentado".',
                  operador: 'Recepción',
                },
                ...r.historial,
              ],
            }
          : r
      ),
    }));
    return { ok: true, mensaje: `La reserva ${reserva.codigo} fue marcada como "No presentado".` };
  }, []);

  const cancelarReserva = useCallback((reservaId: string, motivo: string): ResultadoOperacion => {
    const reserva = estadoRef.current.reservas.find((r) => r.id === reservaId);
    if (!reserva) return { ok: false, mensaje: 'Reserva no encontrada.' };
    const ahoraStr = formatearFechaHoraActual();
    const histId = generarId('hist');
    setEstado((prev) => ({
      ...prev,
      reservas: prev.reservas.map((r) =>
        r.id === reservaId
          ? {
              ...r,
              estado: 'Cancelada',
              historial: [
                {
                  id: histId,
                  fechaHora: ahoraStr,
                  descripcion: `Reserva cancelada. Motivo: ${motivo || 'Solicitado por el huésped'}.`,
                  operador: 'Recepción',
                },
                ...r.historial,
              ],
            }
          : r
      ),
    }));
    return { ok: true, mensaje: `Reserva ${reserva.codigo} cancelada correctamente.` };
  }, []);

  const actualizarEstadoHabitacion = useCallback(
    (habitacionId: string, nuevoEstado: EstadoHabitacion, notaMantenimiento?: string) => {
      const ahoraStr = formatearFechaHoraActual();
      setEstado((prev) => ({
        ...prev,
        habitaciones: prev.habitaciones.map((h) =>
          h.id === habitacionId
            ? {
                ...h,
                estado: nuevoEstado,
                notaMantenimiento:
                  nuevoEstado === 'Fuera de servicio'
                    ? notaMantenimiento ?? h.notaMantenimiento ?? 'Revisión técnica en curso.'
                    : notaMantenimiento !== undefined
                    ? notaMantenimiento
                    : undefined,
                ultimaActualizacionLimpieza: ahoraStr,
              }
            : h
        ),
      }));
    },
    []
  );

  const agregarCargo = useCallback(
    (
      reservaId: string,
      categoria: CategoriaExtra,
      descripcion: string,
      cantidad: number,
      montoUnitario: number
    ) => {
      const cant = limpiarEntero(cantidad, 1);
      const unit = limpiarEntero(montoUnitario, 0);
      const carId = generarId('car');
      setEstado((prev) => ({
        ...prev,
        cargos: [
          ...prev.cargos,
          {
            id: carId,
            reservaId,
            fecha: prev.config.fechaOperativa,
            categoria,
            descripcion: descripcion.trim() || categoria,
            cantidad: cant,
            montoUnitario: unit,
            total: cant * unit,
          },
        ],
      }));
    },
    []
  );

  const crearComprobanteObjeto = (
    baseEstado: EstadoPMS,
    params: {
      reservaId: string;
      tipo: TipoFactura;
      medioPago: MedioPago;
      monto: number;
      detalle: string;
    }
  ): ComprobanteEmitido | null => {
    const reserva = baseEstado.reservas.find((r) => r.id === params.reservaId);
    const huesped = baseEstado.huespedes.find((h) => h.id === reserva?.huespedId);
    if (!reserva || !huesped) return null;

    const correlativo = 413 + baseEstado.comprobantes.length;
    const numero = `0001-${String(correlativo).padStart(8, '0')}`;
    const total = limpiarEntero(params.monto, 1);
    const subtotal = params.tipo === 'Factura A' ? Math.round(total / 1.21) : total;
    const iva = params.tipo === 'Factura A' ? total - subtotal : 0;

    return {
      id: generarId('comp'),
      numero,
      tipo: params.tipo,
      fechaEmision: formatearFechaHoraActual(),
      reservaId: params.reservaId,
      huespedNombre: `${huesped.nombre} ${huesped.apellido}`,
      documentoOCuit: huesped.cuit
        ? `CUIT ${huesped.cuit}`
        : `${huesped.tipoDocumento} ${huesped.numeroDocumento}`,
      condicionIva: huesped.condicionIva,
      detalle: params.detalle,
      subtotal,
      iva,
      total,
      medioPago: params.medioPago,
    };
  };

  const registrarPagoYComprobante = useCallback(
    (params: {
      reservaId: string;
      monto: number;
      medioPago: MedioPago;
      referencia: string;
      emitirFactura?: TipoFactura;
      detalleFactura?: string;
    }): ComprobanteEmitido | null => {
      const actual = estadoRef.current;
      const montoLimpio = limpiarEntero(params.monto, 1);
      const ahoraStr = formatearFechaHoraActual();

      const comprobanteCreado = params.emitirFactura
        ? crearComprobanteObjeto(actual, {
            reservaId: params.reservaId,
            tipo: params.emitirFactura,
            medioPago: params.medioPago,
            monto: montoLimpio,
            detalle: params.detalleFactura || 'Servicios de alojamiento y consumos',
          })
        : null;

      const reserva = actual.reservas.find((r) => r.id === params.reservaId);
      const nuevoPago = {
        id: generarId('pag'),
        reservaId: params.reservaId,
        fechaHora: ahoraStr,
        medioPago: params.medioPago,
        monto: montoLimpio,
        referencia: params.referencia || 'Cobro en recepción',
        comprobanteEmitido: params.emitirFactura,
      };
      const movimientoId = generarId('mc');

      setEstado((prev) => {
        const cajaAbierta = prev.turnosCaja.find((t) => t.abierta);
        const turnosCajaAct = cajaAbierta
          ? prev.turnosCaja.map((t) =>
              t.id === cajaAbierta.id
                ? {
                    ...t,
                    movimientos: [
                      ...t.movimientos,
                      {
                        id: movimientoId,
                        fechaHora: ahoraStr,
                        tipo: 'Ingreso' as const,
                        concepto: `Cobro reserva ${reserva?.codigo ?? ''} (${params.medioPago})`,
                        medioPago: params.medioPago,
                        monto: montoLimpio,
                      },
                    ],
                  }
                : t
            )
          : prev.turnosCaja;

        return {
          ...prev,
          pagos: [...prev.pagos, nuevoPago],
          comprobantes: comprobanteCreado
            ? [comprobanteCreado, ...prev.comprobantes]
            : prev.comprobantes,
          turnosCaja: turnosCajaAct,
        };
      });

      return comprobanteCreado;
    },
    []
  );

  const emitirComprobanteDirecto = useCallback(
    (params: {
      reservaId: string;
      tipo: TipoFactura;
      medioPago: MedioPago;
      monto: number;
      detalle: string;
    }): ComprobanteEmitido | null => {
      const creado = crearComprobanteObjeto(estadoRef.current, params);
      if (!creado) return null;
      setEstado((prev) => ({
        ...prev,
        comprobantes: [creado, ...prev.comprobantes],
      }));
      return creado;
    },
    []
  );

  const abrirTurnoCaja = useCallback(
    (turno: TurnoRecepcion, recepcionista: string, saldoInicial: number) => {
      const ahoraStr = formatearFechaHoraActual();
      const horaSolo = ahoraStr.split(' ')[1] || '08:00';
      const saldoLimpio = limpiarEntero(saldoInicial, 0);
      const cajaId = generarId('caja');
      const movId = generarId('mc');

      setEstado((prev) => ({
        ...prev,
        turnosCaja: [
          {
            id: cajaId,
            turno,
            recepcionista: recepcionista.trim() || 'Recepcionista',
            fechaOperativa: prev.config.fechaOperativa,
            abierta: true,
            horaApertura: horaSolo,
            saldoInicial: saldoLimpio,
            movimientos: [
              {
                id: movId,
                fechaHora: ahoraStr,
                tipo: 'Ingreso',
                concepto: 'Fondo inicial de apertura de turno',
                medioPago: 'Efectivo',
                monto: saldoLimpio,
              },
            ],
          },
          ...prev.turnosCaja.map((t) => (t.abierta ? { ...t, abierta: false, horaCierre: horaSolo } : t)),
        ],
      }));
    },
    []
  );

  const registrarMovimientoCaja = useCallback(
    (
      tipo: 'Ingreso' | 'Egreso',
      concepto: string,
      medioPago: MedioPago,
      monto: number
    ): ResultadoOperacion => {
      const cajaAbierta = estadoRef.current.turnosCaja.find((t) => t.abierta);
      if (!cajaAbierta) {
        return { ok: false, mensaje: 'No hay una caja abierta. Abrí un turno de caja primero.' };
      }
      const montoLimpio = limpiarEntero(monto, 1);
      const ahoraStr = formatearFechaHoraActual();
      const movId = generarId('mc');

      setEstado((prev) => ({
        ...prev,
        turnosCaja: prev.turnosCaja.map((t) =>
          t.id === cajaAbierta.id
            ? {
                ...t,
                movimientos: [
                  ...t.movimientos,
                  {
                    id: movId,
                    fechaHora: ahoraStr,
                    tipo,
                    concepto: concepto.trim() || `${tipo} de caja`,
                    medioPago,
                    monto: montoLimpio,
                  },
                ],
              }
            : t
        ),
      }));

      return { ok: true, mensaje: `${tipo} de caja registrado correctamente.` };
    },
    []
  );

  const cerrarTurnoCajaActual = useCallback((observacionCierre: string): ResultadoOperacion => {
    const cajaAbierta = estadoRef.current.turnosCaja.find((t) => t.abierta);
    if (!cajaAbierta) {
      return { ok: false, mensaje: 'No hay un turno de caja abierto para cerrar.' };
    }
    const ahoraStr = formatearFechaHoraActual();
    const horaSolo = ahoraStr.split(' ')[1] || '22:00';

    setEstado((prev) => ({
      ...prev,
      turnosCaja: prev.turnosCaja.map((t) =>
        t.id === cajaAbierta.id
          ? {
              ...t,
              abierta: false,
              horaCierre: horaSolo,
              observacionCierre: observacionCierre.trim() || 'Cierre conforme sin diferencias.',
            }
          : t
      ),
    }));
    return { ok: true, mensaje: `Turno ${cajaAbierta.turno} cerrado correctamente.` };
  }, []);

  const procesarSolicitudCanal = useCallback(
    (solicitudId: string, habitacionIdPreferida?: string): ResultadoOperacion => {
      const sol = estadoRef.current.solicitudesCanal.find((s) => s.id === solicitudId);
      if (!sol) return { ok: false, mensaje: 'Solicitud de canal no encontrada.' };

      const disponibles = obtenerHabitacionesDisponiblesParaRango(sol.fechaIngreso, sol.fechaSalida);
      const candidatasMismoTipo = disponibles.filter((h) => h.tipo === sol.tipoHabitacion);
      const candidatasCompatibles = disponibles.filter((h) =>
        esTipoCompatibleConCapacidad(h.tipo, sol.cantidadHuespedes)
      );

      const elegida = habitacionIdPreferida
        ? disponibles.find((h) => h.id === habitacionIdPreferida)
        : candidatasMismoTipo[0] || candidatasCompatibles[0];

      if (!elegida) {
        setEstado((prev) => ({
          ...prev,
          solicitudesCanal: prev.solicitudesCanal.map((s) =>
            s.id === solicitudId ? { ...s, estado: 'Rechazada sin disponibilidad' } : s
          ),
        }));
        return {
          ok: false,
          mensaje: `Sin disponibilidad en categoría "${sol.tipoHabitacion}" del ${sol.fechaIngreso} al ${sol.fechaSalida}. Se rechazó para evitar sobreventa.`,
        };
      }

      const res = registrarIngresoOReserva({
        huesped: {
          nombre: sol.nombreHuesped,
          apellido: sol.apellidoHuesped,
          tipoDocumento: sol.documento.startsWith('Pasaporte') ? 'Pasaporte' : 'DNI',
          numeroDocumento: sol.documento.replace(/^(DNI|Pasaporte)\s*/i, ''),
          nacionalidad: 'Argentina',
          telefono: sol.telefono,
          correo: sol.correo,
          condicionIva: 'Consumidor final',
          preferencias: '',
          notas: `Reserva ingresada por ${sol.canal} (${sol.codigoExterno}).`,
          frecuente: false,
        },
        habitacionId: elegida.id,
        fechaIngreso: sol.fechaIngreso,
        fechaSalida: sol.fechaSalida,
        cantidadHuespedes: sol.cantidadHuespedes,
        origen: sol.canal,
        tipoDesayuno: 'Desayuno continental',
        tarifaNoche: sol.tarifaNoche,
        garantiaTarjeta: '',
        numeroLlave: '',
        recordatoriosEntregados: false,
        observaciones: sol.observaciones,
        soloReserva: true,
      });

      if (res.ok) {
        setEstado((prev) => ({
          ...prev,
          solicitudesCanal: prev.solicitudesCanal.map((s) =>
            s.id === solicitudId ? { ...s, estado: 'Confirmada' } : s
          ),
        }));
      }

      return res;
    },
    [obtenerHabitacionesDisponiblesParaRango, registrarIngresoOReserva]
  );

  const rechazarSolicitudCanal = useCallback((solicitudId: string) => {
    setEstado((prev) => ({
      ...prev,
      solicitudesCanal: prev.solicitudesCanal.map((s) =>
        s.id === solicitudId ? { ...s, estado: 'Rechazada sin disponibilidad' } : s
      ),
    }));
  }, []);

  const simularNuevaReservaCanal = useCallback(() => {
    const actual = estadoRef.current;
    const nombres = [
      ['Julieta', 'Pereyra'],
      ['Tomás', 'Gutiérrez'],
      ['Agustina', 'Molina'],
      ['Nicolás', 'Herrera'],
      ['Florencia', 'Acosta'],
    ];
    const canales: SolicitudCanal['canal'][] = ['Booking', 'Despegar', 'Expedia', 'Motor web propio'];
    const tipos: TipoHabitacion[] = [
      'Single',
      'Doble matrimonial',
      'Doble twin',
      'Triple',
      'Suite',
    ];
    const [nombre, apellido] = nombres[Math.floor(Math.random() * nombres.length)];
    const canal = canales[Math.floor(Math.random() * canales.length)];
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    const offsetInicio = Math.floor(Math.random() * 3);
    const noches = 1 + Math.floor(Math.random() * 3);
    const ingreso = sumarDias(actual.config.fechaOperativa, offsetInicio);
    const salida = sumarDias(ingreso, noches);
    const ocup = calcularOcupacionPorFecha(actual.habitaciones, actual.reservas, ingreso);
    const cotizacion = calcularTarifaDinamica({
      tarifaBase: actual.config.tarifasPorTipo[tipo],
      fechaIngreso: ingreso,
      fechaSalida: salida,
      porcentajeOcupacionGrilla: ocup.porcentaje,
      reglas: actual.config.reglasTarifa,
    });

    const nueva: SolicitudCanal = {
      id: generarId('sol'),
      canal,
      codigoExterno: `${canal.slice(0, 3).toUpperCase()}-${Math.floor(100000 + Math.random() * 899999)}`,
      nombreHuesped: nombre,
      apellidoHuesped: apellido,
      documento: `DNI ${Math.floor(25 + Math.random() * 18)}.${Math.floor(100 + Math.random() * 899)}.${Math.floor(100 + Math.random() * 899)}`,
      telefono: '+54 9 11 5550-' + Math.floor(1000 + Math.random() * 8999),
      correo: `${nombre.toLowerCase()}.${apellido.toLowerCase()}@correo.com.ar`,
      tipoHabitacion: tipo,
      fechaIngreso: ingreso,
      fechaSalida: salida,
      cantidadHuespedes: tipo === 'Single' ? 1 : tipo === 'Triple' ? 3 : 2,
      tarifaNoche: cotizacion.tarifaFinal,
      observaciones: 'Reserva simulada ingresada desde canal externo.',
      recibidaEn: formatearFechaHoraActual(),
      estado: 'Pendiente',
    };

    setEstado((prev) => ({
      ...prev,
      solicitudesCanal: [nueva, ...prev.solicitudesCanal],
    }));
  }, []);

  const ejecutarAuditoriaNocturna = useCallback(
    (marcarPendientesComoNoPresentado: boolean, observaciones: string): ResultadoOperacion => {
      const nuevaFecha = sumarDias(estadoRef.current.config.fechaOperativa, 1);
      const ahoraStr = formatearFechaHoraActual();
      const audId = generarId('aud');
      const novId = generarId('nov-aud');
      const timestampBase = Date.now();

      setEstado((prev) => {
        const fechaActual = prev.config.fechaOperativa;
        const nuevaFechaOp = sumarDias(fechaActual, 1);
        let cargosGenerados = 0;
        let montoTotalCargado = 0;
        let noPresentados = 0;
        let ocupadasCount = 0;

        const nuevosCargos = [...prev.cargos];

        const reservasActualizadas = prev.reservas.map((r) => {
          if (r.estado === 'Reservada' && r.fechaIngreso <= fechaActual && marcarPendientesComoNoPresentado) {
            noPresentados += 1;
            return {
              ...r,
              estado: 'No presentado' as EstadoEstadia,
              historial: [
                {
                  id: `hist-aud-${timestampBase}-${r.id}`,
                  fechaHora: ahoraStr,
                  descripcion: `Marcada como "No presentado" durante auditoría nocturna del ${fechaActual}.`,
                  operador: 'Auditoría nocturna',
                },
                ...r.historial,
              ],
            };
          }

          if (r.estado === 'Alojado' || r.estado === 'Egreso del día') {
            const sigueAlojadoManana = r.fechaSalida > nuevaFechaOp;
            const egresaManana = r.fechaSalida === nuevaFechaOp;

            if (r.fechaSalida > fechaActual) {
              ocupadasCount += 1;
              const yaCargado = nuevosCargos.some(
                (c) =>
                  c.reservaId === r.id &&
                  c.categoria === 'Alojamiento' &&
                  c.fecha === nuevaFechaOp
              );
              if (!yaCargado) {
                const hab = prev.habitaciones.find((h) => h.id === r.habitacionId);
                nuevosCargos.push({
                  id: `car-aud-${timestampBase}-${r.id}`,
                  reservaId: r.id,
                  fecha: nuevaFechaOp,
                  categoria: 'Alojamiento',
                  descripcion: `Noche de alojamiento · Habitación ${hab?.numero ?? ''} (${hab?.tipo ?? ''})`,
                  cantidad: 1,
                  montoUnitario: r.tarifaNoche,
                  total: r.tarifaNoche,
                });
                cargosGenerados += 1;
                montoTotalCargado += r.tarifaNoche;
              }
            }

            if (egresaManana) {
              return { ...r, estado: 'Egreso del día' as EstadoEstadia };
            }
            if (sigueAlojadoManana) {
              return { ...r, estado: 'Alojado' as EstadoEstadia };
            }
          }
          return r;
        });

        const registro = {
          id: audId,
          fechaAuditada: fechaActual,
          nuevaFechaOperativa: nuevaFechaOp,
          ejecutadaEn: ahoraStr,
          habitacionesOcupadas: ocupadasCount,
          cargosAlojamientoGenerados: cargosGenerados,
          montoTotalCargado,
          noPresentadosMarcados: noPresentados,
          observaciones:
            observaciones.trim() ||
            `Cierre nocturno ejecutado. Fecha operativa actualizada al ${nuevaFechaOp}.`,
        };

        return {
          ...prev,
          config: {
            ...prev.config,
            fechaOperativa: nuevaFechaOp,
          },
          reservas: reservasActualizadas,
          cargos: nuevosCargos,
          auditorias: [registro, ...prev.auditorias],
          novedades: [
            {
              id: novId,
              fechaHora: ahoraStr,
              fechaOperativa: nuevaFechaOp,
              turno: 'Noche',
              autor: 'Auditoría nocturna',
              categoria: 'Recepción',
              mensaje: `Auditoría del ${fechaActual} completada. Nueva fecha operativa: ${nuevaFechaOp}. Cargos imputados: ${cargosGenerados}.`,
              resuelta: false,
            },
            ...prev.novedades,
          ],
        };
      });

      return {
        ok: true,
        mensaje: `Auditoría nocturna finalizada. Fecha operativa avanzada al ${nuevaFecha}.`,
      };
    },
    []
  );

  const agregarNovedad = useCallback(
    (params: {
      categoria: EntradaNovedad['categoria'];
      mensaje: string;
      autor: string;
      habitacionNumero?: string;
      turno?: TurnoRecepcion;
      horaDespertador?: string;
      seguimientoPendiente?: string;
    }) => {
      const ahoraStr = formatearFechaHoraActual();
      const novId = generarId('nov');
      setEstado((prev) => ({
        ...prev,
        novedades: [
          {
            id: novId,
            fechaHora: ahoraStr,
            fechaOperativa: prev.config.fechaOperativa,
            turno: params.turno || obtenerTurnoActualSegunHora(),
            autor: params.autor.trim() || 'Recepción',
            categoria: params.categoria,
            habitacionNumero: params.habitacionNumero || undefined,
            horaDespertador: params.horaDespertador || undefined,
            seguimientoPendiente: params.seguimientoPendiente || undefined,
            mensaje: params.mensaje.trim(),
            resuelta: false,
          },
          ...prev.novedades,
        ],
      }));
    },
    []
  );

  const alternarNovedadResuelta = useCallback((novedadId: string) => {
    setEstado((prev) => ({
      ...prev,
      novedades: prev.novedades.map((n) =>
        n.id === novedadId ? { ...n, resuelta: !n.resuelta } : n
      ),
    }));
  }, []);

  const registrarProtocoloQueja = useCallback((datos: DatosNuevaQueja): ResultadoOperacion => {
    const actual = estadoRef.current;
    const reserva = actual.reservas.find((r) => r.id === datos.reservaId);
    if (!reserva) return { ok: false, mensaje: 'Seleccioná una estadía alojada válida.' };

    const habOrigen = actual.habitaciones.find((h) => h.id === reserva.habitacionId);
    const huesped = actual.huespedes.find((g) => g.id === reserva.huespedId);
    const habDestino =
      datos.accionHabitacion !== 'Misma habitación' && datos.nuevaHabitacionId
        ? actual.habitaciones.find((h) => h.id === datos.nuevaHabitacionId)
        : undefined;

    if (datos.accionHabitacion !== 'Misma habitación') {
      if (!habDestino) {
        return { ok: false, mensaje: 'Seleccioná la habitación de destino para reubicar.' };
      }
      if (habDestino.estado === 'Ocupada' || habDestino.estado === 'Fuera de servicio') {
        return {
          ok: false,
          mensaje: `La habitación ${habDestino.numero} no está disponible (${habDestino.estado}).`,
        };
      }
    }

    const ahoraStr = formatearFechaHoraActual();
    const quejaId = generarId('queja');
    const histId = generarId('hist');
    const novId = generarId('nov-q');
    const huespedNombre = huesped ? `${huesped.nombre} ${huesped.apellido}` : reserva.codigo;

    setEstado((prev) => {
      const habitacionesAct = habDestino
        ? prev.habitaciones.map((h) => {
            if (h.id === habOrigen?.id) {
              return {
                ...h,
                estado: 'Libre y sucia' as EstadoHabitacion,
                notaMantenimiento:
                  datos.motivo === 'Falla técnica en habitación' || datos.motivo === 'Olor'
                    ? `Reclamo de huésped (${datos.motivo}): ${datos.descripcion}`
                    : h.notaMantenimiento,
                ultimaActualizacionLimpieza: ahoraStr,
              };
            }
            if (h.id === habDestino.id) {
              return { ...h, estado: 'Ocupada' as EstadoHabitacion };
            }
            return h;
          })
        : prev.habitaciones;

      const reservasAct = habDestino
        ? prev.reservas.map((r) =>
            r.id === reserva.id
              ? {
                  ...r,
                  habitacionId: habDestino.id,
                  historial: [
                    {
                      id: histId,
                      fechaHora: ahoraStr,
                      descripcion: `Reubicación por reclamo (${datos.motivo}): Hab. ${habOrigen?.numero ?? '-'} -> Hab. ${habDestino.numero} (${datos.accionHabitacion}). Atención: ${datos.atencionPerjuicio || 'Disculpas formales'}.`,
                      operador: datos.operador || 'Recepción',
                    },
                    ...r.historial,
                  ],
                }
              : r
          )
        : prev.reservas.map((r) =>
            r.id === reserva.id
              ? {
                  ...r,
                  historial: [
                    {
                      id: histId,
                      fechaHora: ahoraStr,
                      descripcion: `Reclamo atendido (${datos.motivo}): ${datos.atencionPerjuicio || 'Disculpas y asistencia inmediata'}.`,
                      operador: datos.operador || 'Recepción',
                    },
                    ...r.historial,
                  ],
                }
              : r
          );

      const nuevaQueja: RegistroQueja = {
        id: quejaId,
        fechaHora: ahoraStr,
        reservaId: reserva.id,
        huespedNombre,
        habitacionOrigenNumero: habOrigen?.numero || '-',
        habitacionDestinoNumero: habDestino?.numero,
        motivo: datos.motivo,
        descripcion: datos.descripcion.trim(),
        disculpasRegistradas: datos.disculpasRegistradas,
        accionHabitacion: datos.accionHabitacion,
        atencionPerjuicio: datos.atencionPerjuicio.trim(),
        seguimientoCompletado: false,
        operador: datos.operador.trim() || 'Recepción',
      };

      const novedadTexto = `Queja / reclamo (${datos.motivo}) · ${huespedNombre} (Hab. ${habOrigen?.numero ?? '-'}). ${
        habDestino
          ? `Reubicado a Hab. ${habDestino.numero} (${datos.accionHabitacion}). `
          : 'Permanece en misma habitación. '
      }Atención de perjuicio: ${datos.atencionPerjuicio || 'Disculpas formales'}. Requiere seguimiento en el próximo turno.`;

      return {
        ...prev,
        habitaciones: habitacionesAct,
        reservas: reservasAct,
        quejas: [nuevaQueja, ...prev.quejas],
        novedades: [
          {
            id: novId,
            fechaHora: ahoraStr,
            fechaOperativa: prev.config.fechaOperativa,
            turno: obtenerTurnoActualSegunHora(),
            autor: datos.operador.trim() || 'Recepción',
            categoria: 'Queja / reclamo',
            habitacionNumero: habDestino?.numero || habOrigen?.numero,
            seguimientoPendiente: 'Consultar conformidad del huésped al regreso o por la tarde.',
            mensaje: novedadTexto,
            resuelta: false,
          },
          ...prev.novedades,
        ],
      };
    });

    return {
      ok: true,
      mensaje: habDestino
        ? `Reclamo registrado. ${huespedNombre} fue reubicado a la habitación ${habDestino.numero} manteniendo su tarifa y se asentó el seguimiento en Novedades.`
        : `Reclamo de ${huespedNombre} registrado con atención de perjuicio y seguimiento en el Libro de Novedades.`,
    };
  }, []);

  const alternarSeguimientoQueja = useCallback((quejaId: string) => {
    setEstado((prev) => ({
      ...prev,
      quejas: prev.quejas.map((q) =>
        q.id === quejaId ? { ...q, seguimientoCompletado: !q.seguimientoCompletado } : q
      ),
    }));
  }, []);

  const agregarPresupuestoEvento = useCallback(
    (datos: Omit<PresupuestoEvento, 'id' | 'codigo' | 'fechaCreacion'>): PresupuestoEvento => {
      const actual = estadoRef.current;
      const nuevo: PresupuestoEvento = {
        ...datos,
        id: generarId('ev'),
        codigo: `PRE-2026-${String(actual.presupuestosEventos.length + 1).padStart(2, '0')}`,
        fechaCreacion: actual.config.fechaOperativa,
      };
      setEstado((prev) => ({
        ...prev,
        presupuestosEventos: [nuevo, ...prev.presupuestosEventos],
      }));
      return nuevo;
    },
    []
  );

  const actualizarEstadoPresupuestoEvento = useCallback(
    (presupuestoId: string, estadoNuevo: PresupuestoEvento['estado']) => {
      setEstado((prev) => ({
        ...prev,
        presupuestosEventos: prev.presupuestosEventos.map((p) =>
          p.id === presupuestoId ? { ...p, estado: estadoNuevo } : p
        ),
      }));
    },
    []
  );

  const alternarPasoPractica = useCallback((pasoId: string) => {
    setEstado((prev) => ({
      ...prev,
      pasosPracticaCompletados: {
        ...prev.pasosPracticaCompletados,
        [pasoId]: !prev.pasosPracticaCompletados[pasoId],
      },
    }));
  }, []);

  const registrarMensajeHuesped = useCallback(
    (params: {
      reservaId: string;
      huespedId: string;
      etapa: EtapaComunicacion;
      canal: CanalComunicacion;
      asunto: string;
      contenido: string;
      operador: string;
      estadoEnvio: 'Enviado' | 'Borrador guardado';
    }): ResultadoOperacion => {
      if (!params.contenido.trim()) {
        return { ok: false, mensaje: 'Escribí el contenido del mensaje antes de registrar.' };
      }
      const ahoraStr = formatearFechaHoraActual();
      const msgId = generarId('msg');
      const histId = generarId('hist');
      const nuevoMsg: MensajeHuesped = {
        id: msgId,
        reservaId: params.reservaId,
        huespedId: params.huespedId,
        etapa: params.etapa,
        canal: params.canal,
        asunto: params.asunto.trim() || 'Comunicación con el huésped',
        contenido: params.contenido.trim(),
        enviadoEn: ahoraStr,
        operador: params.operador.trim() || 'Recepción',
        estadoEnvio: params.estadoEnvio,
      };

      setEstado((prev) => ({
        ...prev,
        mensajesHuesped: [nuevoMsg, ...prev.mensajesHuesped],
        reservas:
          params.estadoEnvio === 'Enviado'
            ? prev.reservas.map((r) =>
                r.id === params.reservaId
                  ? {
                      ...r,
                      historial: [
                        {
                          id: histId,
                          fechaHora: ahoraStr,
                          descripcion: `Mensaje enviado (${params.canal}): ${nuevoMsg.asunto}`,
                          operador: nuevoMsg.operador,
                        },
                        ...r.historial,
                      ],
                    }
                  : r
              )
            : prev.reservas,
      }));

      return {
        ok: true,
        idGenerado: msgId,
        mensaje:
          params.estadoEnvio === 'Enviado'
            ? `Mensaje registrado como enviado por ${params.canal} (${ahoraStr}).`
            : 'Borrador de mensaje guardado en la ficha.',
      };
    },
    []
  );

  const registrarVentaPuntoVenta = useCallback(
    (params: {
      destino: 'Cargo a habitación' | 'Venta directa en mostrador';
      reservaId?: string;
      medioPago?: MedioPago;
      items: { productoId: string; cantidad: number }[];
      operador: string;
      observacion?: string;
    }): ResultadoOperacion => {
      const actual = estadoRef.current;
      if (params.items.length === 0) {
        return { ok: false, mensaje: 'Agregá al menos un artículo al pedido.' };
      }

      const mapaProductos = new Map(actual.productosPuntoVenta.map((p) => [p.id, p]));
      const itemsDetalle: ItemVentaPuntoVenta[] = [];
      let totalVenta = 0;
      let costoTotal = 0;

      for (const reqItem of params.items) {
        const prod = mapaProductos.get(reqItem.productoId);
        const cant = limpiarEntero(reqItem.cantidad, 1);
        if (!prod) {
          return { ok: false, mensaje: 'Uno de los artículos seleccionados ya no existe.' };
        }
        if (prod.existenciaActual < cant) {
          return {
            ok: false,
            mensaje: `Existencia insuficiente para "${prod.nombre}" (disponible: ${prod.existenciaActual} ${prod.unidad}).`,
          };
        }
        const subVenta = prod.precioVenta * cant;
        const subCosto = prod.costoUnitario * cant;
        totalVenta += subVenta;
        costoTotal += subCosto;
        itemsDetalle.push({
          productoId: prod.id,
          nombre: prod.nombre,
          area: prod.area,
          cantidad: cant,
          precioUnitario: prod.precioVenta,
          costoUnitario: prod.costoUnitario,
          subtotalVenta: subVenta,
          subtotalCosto: subCosto,
        });
      }

      let reservaObjetivo: Reserva | undefined;
      let habNumero: string | undefined;
      if (params.destino === 'Cargo a habitación') {
        reservaObjetivo = actual.reservas.find((r) => r.id === params.reservaId);
        if (!reservaObjetivo) {
          return { ok: false, mensaje: 'Seleccioná una habitación alojada para cargar el consumo.' };
        }
        habNumero = actual.habitaciones.find((h) => h.id === reservaObjetivo!.habitacionId)?.numero;
      }

      const ahoraStr = formatearFechaHoraActual();
      const ventaId = generarId('vta');
      const carId = generarId('car-pv');
      const movId = generarId('mc-pv');
      const codigoVenta = `PV-${String(actual.ventasPuntoVenta.length + 1).padStart(4, '0')}`;
      const areaPrincipal = itemsDetalle[0].area;
      const margenBruto = totalVenta - costoTotal;

      const nuevaVenta: VentaPuntoVenta = {
        id: ventaId,
        codigo: codigoVenta,
        fechaHora: ahoraStr,
        fechaOperativa: actual.config.fechaOperativa,
        areaPrincipal,
        destino: params.destino,
        reservaId: reservaObjetivo?.id,
        habitacionNumero: habNumero,
        medioPago: params.destino === 'Venta directa en mostrador' ? params.medioPago || 'Efectivo' : undefined,
        items: itemsDetalle,
        totalVenta,
        costoTotal,
        margenBruto,
        operador: params.operador.trim() || 'Punto de venta',
        observacion: params.observacion?.trim() || undefined,
      };

      const cantPorProd = new Map<string, number>();
      for (const it of itemsDetalle) {
        cantPorProd.set(it.productoId, (cantPorProd.get(it.productoId) || 0) + it.cantidad);
      }

      const resumenItems = itemsDetalle.map((it) => `${it.cantidad}x ${it.nombre}`).join(', ');
      const categoriaCargo: CategoriaExtra = itemsDetalle.every((it) => it.area === 'Frigobar')
        ? 'Frigobar'
        : 'Bar / restaurante';

      setEstado((prev) => {
        const productosAct = prev.productosPuntoVenta.map((p) => {
          const desc = cantPorProd.get(p.id);
          return desc ? { ...p, existenciaActual: Math.max(0, p.existenciaActual - desc) } : p;
        });

        const cargosAct =
          params.destino === 'Cargo a habitación' && reservaObjetivo
            ? [
                ...prev.cargos,
                {
                  id: carId,
                  reservaId: reservaObjetivo.id,
                  fecha: prev.config.fechaOperativa,
                  categoria: categoriaCargo,
                  descripcion: `Punto de venta (${codigoVenta} · ${areaPrincipal}): ${resumenItems}`,
                  cantidad: 1,
                  montoUnitario: totalVenta,
                  total: totalVenta,
                },
              ]
            : prev.cargos;

        const cajaAbierta = prev.turnosCaja.find((t) => t.abierta);
        const turnosCajaAct =
          params.destino === 'Venta directa en mostrador' && cajaAbierta
            ? prev.turnosCaja.map((t) =>
                t.id === cajaAbierta.id
                  ? {
                      ...t,
                      movimientos: [
                        ...t.movimientos,
                        {
                          id: movId,
                          fechaHora: ahoraStr,
                          tipo: 'Ingreso' as const,
                          concepto: `Venta directa ${codigoVenta} (${areaPrincipal})`,
                          medioPago: params.medioPago || 'Efectivo',
                          monto: totalVenta,
                        },
                      ],
                    }
                  : t
              )
            : prev.turnosCaja;

        return {
          ...prev,
          productosPuntoVenta: productosAct,
          ventasPuntoVenta: [nuevaVenta, ...prev.ventasPuntoVenta],
          cargos: cargosAct,
          turnosCaja: turnosCajaAct,
        };
      });

      return {
        ok: true,
        idGenerado: ventaId,
        mensaje:
          params.destino === 'Cargo a habitación'
            ? `Consumo ${codigoVenta} cargado a la cuenta de Hab. ${habNumero || ''} ($${totalVenta.toLocaleString('es-AR')}).`
            : `Venta directa ${codigoVenta} registrada por $${totalVenta.toLocaleString('es-AR')}.`,
      };
    },
    []
  );

  const guardarProductoPuntoVenta = useCallback(
    (datos: Omit<ProductoPuntoVenta, 'id'> & { id?: string }): ResultadoOperacion => {
      const nombreLimpio = datos.nombre.trim();
      if (!nombreLimpio) {
        return { ok: false, mensaje: 'Ingresá el nombre del artículo o consumición.' };
      }
      const idFinal = datos.id || generarId('pos');
      const prodFinal: ProductoPuntoVenta = {
        ...datos,
        id: idFinal,
        nombre: nombreLimpio,
        precioVenta: limpiarEntero(datos.precioVenta, 100),
        costoUnitario: limpiarEntero(datos.costoUnitario, 0),
        existenciaActual: limpiarEntero(datos.existenciaActual, 0),
        insumoPrincipal: datos.insumoPrincipal.trim() || 'Insumo estándar',
        unidad: datos.unidad.trim() || 'unid.',
      };
      setEstado((prev) => {
        const existe = prev.productosPuntoVenta.some((p) => p.id === idFinal);
        return {
          ...prev,
          productosPuntoVenta: existe
            ? prev.productosPuntoVenta.map((p) => (p.id === idFinal ? prodFinal : p))
            : [...prev.productosPuntoVenta, prodFinal],
        };
      });
      return {
        ok: true,
        idGenerado: idFinal,
        mensaje: `Artículo "${nombreLimpio}" guardado en el catálogo.`,
      };
    },
    []
  );

  const reponerInsumoPuntoVenta = useCallback((productoId: string, cantidadSumar: number) => {
    const delta = Math.trunc(Number.isFinite(cantidadSumar) ? cantidadSumar : 0);
    setEstado((prev) => ({
      ...prev,
      productosPuntoVenta: prev.productosPuntoVenta.map((p) =>
        p.id === productoId
          ? { ...p, existenciaActual: Math.max(0, p.existenciaActual + delta) }
          : p
      ),
    }));
  }, []);

  const value = useMemo<PmsContextValue>(
    () => ({
      estado,
      propiedades: almacen.propiedades,
      propiedadActivaId: almacen.propiedadActivaId,
      cambiarPropiedadActiva,
      crearNuevaPropiedad,
      temaEfectivoOscuro,
      resetearDatosPrueba,
      actualizarIdentidadHotel,
      actualizarFichaEstablecimiento,
      actualizarTarifaTipo,
      actualizarAdicionalSugerido,
      actualizarTarifaDesayuno,
      guardarReglaTarifa,
      alternarReglaTarifa,
      eliminarReglaTarifa,
      cotizarTarifaParaRango,
      cambiarTema,
      validarMovimientoReserva,
      moverReserva,
      registrarIngresoOReserva,
      registrarEgreso,
      marcarNoPresentado,
      cancelarReserva,
      actualizarEstadoHabitacion,
      guardarHuesped,
      agregarCargo,
      registrarPagoYComprobante,
      emitirComprobanteDirecto,
      abrirTurnoCaja,
      registrarMovimientoCaja,
      cerrarTurnoCajaActual,
      procesarSolicitudCanal,
      rechazarSolicitudCanal,
      simularNuevaReservaCanal,
      ejecutarAuditoriaNocturna,
      agregarNovedad,
      alternarNovedadResuelta,
      registrarProtocoloQueja,
      alternarSeguimientoQueja,
      agregarPresupuestoEvento,
      actualizarEstadoPresupuestoEvento,
      alternarPasoPractica,
      obtenerHabitacionesDisponiblesParaRango,
      registrarMensajeHuesped,
      registrarVentaPuntoVenta,
      guardarProductoPuntoVenta,
      reponerInsumoPuntoVenta,
    }),
    [
      estado,
      almacen.propiedades,
      almacen.propiedadActivaId,
      cambiarPropiedadActiva,
      crearNuevaPropiedad,
      temaEfectivoOscuro,
      resetearDatosPrueba,
      actualizarIdentidadHotel,
      actualizarFichaEstablecimiento,
      actualizarTarifaTipo,
      actualizarAdicionalSugerido,
      actualizarTarifaDesayuno,
      guardarReglaTarifa,
      alternarReglaTarifa,
      eliminarReglaTarifa,
      cotizarTarifaParaRango,
      cambiarTema,
      validarMovimientoReserva,
      moverReserva,
      registrarIngresoOReserva,
      registrarEgreso,
      marcarNoPresentado,
      cancelarReserva,
      actualizarEstadoHabitacion,
      guardarHuesped,
      agregarCargo,
      registrarPagoYComprobante,
      emitirComprobanteDirecto,
      abrirTurnoCaja,
      registrarMovimientoCaja,
      cerrarTurnoCajaActual,
      procesarSolicitudCanal,
      rechazarSolicitudCanal,
      simularNuevaReservaCanal,
      ejecutarAuditoriaNocturna,
      agregarNovedad,
      alternarNovedadResuelta,
      registrarProtocoloQueja,
      alternarSeguimientoQueja,
      agregarPresupuestoEvento,
      actualizarEstadoPresupuestoEvento,
      alternarPasoPractica,
      obtenerHabitacionesDisponiblesParaRango,
      registrarMensajeHuesped,
      registrarVentaPuntoVenta,
      guardarProductoPuntoVenta,
      reponerInsumoPuntoVenta,
    ]
  );

  return <PmsContext.Provider value={value}>{children}</PmsContext.Provider>;
};

export function usePms(): PmsContextValue {
  const ctx = useContext(PmsContext);
  if (!ctx) {
    throw new Error('usePms debe utilizarse dentro de PmsProvider');
  }
  return ctx;
}
