import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building,
  Building2,
  CheckCircle2,
  CheckSquare,
  Coffee,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Square,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import {
  CategoriaEstrellas,
  CategoriaExtra,
  CondicionReglaTarifa,
  PeriodoFuncionamiento,
  ServicioHotelId,
  TipoDesayuno,
  TipoHabitacion,
  TipoPropiedad,
} from '../types/pms';
import { formatearMoneda, sumarDias } from '../utils/dates';
import {
  calcularOcupacionPorFecha,
  CAPACIDAD_POR_TIPO,
  CATALOGO_SERVICIOS_HOTEL,
  describirCategoriaHotel,
  TIPOS_DESAYUNO_DETALLE,
  TIPOS_HABITACION_ORDEN,
} from '../utils/pricing';

const RUBROS_ADICIONALES: Exclude<CategoriaExtra, 'Alojamiento'>[] = [
  'Desayuno',
  'Bar / restaurante',
  'Frigobar',
  'Lavandería',
  'Spa',
  'Salones / eventos',
  'Cochera / otros',
];

type SubPestanaConfig = 'establecimiento' | 'tarifas' | 'propiedades';

export const HotelSettings: React.FC = () => {
  const {
    estado,
    propiedades,
    propiedadActivaId,
    cambiarPropiedadActiva,
    crearNuevaPropiedad,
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
  } = usePms();

  const [pestana, setPestana] = useState<SubPestanaConfig>('establecimiento');

  // Ficha de identidad
  const [nombreHotel, setNombreHotel] = useState(estado.config.nombre);
  const [estrellas, setEstrellas] = useState<CategoriaEstrellas>(estado.config.estrellas);
  const [direccion, setDireccion] = useState(estado.config.direccionHotel);
  const [zonaBarrio, setZonaBarrio] = useState(estado.config.zonaBarrio);
  const [telefono, setTelefono] = useState(estado.config.telefonoHotel);
  const [correo, setCorreo] = useState(estado.config.correoHotel);
  const [sitioWebRedes, setSitioWebRedes] = useState(estado.config.sitioWebRedes);
  const [cuitHotel, setCuitHotel] = useState(estado.config.cuitHotel);
  const [periodo, setPeriodo] = useState<PeriodoFuncionamiento>(
    estado.config.periodoFuncionamiento
  );
  const [detalleTemporada, setDetalleTemporada] = useState(
    estado.config.detalleTemporada || ''
  );

  // Reglas dinámicas de tarifas (gestión de ingresos)
  const [reglaNombre, setReglaNombre] = useState('');
  const [reglaCondicion, setReglaCondicion] = useState<CondicionReglaTarifa>('ocupacion_minima');
  const [reglaUmbral, setReglaUmbral] = useState<number>(75);
  const [reglaDesde, setReglaDesde] = useState<string>(() => estado.config.fechaOperativa);
  const [reglaHasta, setReglaHasta] = useState<string>(() =>
    sumarDias(estado.config.fechaOperativa, 10)
  );
  const [reglaTipoAjuste, setReglaTipoAjuste] = useState<'recargo' | 'descuento'>('recargo');
  const [reglaPorcentaje, setReglaPorcentaje] = useState<number>(15);

  // Simulador rápido de cotización
  const [cotizTipoHab, setCotizTipoHab] = useState<TipoHabitacion>('Doble matrimonial');
  const [cotizFechaIngreso, setCotizFechaIngreso] = useState<string>(
    () => estado.config.fechaOperativa
  );

  // Nueva propiedad / unidades especiales
  const [nuevaPropNombre, setNuevaPropNombre] = useState('');
  const [nuevaPropTipo, setNuevaPropTipo] = useState<TipoPropiedad>(
    'Anexo / departamentos temporarios'
  );
  const [nuevaPropEstrellas, setNuevaPropEstrellas] = useState<CategoriaEstrellas>(3);
  const [confirmandoResetGlobal, setConfirmandoResetGlobal] = useState(false);

  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  const timerMensajeRef = useRef<number | null>(null);

  const mostrarMensajeTemporal = (texto: string, tipo: 'exito' | 'error' = 'exito') => {
    if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    setMensaje({ tipo, texto });
    timerMensajeRef.current = window.setTimeout(() => {
      setMensaje(null);
      timerMensajeRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    setNombreHotel(estado.config.nombre);
    setEstrellas(estado.config.estrellas);
    setDireccion(estado.config.direccionHotel);
    setZonaBarrio(estado.config.zonaBarrio);
    setTelefono(estado.config.telefonoHotel);
    setCorreo(estado.config.correoHotel);
    setSitioWebRedes(estado.config.sitioWebRedes);
    setCuitHotel(estado.config.cuitHotel);
    setPeriodo(estado.config.periodoFuncionamiento);
    setDetalleTemporada(estado.config.detalleTemporada || '');
    setReglaDesde(estado.config.fechaOperativa);
    setReglaHasta(sumarDias(estado.config.fechaOperativa, 10));
    setCotizFechaIngreso(estado.config.fechaOperativa);
  }, [estado.config]);

  useEffect(() => {
    return () => {
      if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    };
  }, []);

  const cantidadHabitaciones = estado.habitaciones.length;
  const cantidadPlazas = useMemo(
    () => estado.habitaciones.reduce((a, h) => a + h.capacidadMaxima, 0),
    [estado.habitaciones]
  );

  const guardarFichaCompleta = (recalcularTarifas: boolean) => {
    actualizarIdentidadHotel(nombreHotel, estrellas, recalcularTarifas);
    actualizarFichaEstablecimiento({
      direccionHotel: direccion.trim(),
      zonaBarrio: zonaBarrio.trim(),
      telefonoHotel: telefono.trim(),
      correoHotel: correo.trim(),
      sitioWebRedes: sitioWebRedes.trim(),
      cuitHotel: cuitHotel.trim(),
      periodoFuncionamiento: periodo,
      detalleTemporada: detalleTemporada.trim(),
    });
    mostrarMensajeTemporal(
      recalcularTarifas
        ? `Ficha guardada y tarifas recalculadas automáticamente para ${estrellas} ${
            estrellas === 1 ? 'estrella' : 'estrellas'
          }.`
        : 'Ficha de identidad y datos del establecimiento guardados correctamente.'
    );
  };

  const alternarServicio = (id: ServicioHotelId) => {
    actualizarFichaEstablecimiento({
      serviciosIncluidos: {
        ...estado.config.serviciosIncluidos,
        [id]: !estado.config.serviciosIncluidos[id],
      },
    });
  };

  const cantidadServiciosActivos = useMemo(
    () => CATALOGO_SERVICIOS_HOTEL.filter((s) => estado.config.serviciosIncluidos[s.id]).length,
    [estado.config.serviciosIncluidos]
  );

  const manejarCrearRegla = (e: React.FormEvent) => {
    e.preventDefault();
    const res = guardarReglaTarifa({
      nombre: reglaNombre,
      activa: true,
      condicion: reglaCondicion,
      umbralOcupacion:
        reglaCondicion === 'ocupacion_minima' || reglaCondicion === 'ocupacion_maxima'
          ? reglaUmbral
          : undefined,
      fechaDesde: reglaCondicion === 'temporada_fechas' ? reglaDesde : undefined,
      fechaHasta: reglaCondicion === 'temporada_fechas' ? reglaHasta : undefined,
      tipoAjuste: reglaTipoAjuste,
      porcentaje: reglaPorcentaje,
    });
    if (!res.ok) {
      mostrarMensajeTemporal(res.mensaje, 'error');
      return;
    }
    setReglaNombre('');
    mostrarMensajeTemporal(res.mensaje);
  };

  const simulacionCotizacion = useMemo(() => {
    const base = estado.config.tarifasPorTipo[cotizTipoHab];
    const salida = sumarDias(cotizFechaIngreso, 1);
    const oc = calcularOcupacionPorFecha(estado.habitaciones, estado.reservas, cotizFechaIngreso);
    const cotiz = cotizarTarifaParaRango(base, cotizFechaIngreso, salida);
    return { ocupacion: oc, cotiz };
  }, [
    estado.config.tarifasPorTipo,
    estado.habitaciones,
    estado.reservas,
    cotizTipoHab,
    cotizFechaIngreso,
    cotizarTarifaParaRango,
  ]);

  const resumenConsolidadoPropiedades = useMemo(() => {
    return propiedades.map((prop) => {
      const hoy = prop.estado.config.fechaOperativa;
      const oc = calcularOcupacionPorFecha(prop.estado.habitaciones, prop.estado.reservas, hoy);
      const llegadasHoy = prop.estado.reservas.filter(
        (r) => r.estado === 'Reservada' && r.fechaIngreso <= hoy
      ).length;
      const salidasHoy = prop.estado.reservas.filter(
        (r) => (r.estado === 'Alojado' || r.estado === 'Egreso del día') && r.fechaSalida <= hoy
      ).length;
      const sucias = prop.estado.habitaciones.filter(
        (h) => h.estado === 'Libre y sucia' || h.estado === 'En limpieza'
      ).length;
      return {
        id: prop.id,
        nombre: prop.estado.config.nombre,
        tipoPropiedad: prop.estado.config.tipoPropiedad,
        estrellas: prop.estado.config.estrellas,
        unidades: prop.estado.habitaciones.length,
        plazas: prop.estado.habitaciones.reduce((a, h) => a + h.capacidadMaxima, 0),
        ocupadas: oc.ocupadas,
        porcentaje: oc.porcentaje,
        llegadasHoy,
        salidasHoy,
        sucias,
      };
    });
  }, [propiedades]);

  const manejarCrearPropiedad = (e: React.FormEvent) => {
    e.preventDefault();
    const res = crearNuevaPropiedad({
      nombre: nuevaPropNombre,
      tipoPropiedad: nuevaPropTipo,
      estrellas: nuevaPropEstrellas,
    });
    if (!res.ok) {
      mostrarMensajeTemporal(res.mensaje, 'error');
      return;
    }
    setNuevaPropNombre('');
    mostrarMensajeTemporal(res.mensaje);
  };

  return (
    <div className="space-y-3 pb-10 lg:pb-4">
      {/* Cabecera compacta con subpestañas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Configuración del establecimiento, tarifas y propiedades
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Identidad comercial, gestión dinámica de ingresos y administración multi-propiedad local.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 w-full sm:w-auto dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setPestana('establecimiento')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              pestana === 'establecimiento'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Establecimiento y servicios
          </button>
          <button
            type="button"
            onClick={() => setPestana('tarifas')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              pestana === 'tarifas'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Tarifas y reglas ({estado.config.reglasTarifa.filter((r) => r.activa).length})
          </button>
          <button
            type="button"
            onClick={() => setPestana('propiedades')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              pestana === 'propiedades'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Propiedades ({propiedades.length})
          </button>
        </div>
      </div>

      {mensaje && (
        <div
          className={`rounded-md border px-3.5 py-2 text-xs font-medium ${
            mensaje.tipo === 'exito'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {mensaje.texto}
        </div>
      )}

      {pestana === 'establecimiento' && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3.5 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
                <Building className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                <span>Ficha de identidad del establecimiento y servicios</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {estado.config.tipoPropiedad} · Configurá nombre, estrellas, dirección, período de apertura y prestaciones.
              </p>
            </div>
            <div className="text-left sm:text-right text-xs">
              <span className="text-slate-500 dark:text-slate-400 block">Capacidad instalada</span>
              <strong className="font-mono-tabular text-sm text-slate-900 dark:text-slate-100">
                {cantidadHabitaciones} unidades · {cantidadPlazas} plazas
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nombre del establecimiento
              </label>
              <input
                type="text"
                value={nombreHotel}
                onChange={(e) => setNombreHotel(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Categoría (1 a 5 estrellas)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {([1, 2, 3, 4, 5] as CategoriaEstrellas[]).map((num) => {
                  const seleccionada = estrellas === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setEstrellas(num);
                        actualizarIdentidadHotel(nombreHotel, num, true);
                        mostrarMensajeTemporal(
                          `Categoría cambiada a ${num} ${
                            num === 1 ? 'estrella' : 'estrellas'
                          } con recálculo automático de tarifas y desayunos.`
                        );
                      }}
                      className={`flex min-h-[40px] sm:min-h-[36px] items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        seleccionada
                          ? 'border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span>{num}</span>
                      <Star
                        className={`h-3.5 w-3.5 ${
                          seleccionada ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Perfil actual: {describirCategoriaHotel(estrellas)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dirección
              </label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Zona / barrio
              </label>
              <input
                type="text"
                value={zonaBarrio}
                onChange={(e) => setZonaBarrio(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                CUIT del establecimiento
              </label>
              <input
                type="text"
                value={cuitHotel}
                onChange={(e) => setCuitHotel(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Teléfono
              </label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Correo electrónico
              </label>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Sitio web y redes sociales
              </label>
              <input
                type="text"
                value={sitioWebRedes}
                onChange={(e) => setSitioWebRedes(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Período de funcionamiento
              </label>
              <select
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value as PeriodoFuncionamiento)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Todo el año">Todo el año</option>
                <option value="Por temporada">Por temporada</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Detalle de apertura / temporada
              </label>
              <input
                type="text"
                value={detalleTemporada}
                onChange={(e) => setDetalleTemporada(e.target.value)}
                placeholder="Ej.: Abierto todo el año o Temporada diciembre a marzo y julio"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm sm:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Servicios incluidos */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Servicios y prestaciones incluidas ({cantidadServiciosActivos}/
              {CATALOGO_SERVICIOS_HOTEL.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {CATALOGO_SERVICIOS_HOTEL.map((serv) => {
                const activo = !!estado.config.serviciosIncluidos[serv.id];
                return (
                  <button
                    key={serv.id}
                    type="button"
                    onClick={() => alternarServicio(serv.id)}
                    className={`flex min-h-[40px] sm:min-h-[34px] items-center gap-2 rounded-md border px-3 py-1.5 text-left text-xs transition-colors ${
                      activo
                        ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100'
                        : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400'
                    }`}
                  >
                    {activo ? (
                      <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Square className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span>{serv.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => guardarFichaCompleta(false)}
              className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Guardar ficha del establecimiento</span>
            </button>
            <button
              type="button"
              onClick={() => guardarFichaCompleta(true)}
              className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recalcular tarifas y desayunos según {estrellas}★</span>
            </button>
          </div>
        </div>
      )}

      {pestana === 'tarifas' && (
        <div className="space-y-3">
          {/* Reglas de tarifas por ocupación o temporada (gestión de ingresos) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <TrendingUp className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                  <span>Reglas de tarifas por ocupación o temporada</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ajustan automáticamente la tarifa sugerida al crear reservas o recibir ventas de canales.
                </p>
              </div>

              <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {estado.config.reglasTarifa.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    No hay reglas tarifarias configuradas.
                  </p>
                ) : (
                  estado.config.reglasTarifa.map((regla) => {
                    let detalleCond = '';
                    if (regla.condicion === 'ocupacion_minima') {
                      detalleCond = `Ocupación de grilla >= ${regla.umbralOcupacion ?? 75}%`;
                    } else if (regla.condicion === 'ocupacion_maxima') {
                      detalleCond = `Ocupación de grilla <= ${regla.umbralOcupacion ?? 30}%`;
                    } else if (regla.condicion === 'temporada_fechas') {
                      detalleCond = `Del ${regla.fechaDesde || '-'} al ${regla.fechaHasta || '-'}`;
                    } else {
                      detalleCond = 'Ingresos de viernes o sábado';
                    }

                    return (
                      <div
                        key={regla.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold ${
                                regla.activa
                                  ? 'text-slate-900 dark:text-slate-100'
                                  : 'text-slate-400 line-through'
                              }`}
                            >
                              {regla.nombre}
                            </span>
                            <span
                              className={`font-mono-tabular font-bold ${
                                regla.tipoAjuste === 'recargo'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {regla.tipoAjuste === 'recargo' ? '+' : '-'}
                              {regla.porcentaje}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {detalleCond}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => alternarReglaTarifa(regla.id)}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                              regla.activa
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {regla.activa ? 'Activa' : 'Pausada'}
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminarReglaTarifa(regla.id)}
                            aria-label={`Eliminar regla ${regla.nombre}`}
                            className="rounded border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Simulador / cotizador rápido en vivo */}
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Cotizador rápido según ocupación y reglas activas
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Categoría
                    </label>
                    <select
                      value={cotizTipoHab}
                      onChange={(e) => setCotizTipoHab(e.target.value as TipoHabitacion)}
                      className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {TIPOS_HABITACION_ORDEN.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      Fecha de ingreso
                    </label>
                    <input
                      type="date"
                      value={cotizFechaIngreso}
                      onChange={(e) => setCotizFechaIngreso(e.target.value)}
                      className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex flex-col justify-end rounded border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Ocup. {simulacionCotizacion.ocupacion.porcentaje}% · Tarifa sugerida
                    </span>
                    <strong className="font-mono-tabular text-sm text-slate-900 dark:text-white">
                      {formatearMoneda(simulacionCotizacion.cotiz.tarifaFinal)}
                    </strong>
                  </div>
                </div>
                {simulacionCotizacion.cotiz.reglasAplicadas.length > 0 ? (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Base {formatearMoneda(simulacionCotizacion.cotiz.tarifaBase)} + ajustes:{' '}
                    {simulacionCotizacion.cotiz.reglasAplicadas
                      .map(
                        (r) =>
                          `${r.nombre} (${r.impactoPorcentaje > 0 ? '+' : ''}${r.impactoPorcentaje}%)`
                      )
                      .join(' · ')}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Para esta fecha aplica la tarifa base sin variaciones ({formatearMoneda(simulacionCotizacion.cotiz.tarifaBase)}).
                  </p>
                )}
              </div>
            </div>

            {/* Formulario alta de regla */}
            <form
              onSubmit={manejarCrearRegla}
              className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]"
            >
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Plus className="h-4 w-4" />
                <span>Nueva regla tarifaria</span>
              </h4>

              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Nombre de la regla *
                </label>
                <input
                  type="text"
                  value={reglaNombre}
                  onChange={(e) => setReglaNombre(e.target.value)}
                  required
                  placeholder="Ej.: Alta demanda fin de semana largo"
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Condición de aplicación
                </label>
                <select
                  value={reglaCondicion}
                  onChange={(e) => setReglaCondicion(e.target.value as CondicionReglaTarifa)}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="ocupacion_minima">Cuando ocupación de grilla sea igual o mayor a...</option>
                  <option value="ocupacion_maxima">Cuando ocupación de grilla sea menor o igual a...</option>
                  <option value="temporada_fechas">Rango de fechas de temporada / evento</option>
                  <option value="fin_de_semana">Ingresos de fin de semana (viernes o sábado)</option>
                </select>
              </div>

              {(reglaCondicion === 'ocupacion_minima' || reglaCondicion === 'ocupacion_maxima') && (
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Umbral de ocupación (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reglaUmbral}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setReglaUmbral(Number.isFinite(v) ? Math.max(0, Math.min(100, Math.trunc(v))) : 0);
                    }}
                    className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}

              {reglaCondicion === 'temporada_fechas' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Desde
                    </label>
                    <input
                      type="date"
                      value={reglaDesde}
                      onChange={(e) => setReglaDesde(e.target.value)}
                      className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Hasta
                    </label>
                    <input
                      type="date"
                      value={reglaHasta}
                      onChange={(e) => setReglaHasta(e.target.value)}
                      className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Tipo de ajuste
                  </label>
                  <select
                    value={reglaTipoAjuste}
                    onChange={(e) => setReglaTipoAjuste(e.target.value as 'recargo' | 'descuento')}
                    className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="recargo">Recargo (+%)</option>
                    <option value="descuento">Descuento (-%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Porcentaje (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={reglaPorcentaje}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setReglaPorcentaje(Number.isFinite(v) ? Math.max(1, Math.min(200, Math.trunc(v))) : 10);
                    }}
                    className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="flex min-h-[40px] sm:min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Guardar regla de tarifa</span>
              </button>
            </form>
          </div>

          {/* Desayunos detallados */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Coffee className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span>Modalidades de desayuno y tarifas por persona</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TIPOS_DESAYUNO_DETALLE.map((d) => (
                <div
                  key={d.tipo}
                  className="flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm text-slate-900 dark:text-slate-100">{d.tipo}</strong>
                      <span className="font-mono-tabular font-semibold text-amber-700 dark:text-amber-400">
                        {formatearMoneda(estado.config.tarifasDesayuno[d.tipo])}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                      {d.contenido}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {d.notaServicio}
                    </p>
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Tarifa ARS:</span>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={estado.config.tarifasDesayuno[d.tipo]}
                      onChange={(e) => {
                        const valor = Number(e.target.value);
                        actualizarTarifaDesayuno(
                          d.tipo as Exclude<TipoDesayuno, 'Sin desayuno'>,
                          Number.isFinite(valor) ? Math.max(0, valor) : 0
                        );
                      }}
                      className="h-9 sm:h-8 w-28 rounded-md border border-slate-300 bg-white px-2 text-right font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#0F172A]">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tarifas base por categoría de habitación
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Podés ajustar manualmente cada tarifa por noche si el hotel aplica acuerdos particulares.
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {TIPOS_HABITACION_ORDEN.map((tipo: TipoHabitacion) => (
                  <div
                    key={tipo}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{tipo}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Capacidad máxima: {CAPACIDAD_POR_TIPO[tipo]} huésped(es)
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2">
                      <input
                        type="number"
                        min={1000}
                        step={1000}
                        value={estado.config.tarifasPorTipo[tipo]}
                        onChange={(e) => {
                          const valor = Number(e.target.value);
                          actualizarTarifaTipo(tipo, Number.isFinite(valor) ? Math.max(0, valor) : 0);
                        }}
                        className="h-9 sm:h-8 w-32 rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <span className="w-24 text-right font-mono-tabular text-slate-500 dark:text-slate-400">
                        {formatearMoneda(estado.config.tarifasPorTipo[tipo])}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#0F172A]">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Valores sugeridos para consumos y servicios adicionales
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Se actualizan automáticamente al cambiar las estrellas y sirven como referencia rápida en Cuentas y facturación.
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {RUBROS_ADICIONALES.map((rubro) => (
                  <div
                    key={rubro}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{rubro}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={estado.config.adicionalesSugeridos[rubro]}
                        onChange={(e) => {
                          const valor = Number(e.target.value);
                          actualizarAdicionalSugerido(rubro, Number.isFinite(valor) ? Math.max(0, valor) : 0);
                        }}
                        className="h-9 sm:h-8 w-32 rounded-md border border-slate-300 bg-white px-2.5 text-right font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <span className="w-24 text-right font-mono-tabular text-slate-500 dark:text-slate-400">
                        {formatearMoneda(estado.config.adicionalesSugeridos[rubro])}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {pestana === 'propiedades' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-8 space-y-3">
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Building2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                    <span>Resumen multi-propiedad y unidades especiales</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cada establecimiento administra su propia grilla, reservas, folios, caja, consumos y reglas de tarifa.
                  </p>
                </div>
                {!confirmandoResetGlobal ? (
                  <button
                    type="button"
                    onClick={() => setConfirmandoResetGlobal(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restablecer todas las propiedades</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs dark:border-rose-900/60 dark:bg-rose-950/40">
                    <span className="text-rose-800 dark:text-rose-200">¿Restablecer todas?</span>
                    <button
                      type="button"
                      onClick={() => {
                        resetearDatosPrueba(true);
                        setConfirmandoResetGlobal(false);
                        mostrarMensajeTemporal('Todas las propiedades fueron restauradas a sus datos iniciales.');
                      }}
                      className="rounded bg-rose-700 px-2.5 py-1 font-medium text-white"
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmandoResetGlobal(false)}
                      className="rounded px-2 py-1 text-slate-600 dark:text-slate-300"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {resumenConsolidadoPropiedades.map((prop) => {
                  const activa = prop.id === propiedadActivaId;
                  return (
                    <div
                      key={prop.id}
                      className={`rounded-lg border p-3.5 transition-colors ${
                        activa
                          ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {prop.nombre}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {prop.tipoPropiedad} · {prop.estrellas}★
                          </p>
                        </div>
                        {activa && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Activa</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border border-slate-200 bg-white p-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                        <div>
                          <span className="block text-[10px] text-slate-500">Ocupación</span>
                          <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
                            {prop.porcentaje}% ({prop.ocupadas}/{prop.unidades})
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-slate-500">Turnos hoy</span>
                          <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
                            +{prop.llegadasHoy} / -{prop.salidasHoy}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-slate-500">Limpieza</span>
                          <strong className="font-mono-tabular text-amber-700 dark:text-amber-400">
                            {prop.sucias} pend.
                          </strong>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {prop.plazas} plazas totales
                        </span>
                        {!activa ? (
                          <button
                            type="button"
                            onClick={() => {
                              cambiarPropiedadActiva(prop.id);
                              mostrarMensajeTemporal(`Trabajando ahora sobre "${prop.nombre}".`);
                            }}
                            className="min-h-[34px] rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                          >
                            Seleccionar propiedad
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              resetearDatosPrueba(false);
                              mostrarMensajeTemporal(`Datos de "${prop.nombre}" restaurados a valores iniciales.`);
                            }}
                            className="min-h-[34px] rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Resetear esta propiedad
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <form
            onSubmit={manejarCrearPropiedad}
            className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 h-fit dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Plus className="h-4 w-4" />
              <span>Agregar anexo o unidades especiales</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Creá otro establecimiento local con 6 unidades iniciales (departamentos, lofts o cabañas) y configuración independiente.
            </p>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Nombre del establecimiento *
              </label>
              <input
                type="text"
                value={nuevaPropNombre}
                onChange={(e) => setNuevaPropNombre(e.target.value)}
                required
                placeholder="Ej.: Cabañas del Lago"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Modalidad
              </label>
              <select
                value={nuevaPropTipo}
                onChange={(e) => setNuevaPropTipo(e.target.value as TipoPropiedad)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Anexo / departamentos temporarios">Anexo / departamentos temporarios</option>
                <option value="Unidades especiales">Unidades especiales</option>
                <option value="Hotel principal">Hotel adicional</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Categoría inicial (estrellas)
              </label>
              <select
                value={nuevaPropEstrellas}
                onChange={(e) => setNuevaPropEstrellas(Number(e.target.value) as CategoriaEstrellas)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={1}>1 estrella</option>
                <option value={2}>2 estrellas</option>
                <option value={3}>3 estrellas</option>
                <option value={4}>4 estrellas</option>
                <option value={5}>5 estrellas</option>
              </select>
            </div>

            <button
              type="submit"
              className="flex min-h-[42px] sm:min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Crear propiedad local</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
