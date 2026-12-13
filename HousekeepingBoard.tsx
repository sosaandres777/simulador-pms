import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Sparkles, Wrench } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { EstadoHabitacion, Reserva } from '../types/pms';

const ESTADOS_LIMPIEZA: EstadoHabitacion[] = [
  'Libre y limpia',
  'Libre y sucia',
  'En limpieza',
  'Ocupada',
  'Fuera de servicio',
];

interface HousekeepingBoardProps {
  filtroEstadoInicial?: EstadoHabitacion | 'Todos';
}

export const HousekeepingBoard: React.FC<HousekeepingBoardProps> = ({ filtroEstadoInicial }) => {
  const { estado, actualizarEstadoHabitacion } = usePms();
  const [filtroEstado, setFiltroEstado] = useState<EstadoHabitacion | 'Todos'>(
    filtroEstadoInicial || 'Todos'
  );
  const [editandoMantenimientoId, setEditandoMantenimientoId] = useState<string | null>(null);
  const [notaTemporal, setNotaTemporal] = useState('');

  useEffect(() => {
    if (filtroEstadoInicial) {
      setFiltroEstado(filtroEstadoInicial);
    }
  }, [filtroEstadoInicial]);

  const conteos = useMemo(() => {
    const acc: Record<EstadoHabitacion, number> = {
      'Libre y limpia': 0,
      'Libre y sucia': 0,
      'En limpieza': 0,
      Ocupada: 0,
      'Fuera de servicio': 0,
    };
    for (const h of estado.habitaciones) {
      acc[h.estado] += 1;
    }
    return acc;
  }, [estado.habitaciones]);

  const habitacionesFiltradas = useMemo(
    () =>
      filtroEstado === 'Todos'
        ? estado.habitaciones
        : estado.habitaciones.filter((h) => h.estado === filtroEstado),
    [estado.habitaciones, filtroEstado]
  );

  const avisosLimpiezaRecientes = useMemo(
    () =>
      estado.novedades.filter(
        (n) => (n.categoria === 'Limpieza' || n.categoria === 'Mantenimiento') && !n.resuelta
      ),
    [estado.novedades]
  );

  const estanciaPorHabitacion = useMemo(() => {
    const mapa = new Map<string, Reserva>();
    for (const r of estado.reservas) {
      if (r.estado === 'Alojado' || r.estado === 'Egreso del día') {
        mapa.set(r.habitacionId, r);
      }
    }
    return mapa;
  }, [estado.reservas]);

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Tablero de limpieza y mantenimiento
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sincronizado en tiempo real con la grilla de disponibilidad y Gobernanta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {ESTADOS_LIMPIEZA.map((est) => (
            <button
              key={est}
              type="button"
              onClick={() => setFiltroEstado((prev) => (prev === est ? 'Todos' : est))}
              className={`min-h-[38px] sm:min-h-[30px] rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filtroEstado === est
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {est} ({conteos[est]})
            </button>
          ))}
        </div>
      </div>

      {avisosLimpiezaRecientes.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-950 dark:text-amber-200 mb-1">
            <Sparkles className="h-3.5 w-3.5" />
            Avisos activos para Gobernanta y Mantenimiento ({avisosLimpiezaRecientes.length})
          </h3>
          <ul className="space-y-0.5 text-xs text-amber-900 dark:text-amber-100">
            {avisosLimpiezaRecientes.map((n) => (
              <li key={n.id}>
                <span className="font-mono-tabular font-semibold">{n.fechaHora}</span> ·{' '}
                {n.mensaje}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {habitacionesFiltradas.map((hab) => {
          const estanciaActiva = estanciaPorHabitacion.get(hab.id);
          const huesped = estanciaActiva ? mapaHuespedes.get(estanciaActiva.huespedId) : null;

          return (
            <div
              key={hab.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0F172A]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-50">
                        Hab. {hab.numero}
                      </span>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {hab.tipo}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Piso {hab.piso} · {hab.camas}
                    </p>
                  </div>

                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                      hab.estado === 'Libre y limpia'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : hab.estado === 'Libre y sucia'
                        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                        : hab.estado === 'En limpieza'
                        ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-200'
                        : hab.estado === 'Fuera de servicio'
                        ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                        : 'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {hab.estado}
                  </span>
                </div>

                {huesped && estanciaActiva && (
                  <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                    Estadía activa:{' '}
                    <strong>
                      {huesped.nombre} {huesped.apellido}
                    </strong>{' '}
                    ({estanciaActiva.estado})
                  </p>
                )}

                {hab.notaMantenimiento && (
                  <div className="mt-2 rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                    <strong>Mantenimiento:</strong> {hab.notaMantenimiento}
                  </div>
                )}

                {hab.ultimaActualizacionLimpieza && (
                  <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                    Actualizado:{' '}
                    <span className="font-mono-tabular">{hab.ultimaActualizacionLimpieza}</span>
                  </p>
                )}
              </div>

              {editandoMantenimientoId === hab.id ? (
                <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                  <input
                    type="text"
                    value={notaTemporal}
                    onChange={(e) => setNotaTemporal(e.target.value)}
                    placeholder="Motivo de bloqueo técnico o reparación..."
                    className="h-9 w-full rounded border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditandoMantenimientoId(null)}
                      className="min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs text-slate-600 dark:text-slate-400"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        actualizarEstadoHabitacion(hab.id, 'Fuera de servicio', notaTemporal);
                        setEditandoMantenimientoId(null);
                      }}
                      className="min-h-[38px] sm:min-h-[30px] rounded bg-rose-700 px-3 text-xs font-medium text-white hover:bg-rose-800"
                    >
                      Confirmar bloqueo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  {hab.estado !== 'Ocupada' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => actualizarEstadoHabitacion(hab.id, 'Libre y limpia', '')}
                        className="inline-flex min-h-[40px] sm:min-h-[30px] items-center justify-center gap-1 rounded border border-slate-300 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        <span>Libre y limpia</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => actualizarEstadoHabitacion(hab.id, 'En limpieza')}
                        className="min-h-[40px] sm:min-h-[30px] rounded border border-slate-300 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        En limpieza
                      </button>
                      <button
                        type="button"
                        onClick={() => actualizarEstadoHabitacion(hab.id, 'Libre y sucia')}
                        className="min-h-[40px] sm:min-h-[30px] rounded border border-slate-300 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Libre y sucia
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotaTemporal(hab.notaMantenimiento || '');
                          setEditandoMantenimientoId(hab.id);
                        }}
                        className="inline-flex min-h-[40px] sm:min-h-[30px] items-center justify-center gap-1 rounded border border-rose-200 px-2.5 text-[11px] font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      >
                        <Wrench className="h-3 w-3" />
                        <span>Mantenimiento</span>
                      </button>
                    </>
                  ) : (
                    <span className="col-span-2 text-[11px] text-slate-500 dark:text-slate-400">
                      Se liberará automáticamente como "Libre y sucia" al egresar.
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
