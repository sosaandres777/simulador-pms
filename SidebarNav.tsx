import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  CalendarRange,
  Globe,
  GraduationCap,
  Menu,
  Monitor,
  Moon,
  MoonStar,
  Receipt,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Store,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { CategoriaEstrellas, ModuloActivo, TemaAplicacion } from '../types/pms';
import { formatearFechaNumerica } from '../utils/dates';

interface SidebarNavProps {
  moduloActivo: ModuloActivo;
  onCambiarModulo: (modulo: ModuloActivo) => void;
  menuMovilAbierto: boolean;
  onCerrarMenuMovil: () => void;
  onAbrirMenuMovil: () => void;
}

interface NavItem {
  id: ModuloActivo;
  etiqueta: string;
  etiquetaCorta: string;
  grupo: 'operacion' | 'gestion';
  icono: React.ReactNode;
  contador?: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  moduloActivo,
  onCambiarModulo,
  menuMovilAbierto,
  onCerrarMenuMovil,
  onAbrirMenuMovil,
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
  const [confirmandoResetMovil, setConfirmandoResetMovil] = useState(false);

  const hoyOp = estado.config.fechaOperativa;

  const { llegadasHoy, salidasHoy } = useMemo(() => {
    let llegadas = 0;
    let salidas = 0;
    for (const r of estado.reservas) {
      if (r.estado === 'Reservada' && r.fechaIngreso <= hoyOp) llegadas++;
      else if ((r.estado === 'Alojado' || r.estado === 'Egreso del día') && r.fechaSalida <= hoyOp) {
        salidas++;
      }
    }
    return { llegadasHoy: llegadas, salidasHoy: salidas };
  }, [estado.reservas, hoyOp]);

  const habitacionesSucias = useMemo(
    () =>
      estado.habitaciones.filter(
        (h) =>
          h.estado === 'Libre y sucia' ||
          h.estado === 'En limpieza' ||
          h.estado === 'Fuera de servicio'
      ).length,
    [estado.habitaciones]
  );

  const solicitudesPendientes = useMemo(
    () => estado.solicitudesCanal.filter((s) => s.estado === 'Pendiente').length,
    [estado.solicitudesCanal]
  );

  const novedadesPendientes = useMemo(
    () => estado.novedades.filter((n) => !n.resuelta).length,
    [estado.novedades]
  );

  const items: NavItem[] = [
    {
      id: 'grilla',
      etiqueta: 'Grilla de disponibilidad',
      etiquetaCorta: 'Grilla',
      grupo: 'operacion',
      icono: <CalendarRange className="h-4 w-4" />,
    },
    {
      id: 'movimientos',
      etiqueta: 'Ingresos y egresos',
      etiquetaCorta: 'Movim.',
      grupo: 'operacion',
      icono: <ArrowLeftRight className="h-4 w-4" />,
      contador: llegadasHoy + salidasHoy || undefined,
    },
    {
      id: 'huespedes',
      etiqueta: 'Fichas de huéspedes',
      etiquetaCorta: 'Huésp.',
      grupo: 'operacion',
      icono: <Users className="h-4 w-4" />,
    },
    {
      id: 'limpieza',
      etiqueta: 'Limpieza y mantenimiento',
      etiquetaCorta: 'Limpieza',
      grupo: 'operacion',
      icono: <Sparkles className="h-4 w-4" />,
      contador: habitacionesSucias || undefined,
    },
    {
      id: 'cuentas',
      etiqueta: 'Cuentas y facturación',
      etiquetaCorta: 'Cuentas',
      grupo: 'operacion',
      icono: <Receipt className="h-4 w-4" />,
    },
    {
      id: 'puntoventa',
      etiqueta: 'Punto de venta',
      etiquetaCorta: 'Consumos',
      grupo: 'operacion',
      icono: <Store className="h-4 w-4" />,
    },
    {
      id: 'novedades',
      etiqueta: 'Libro de novedades',
      etiquetaCorta: 'Novedades',
      grupo: 'operacion',
      icono: <BookOpen className="h-4 w-4" />,
      contador: novedadesPendientes || undefined,
    },
    {
      id: 'canales',
      etiqueta: 'Canales de venta',
      etiquetaCorta: 'Canales',
      grupo: 'gestion',
      icono: <Globe className="h-4 w-4" />,
      contador: solicitudesPendientes || undefined,
    },
    {
      id: 'auditoria',
      etiqueta: 'Auditoría y reportes',
      etiquetaCorta: 'Reportes',
      grupo: 'gestion',
      icono: <MoonStar className="h-4 w-4" />,
    },
    {
      id: 'departamentos',
      etiqueta: 'Departamentos',
      etiquetaCorta: 'Áreas',
      grupo: 'gestion',
      icono: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'practica',
      etiqueta: 'Modo práctica',
      etiquetaCorta: 'Práctica',
      grupo: 'gestion',
      icono: <GraduationCap className="h-4 w-4" />,
    },
    {
      id: 'configuracion',
      etiqueta: 'Hotel y tarifas',
      etiquetaCorta: 'Hotel',
      grupo: 'gestion',
      icono: <Settings className="h-4 w-4" />,
    },
  ];

  const itemsOperacion = items.filter((i) => i.grupo === 'operacion');
  const itemsGestion = items.filter((i) => i.grupo === 'gestion');
  const accesosBarraInferior: ModuloActivo[] = ['grilla', 'movimientos', 'limpieza', 'cuentas'];

