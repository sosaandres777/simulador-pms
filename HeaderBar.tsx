import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  Menu,
  Monitor,
  Moon,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { CategoriaEstrellas, Habitacion, Huesped, Reserva, TemaAplicacion } from '../types/pms';
import {
  formatearFechaCorta,
  formatearFechaNumerica,
  formatearHoraActual,
  obtenerFechaHoyDispositivo,
} from '../utils/dates';
import { calcularOcupacionPorFecha } from '../utils/pricing';

interface HeaderBarProps {
  onSeleccionarReservaBusqueda: (reserva: Reserva) => void;
  onSeleccionarHuespedBusqueda: (huespedId: string) => void;
  onSeleccionarHabitacionBusqueda: () => void;
  onAbrirMenu: () => void;
}

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Reloj aislado para evitar re-renderizados cada segundo en el buscador global
const RelojEnVivo: React.FC<{ fechaOperativa: string }> = React.memo(({ fechaOperativa }) => {
  const [horaActual, setHoraActual] = useState<string>(() => formatearHoraActual());
  const [fechaDispositivo, setFechaDispositivo] = useState<string>(() =>
    obtenerFechaHoyDispositivo()
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setHoraActual(formatearHoraActual());
      setFechaDispositivo(obtenerFechaHoyDispositivo());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const fechasDifieren = fechaOperativa !== fechaDispositivo;

  return (
    <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-slate-800 dark:bg-slate-900">
      <CalendarClock className="hidden sm:block h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
      <div className="hidden xl:flex items-center gap-2 whitespace-nowrap">
        <span className="text-slate-600 dark:text-slate-300">
          Disp.:{' '}
          <strong className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-100">
            {formatearFechaNumerica(fechaDispositivo)}
          </strong>
        </span>
        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>
        <span className="text-slate-600 dark:text-slate-300">
          Operativa:{' '}
          <strong
            className={`font-semibold ${
              fechasDifieren
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatearFechaCorta(fechaOperativa)}
          </strong>
        </span>
      </div>
      <div className="flex xl:hidden items-center gap-1.5 whitespace-nowrap">
        <span
          className={`font-semibold ${
            fechasDifieren
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-slate-900 dark:text-slate-100'
          }`}
          title={`Dispositivo: ${formatearFechaNumerica(fechaDispositivo)}`}
        >
          Op. {formatearFechaNumerica(fechaOperativa)}
        </span>
      </div>
      <span
        className="font-mono-tabular border-l border-slate-200 pl-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:text-slate-50"
        title="Reloj en vivo"
      >
        {horaActual}
      </span>
    </div>
  );
});

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onSeleccionarReservaBusqueda,
  onSeleccionarHuespedBusqueda,
  onSeleccionarHabitacionBusqueda,
  onAbrirMenu,
}) => {
  const {
    estado,
    propiedades,
    propiedadActivaId,
    cambiarPropiedadActiva,
    actualizarIdentidadHotel,
    cambiarTema,
    resetearDatosPrueba,
  } = usePms();

  const [editandoNombre, setEditandoNombre] = useState(false);
  const [nombreTemporal, setNombreTemporal] = useState(estado.config.nombre);
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [avisoTarifa, setAvisoTarifa] = useState<string | null>(null);
  const [selectorPropiedadAbierto, setSelectorPropiedadAbierto] = useState(false);

  const [consultaBusqueda, setConsultaBusqueda] = useState('');
  const [busquedaActiva, setBusquedaActiva] = useState(false);
  const [busquedaMovilAbierta, setBusquedaMovilAbierta] = useState(false);
  const buscadorRef = useRef<HTMLDivElement>(null);
  const selectorPropRef = useRef<HTMLDivElement>(null);
  const timerAvisoRef = useRef<number | null>(null);

  useEffect(() => {
    setNombreTemporal(estado.config.nombre);
  }, [estado.config.nombre]);

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    };
  }, []);

  useEffect(() => {
    const cerrarAlClicFuera = (e: PointerEvent) => {
      if (buscadorRef.current && !buscadorRef.current.contains(e.target as Node)) {
        setBusquedaActiva(false);
      }
      if (selectorPropRef.current && !selectorPropRef.current.contains(e.target as Node)) {
        setSelectorPropiedadAbierto(false);
      }
    };
    document.addEventListener('pointerdown', cerrarAlClicFuera);
    return () => document.removeEventListener('pointerdown', cerrarAlClicFuera);
  }, []);

  const resumenPropiedades = useMemo(
    () =>
      propiedades.map((p) => {
        const oc = calcularOcupacionPorFecha(
          p.estado.habitaciones,
          p.estado.reservas,
          p.estado.config.fechaOperativa
        );
        return {
          id: p.id,
          nombre: p.estado.config.nombre,
          tipoPropiedad: p.estado.config.tipoPropiedad,
          estrellas: p.estado.config.estrellas,
          unidades: p.estado.habitaciones.length,
          ocupadas: oc.ocupadas,
          porcentaje: oc.porcentaje,
        };
      }),
    [propiedades]
  );

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );

  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );

  const resultadosBusqueda = useMemo(() => {
    const q = normalizarTexto(consultaBusqueda.trim());
    if (!q) {
      return {
        reservas: [] as Reserva[],
        huespedes: [] as Huesped[],
        habitaciones: [] as Habitacion[],
      };
    }

    const reservas = estado.reservas
      .filter((r) => {
        if (r.estado === 'Cancelada') return false;
        const h = mapaHuespedes.get(r.huespedId);
        const hab = mapaHabitaciones.get(r.habitacionId);
        const texto = normalizarTexto(
          `${r.codigo} ${h?.nombre || ''} ${h?.apellido || ''} ${h?.numeroDocumento || ''} ${
            hab?.numero || ''
          }`
        );
        return texto.includes(q);
      })
      .slice(0, 5);

    const huespedes = estado.huespedes
      .filter((h) =>
        normalizarTexto(`${h.nombre} ${h.apellido} ${h.numeroDocumento} ${h.correo}`).includes(q)
      )
      .slice(0, 4);

    const habitaciones = estado.habitaciones
      .filter((hab) => normalizarTexto(`${hab.numero} ${hab.tipo} ${hab.estado}`).includes(q))
      .slice(0, 4);

    return { reservas, huespedes, habitaciones };
  }, [consultaBusqueda, estado.reservas, estado.huespedes, estado.habitaciones, mapaHuespedes, mapaHabitaciones]);

  const hayResultados =
    resultadosBusqueda.reservas.length > 0 ||
    resultadosBusqueda.huespedes.length > 0 ||
    resultadosBusqueda.habitaciones.length > 0;

  const guardarNombre = () => {
    actualizarIdentidadHotel(nombreTemporal, estado.config.estrellas, false);
    setEditandoNombre(false);
  };

  const cambiarEstrellas = (nuevaCategoria: CategoriaEstrellas) => {
    if (nuevaCategoria === estado.config.estrellas) return;
    actualizarIdentidadHotel(estado.config.nombre, nuevaCategoria, true);
    if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    setAvisoTarifa(
      `Categoría actualizada a ${nuevaCategoria} ${
        nuevaCategoria === 1 ? 'estrella' : 'estrellas'
      }: tarifas base, desayunos y adicionales recalculados.`
    );
    timerAvisoRef.current = window.setTimeout(() => {
      setAvisoTarifa(null);
      timerAvisoRef.current = null;
    }, 5000);
  };

  const opcionesTema: { valor: TemaAplicacion; etiqueta: string; icono: React.ReactNode }[] = [
    { valor: 'claro', etiqueta: 'Claro', icono: <Sun className="h-3.5 w-3.5" /> },
    { valor: 'nocturno', etiqueta: 'Nocturno', icono: <Moon className="h-3.5 w-3.5" /> },
    { valor: 'automatico', etiqueta: 'Auto', icono: <Monitor className="h-3.5 w-3.5" /> },
  ];

  const seleccionarReserva = (r: Reserva) => {
    onSeleccionarReservaBusqueda(r);
    setBusquedaActiva(false);
    setBusquedaMovilAbierta(false);
  };

  const seleccionarHuesped = (id: string) => {
    onSeleccionarHuespedBusqueda(id);
    setBusquedaActiva(false);
    setBusquedaMovilAbierta(false);
  };

  const seleccionarHabitacion = () => {
    onSeleccionarHabitacionBusqueda();
    setBusquedaActiva(false);
    setBusquedaMovilAbierta(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
      <div className="flex h-13 items-center justify-between gap-2 px-3 sm:px-4">
        {/* Zona izquierda: botón de menú + nombre editable + estrellas */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onAbrirMenu}
            aria-label="Abrir menú de navegación"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Menu className="h-4 w-4" />
          </button>

          {editandoNombre ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                guardarNombre();
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                dir="ltr"
                value={nombreTemporal}
                onChange={(e) => setNombreTemporal(e.target.value)}
                maxLength={48}
                autoFocus
                aria-label="Nombre del hotel"
                className="input-ltr w-40 sm:w-56 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 caret-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50 dark:caret-white"
              />
              <button
                type="submit"
                title="Guardar nombre"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-blue-600"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Cancelar"
                onClick={() => {
                  setNombreTemporal(estado.config.nombre);
                  setEditandoNombre(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-900 truncate max-w-[165px] sm:max-w-[230px] xl:max-w-[280px] dark:text-slate-50">
                {estado.config.nombre}
              </h1>
              <button
                type="button"
                onClick={() => setEditandoNombre(true)}
                title="Editar nombre del hotel"
                className="hidden sm:flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          )}

          <div
            className="hidden sm:flex items-center gap-0.5 border-l border-slate-200 pl-2.5 dark:border-slate-800"
            role="group"
            aria-label="Categoría del hotel en estrellas"
          >
            {([1, 2, 3, 4, 5] as CategoriaEstrellas[]).map((num) => {
              const activa = num <= estado.config.estrellas;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => cambiarEstrellas(num)}
                  title={`${num} ${num === 1 ? 'estrella' : 'estrellas'} · Recalcular tarifas`}
                  className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      activa
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Selector multi-propiedad / unidades especiales */}
          <div ref={selectorPropRef} className="relative hidden md:block border-l border-slate-200 pl-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectorPropiedadAbierto((v) => !v)}
              aria-expanded={selectorPropiedadAbierto}
              title="Cambiar propiedad o unidad especial activa"
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Building2 className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
              <span className="hidden xl:inline max-w-[115px] truncate">
                {estado.config.tipoPropiedad === 'Hotel principal' ? 'Principal' : 'Anexo / Deptos.'}
              </span>
              <span className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                ({propiedades.length})
              </span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {selectorPropiedadAbierto && (
              <div className="absolute left-0 top-full z-[80] mt-1.5 w-72 max-h-[min(24rem,calc(100dvh-4.5rem))] scroll-tactil rounded-lg border border-slate-200 bg-white p-1.5 pb-2 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <p className="px-2 py-1 text-[10px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                  Propiedades y anexos locales ({propiedades.length})
                </p>
                <div className="space-y-1">
                  {resumenPropiedades.map((prop) => {
                    const activa = prop.id === propiedadActivaId;
                    return (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          cambiarPropiedadActiva(prop.id);
                          setSelectorPropiedadAbierto(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                          activa
                            ? 'bg-slate-900 text-white dark:bg-blue-600'
                            : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{prop.nombre}</p>
                          <p
                            className={`text-[10px] truncate ${
                              activa ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {prop.tipoPropiedad} · {prop.unidades} unid. · {prop.estrellas}★
                          </p>
                        </div>
                        <span
                          className={`font-mono-tabular text-[11px] font-bold shrink-0 ${
                            activa ? 'text-white' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {prop.porcentaje}%
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 border-t border-slate-100 px-2 pt-1.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Para crear anexos o ver el consolidado ingresá a Hotel y tarifas → Propiedades.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Zona central: buscador global LTR estándar con alto contraste (escritorio y tablet) */}
        <div ref={buscadorRef} dir="ltr" className="relative hidden md:block flex-1 max-w-md mx-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              value={consultaBusqueda}
              onFocus={() => setBusquedaActiva(true)}
              onChange={(e) => {
                setConsultaBusqueda(e.target.value);
                setBusquedaActiva(true);
              }}
              placeholder="Buscar reserva, huésped, DNI o hab..."
              aria-label="Buscador global de recepción"
              className="input-ltr h-8.5 w-full rounded-md border border-slate-300 bg-white pl-8 pr-7 text-xs font-medium text-slate-900 caret-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 focus:outline-none dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50 dark:caret-white dark:placeholder:text-slate-400"
            />
            {consultaBusqueda && (
              <button
                type="button"
                onClick={() => setConsultaBusqueda('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {busquedaActiva && consultaBusqueda.trim() !== '' && (
            <div
              role="listbox"
              aria-label="Resultados de búsqueda"
              dir="ltr"
              className="absolute left-0 top-full z-[80] mt-1.5 w-full min-w-[320px] max-w-[90vw] max-h-[min(22rem,calc(100dvh-5rem))] scroll-tactil rounded-lg border border-slate-300 bg-white pb-2 text-slate-900 shadow-2xl dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
            >
              {!hayResultados ? (
                <div className="p-4 text-center text-xs font-medium text-slate-600 dark:text-slate-300">
                  Sin coincidencias para "{consultaBusqueda}".
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
                  {resultadosBusqueda.reservas.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                        Reservas y estadías
                      </p>
                      {resultadosBusqueda.reservas.map((r) => {
                        const h = mapaHuespedes.get(r.huespedId);
                        const hab = mapaHabitaciones.get(r.habitacionId);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => seleccionarReserva(r)}
                            className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">
                                {h ? `${h.apellido}, ${h.nombre}` : r.codigo}
                              </p>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                {r.codigo} · Hab. {hab?.numero} · {r.estado}
                              </p>
                            </div>
                            <span className="font-mono-tabular text-[11px] font-medium text-slate-700 dark:text-slate-300 shrink-0">
                              {r.fechaIngreso}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {resultadosBusqueda.huespedes.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                        Fichas de huéspedes
                      </p>
                      {resultadosBusqueda.huespedes.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => seleccionarHuesped(h.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                        >
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {h.apellido}, {h.nombre}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                            {h.tipoDocumento} {h.numeroDocumento}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {resultadosBusqueda.habitaciones.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                        Habitaciones
                      </p>
                      {resultadosBusqueda.habitaciones.map((hab) => (
                        <button
                          key={hab.id}
                          type="button"
                          onClick={seleccionarHabitacion}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                        >
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Hab. {hab.numero} · {hab.tipo}
                          </span>
                          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                            {hab.estado}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zona derecha: lupa móvil, fechas/reloj aislado, tema y reseteo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setBusquedaMovilAbierta((v) => !v)}
            aria-label="Abrir buscador"
            aria-expanded={busquedaMovilAbierta}
            className={`flex md:hidden h-10 w-10 items-center justify-center rounded-md border transition-colors ${
              busquedaMovilAbierta
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <RelojEnVivo fechaOperativa={estado.config.fechaOperativa} />

          {/* Selector de tema (desktop/tablet sm+) */}
          <div
            className="hidden sm:flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            role="group"
            aria-label="Selector de tema"
          >
            {opcionesTema.map((op) => {
              const seleccionado = estado.config.tema === op.valor;
              return (
                <button
                  key={op.valor}
                  type="button"
                  onClick={() => cambiarTema(op.valor)}
                  title={
                    op.valor === 'automatico'
                      ? 'Modo Automático según la hora (19:00 a 07:00 nocturno)'
                      : `Modo ${op.etiqueta}`
                  }
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    seleccionado
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {op.icono}
                  <span className="hidden lg:inline">{op.etiqueta}</span>
                </button>
              );
            })}
          </div>

          {/* Resetear datos (desktop/tablet md+) */}
          <div className="hidden md:block">
            {confirmandoReset ? (
              <div className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-900/60 dark:bg-rose-950/40">
                <span className="text-[11px] font-medium text-rose-800 dark:text-rose-200 whitespace-nowrap">
                  ¿Restaurar?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetearDatosPrueba();
                    setConfirmandoReset(false);
                  }}
                  className="rounded bg-rose-700 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-rose-800"
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmandoReset(false)}
                  className="rounded px-1.5 py-0.5 text-[11px] text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmandoReset(true)}
                title="Resetear datos de prueba"
                className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Resetear datos de prueba</span>
                <span className="xl:hidden">Resetear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Buscador móvil desplegable bajo la barra con LTR forzado y alto contraste */}
      {busquedaMovilAbierta && (
        <div
          dir="ltr"
          className="md:hidden border-t border-slate-200 bg-white px-3 py-2.5 shadow-lg dark:border-slate-700 dark:bg-[#0F172A]"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              value={consultaBusqueda}
              autoFocus
              onChange={(e) => setConsultaBusqueda(e.target.value)}
              placeholder="Buscar huésped, reserva, DNI o habitación..."
              aria-label="Buscador móvil"
              className="input-ltr h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-9 text-sm font-medium text-slate-900 caret-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50 dark:caret-white dark:placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => {
                setConsultaBusqueda('');
                setBusquedaMovilAbierta(false);
              }}
              aria-label="Cerrar buscador"
              className="absolute right-2 top-2 p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {consultaBusqueda.trim() !== '' && (
            <div className="mt-2 max-h-[calc(100dvh-10rem)] scroll-tactil rounded-md border border-slate-300 bg-white pb-2 text-slate-900 divide-y divide-slate-200 shadow-lg dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50 dark:divide-slate-700 text-xs">
              {!hayResultados ? (
                <p className="p-3 text-center text-slate-600 dark:text-slate-300">
                  Sin coincidencias para "{consultaBusqueda}".
                </p>
              ) : (
                <>
                  {resultadosBusqueda.reservas.map((r) => {
                    const h = mapaHuespedes.get(r.huespedId);
                    const hab = mapaHabitaciones.get(r.habitacionId);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => seleccionarReserva(r)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left min-h-[44px] text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="truncate">
                          <strong className="text-slate-900 dark:text-white">
                            {h ? `${h.apellido}, ${h.nombre}` : r.codigo}
                          </strong>{' '}
                          <span className="text-slate-600 dark:text-slate-300">
                            · Hab. {hab?.numero}
                          </span>
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 shrink-0">
                          {r.estado}
                        </span>
                      </button>
                    );
                  })}
                  {resultadosBusqueda.huespedes.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => seleccionarHuesped(h.id)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left min-h-[44px] text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {h.apellido}, {h.nombre}
                      </span>
                      <span className="font-mono-tabular text-slate-600 dark:text-slate-300 shrink-0">
                        {h.numeroDocumento}
                      </span>
                    </button>
                  ))}
                  {resultadosBusqueda.habitaciones.map((hab) => (
                    <button
                      key={hab.id}
                      type="button"
                      onClick={seleccionarHabitacion}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left min-h-[44px] text-slate-900 hover:bg-slate-100 dark:text-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        Hab. {hab.numero} · {hab.tipo}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300 shrink-0">
                        {hab.estado}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {avisoTarifa && (
        <div className="flex items-center justify-between border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <span>{avisoTarifa}</span>
          <button
            type="button"
            onClick={() => setAvisoTarifa(null)}
            className="ml-3 font-medium underline"
          >
            Cerrar
          </button>
        </div>
      )}
    </header>
  );
};
