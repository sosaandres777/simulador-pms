import React, { useMemo } from 'react';
import {
  BedDouble,
  CheckCircle2,
  LogIn,
  LogOut,
  Percent,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { EstadoHabitacion, ModuloActivo } from '../types/pms';

export interface NavegacionContextual {
  modulo: ModuloActivo;
  pestanaMovimientos?: 'llegadas' | 'salidas' | 'alojados';
  filtroEstadoHabitacion?: EstadoHabitacion | 'Todos';
}

interface ShiftKpiStripProps {
  moduloActivo: ModuloActivo;
  onNavegarContexto: (ctx: NavegacionContextual) => void;
}

export const ShiftKpiStrip: React.FC<ShiftKpiStripProps> = ({
  moduloActivo,
  onNavegarContexto,
}) => {
  const { estado } = usePms();
  const hoyOp = estado.config.fechaOperativa;

  const { llegadas, salidas, alojados } = useMemo(() => {
    let cntLlegadas = 0;
    let cntSalidas = 0;
    let cntAlojados = 0;
    for (const r of estado.reservas) {
      if (r.estado === 'Reservada' && r.fechaIngreso <= hoyOp) {
        cntLlegadas++;
      } else if (r.estado === 'Alojado' || r.estado === 'Egreso del día') {
        cntAlojados++;
        if (r.fechaSalida <= hoyOp) cntSalidas++;
      }
    }
    return { llegadas: cntLlegadas, salidas: cntSalidas, alojados: cntAlojados };
  }, [estado.reservas, hoyOp]);

  const { libresLimpias, libresSucias, fueraServicio, operativas, ocupadas, porcentajeOcupacion } =
    useMemo(() => {
      let limpias = 0;
      let sucias = 0;
      let bloqueo = 0;
      let habOcupadas = 0;
      for (const h of estado.habitaciones) {
        if (h.estado === 'Libre y limpia') limpias++;
        else if (h.estado === 'Libre y sucia' || h.estado === 'En limpieza') sucias++;
        else if (h.estado === 'Fuera de servicio') bloqueo++;
        else if (h.estado === 'Ocupada') habOcupadas++;
      }
      const habOperativas = estado.habitaciones.length - bloqueo;
      return {
        libresLimpias: limpias,
        libresSucias: sucias,
        fueraServicio: bloqueo,
        operativas: habOperativas,
        ocupadas: habOcupadas,
        porcentajeOcupacion:
          habOperativas > 0 ? Math.round((habOcupadas / habOperativas) * 100) : 0,
      };
    }, [estado.habitaciones]);

  const indicadores: {
    id: string;
    etiqueta: string;
    valor: string | number;
    detalle: string;
    icono: React.ReactNode;
    acentoValor: string;
    onClick: () => void;
  }[] = [
    {
      id: 'llegadas',
      etiqueta: 'Llegadas',
      valor: llegadas,
      detalle: 'Pendientes hoy',
      icono: <LogIn className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />,
      acentoValor: llegadas > 0 ? 'text-teal-700 dark:text-teal-300' : 'text-slate-900 dark:text-slate-100',
      onClick: () => onNavegarContexto({ modulo: 'movimientos', pestanaMovimientos: 'llegadas' }),
    },
    {
      id: 'salidas',
      etiqueta: 'Salidas',
      valor: salidas,
      detalle: 'Egresos del día',
      icono: <LogOut className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />,
      acentoValor: salidas > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-slate-100',
      onClick: () => onNavegarContexto({ modulo: 'movimientos', pestanaMovimientos: 'salidas' }),
    },
    {
      id: 'alojados',
      etiqueta: 'Alojados',
      valor: alojados,
      detalle: 'Estadías activas',
      icono: <BedDouble className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />,
      acentoValor: 'text-slate-900 dark:text-slate-100',
      onClick: () => onNavegarContexto({ modulo: 'movimientos', pestanaMovimientos: 'alojados' }),
    },
    {
      id: 'limpias',
      etiqueta: 'Libres y limpias',
      valor: libresLimpias,
      detalle: 'Listas p/ ingresar',
      icono: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />,
      acentoValor: 'text-emerald-700 dark:text-emerald-300',
      onClick: () => onNavegarContexto({ modulo: 'grilla', filtroEstadoHabitacion: 'Libre y limpia' }),
    },
    {
      id: 'sucias',
      etiqueta: 'Sucias / limpieza',
      valor: libresSucias,
      detalle: 'Aviso Gobernanta',
      icono: <Sparkles className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />,
      acentoValor: libresSucias > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-slate-100',
      onClick: () => onNavegarContexto({ modulo: 'limpieza', filtroEstadoHabitacion: 'Libre y sucia' }),
    },
    {
      id: 'mantenimiento',
      etiqueta: 'Fuera de servicio',
      valor: fueraServicio,
      detalle: 'Bloqueo técnico',
      icono: <Wrench className="h-3.5 w-3.5 text-rose-700 dark:text-rose-400" />,
      acentoValor: fueraServicio > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-slate-100',
      onClick: () => onNavegarContexto({ modulo: 'limpieza', filtroEstadoHabitacion: 'Fuera de servicio' }),
    },
    {
      id: 'ocupacion',
      etiqueta: 'Ocupación',
      valor: `${porcentajeOcupacion}%`,
      detalle: `${ocupadas}/${operativas} útiles`,
      icono: <Percent className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />,
      acentoValor: 'text-blue-700 dark:text-blue-300',
      onClick: () => onNavegarContexto({ modulo: 'auditoria' }),
    },
  ];

  return (
    <div
      className="border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 sm:px-4 dark:border-slate-800 dark:bg-[#0D1422]"
      aria-label="Indicadores operativos del turno"
    >
      <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0">
        {indicadores.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            title={`${item.etiqueta}: ${item.detalle} — Clic para abrir sección`}
            className={`group flex min-w-[130px] lg:min-w-0 flex-1 items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors min-h-[44px] lg:min-h-0 ${
              moduloActivo === 'auditoria' && item.id === 'ocupacion'
                ? 'border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30'
                : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700 dark:hover:bg-slate-800/80'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {item.icono}
                <span className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {item.etiqueta}
                </span>
              </div>
              <p className="hidden sm:block truncate text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                {item.detalle}
              </p>
            </div>
            <span className={`font-mono-tabular text-sm sm:text-base font-bold shrink-0 ${item.acentoValor}`}>
              {item.valor}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