  const renderBoton = (item: NavItem, compacto: boolean) => {
    const activo = moduloActivo === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onCambiarModulo(item.id);
          if (!compacto) onCerrarMenuMovil();
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-md text-left font-medium transition-colors whitespace-nowrap ${
          compacto ? 'px-2.5 py-2 text-[13px]' : 'px-3.5 py-3 text-sm min-h-[46px]'
        } ${
          activo
            ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {item.icono}
          <span className="truncate">{item.etiqueta}</span>
        </span>
        {item.contador !== undefined && (
          <span
            className={`font-mono-tabular text-xs font-semibold shrink-0 ${
              activo ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.contador}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Barra lateral única en escritorio y tablet apaisada (lg+) con scroll propio completo */}
      <aside className="hidden lg:flex lg:sticky lg:top-13 lg:max-h-[calc(100dvh-3.25rem)] lg:w-[228px] shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A] p-2.5 scroll-tactil pb-10">
        <nav className="flex flex-col gap-3" aria-label="Módulos de recepción">
          <div>
            <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
              Operación diaria
            </p>
            <div className="flex flex-col gap-0.5">
              {itemsOperacion.map((item) => renderBoton(item, true))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
            <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
              Gestión y práctica
            </p>
            <div className="flex flex-col gap-0.5">
              {itemsGestion.map((item) => renderBoton(item, true))}
            </div>
          </div>
        </nav>
      </aside>

      {/* Cajón lateral táctil en móvil y tablet (< lg) con desplazamiento vertical completo */}
      {menuMovilAbierto && (
        <div
          className="fixed inset-0 z-[70] flex lg:hidden bg-slate-950/50 backdrop-blur-[1px] overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de módulos del sistema"
          onClick={onCerrarMenuMovil}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full max-h-[100dvh] w-[85%] max-w-xs flex-col overscroll-contain border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-slate-900 truncate dark:text-slate-50">
                  {estado.config.nombre}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Operativa {formatearFechaNumerica(hoyOp)} · {estado.config.estrellas}★
                </p>
              </div>
              <button
                type="button"
                onClick={onCerrarMenuMovil}
                aria-label="Cerrar menú"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 scroll-tactil p-3 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] space-y-3">
              <div>
                <p className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                  Operación diaria
                </p>
                <div className="space-y-1">
                  {itemsOperacion.map((item) => renderBoton(item, false))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                  Gestión y práctica
                </p>
                <div className="space-y-1">
                  {itemsGestion.map((item) => renderBoton(item, false))}
                </div>
              </div>

              {/* Solo visible cuando no está ya en la barra superior (< sm / < md) para evitar duplicados */}
              <div className="md:hidden border-t border-slate-200 pt-4 space-y-3 dark:border-slate-800">
                {propiedades.length > 1 && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                      Propiedad activa
                    </label>
                    <select
                      value={propiedadActivaId}
                      onChange={(e) => {
                        cambiarPropiedadActiva(e.target.value);
                        onCerrarMenuMovil();
                      }}
                      className="h-10 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {propiedades.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.estado.config.nombre} ({p.estado.habitaciones.length} unid.)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="sm:hidden">
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Categoría del hotel
                  </span>
                  <div className="flex items-center gap-1">
                    {([1, 2, 3, 4, 5] as CategoriaEstrellas[]).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => actualizarIdentidadHotel(estado.config.nombre, num, true)}
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            num <= estado.config.estrellas
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:hidden">
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    Tema visual
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { v: 'claro', l: 'Claro', i: <Sun className="h-3.5 w-3.5" /> },
                        { v: 'nocturno', l: 'Nocturno', i: <Moon className="h-3.5 w-3.5" /> },
                        { v: 'automatico', l: 'Auto', i: <Monitor className="h-3.5 w-3.5" /> },
                      ] as { v: TemaAplicacion; l: string; i: React.ReactNode }[]
                    ).map((t) => (
                      <button
                        key={t.v}
                        type="button"
                        onClick={() => cambiarTema(t.v)}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border text-xs font-medium ${
                          estado.config.tema === t.v
                            ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                            : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {t.i}
                        <span>{t.l}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {confirmandoResetMovil ? (
                  <div className="flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-900 dark:bg-rose-950/40">
                    <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
                      ¿Restaurar prueba?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          resetearDatosPrueba();
                          setConfirmandoResetMovil(false);
                          onCerrarMenuMovil();
                        }}
                        className="rounded bg-rose-700 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Sí
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmandoResetMovil(false)}
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs"
                      >
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmandoResetMovil(true)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Resetear datos de prueba</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barra inferior rápida única en móvil y tablet (< lg) */}
      <nav
        aria-label="Accesos rápidos de recepción"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-200 bg-white pb-safe dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <div className="grid grid-cols-4 h-14">
          {accesosBarraInferior.map((id) => {
            const item = items.find((i) => i.id === id)!;
            const activo = moduloActivo === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onCambiarModulo(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  activo
                    ? 'text-slate-900 dark:text-blue-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  {item.icono}
                  {item.contador !== undefined && (
                    <span className="absolute -right-2.5 -top-1.5 font-mono-tabular text-[10px] font-bold text-amber-700 dark:text-amber-400">
                      {item.contador}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full px-1">{item.etiquetaCorta}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
