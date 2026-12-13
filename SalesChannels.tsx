import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Globe, Plus, ShieldAlert, X } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { formatearMoneda } from '../utils/dates';
import { esTipoCompatibleConCapacidad } from '../utils/pricing';

const CANALES_RESUMEN = [
  'Booking',
  'Despegar',
  'Expedia',
  'Motor web propio',
  'Agencia corporativa',
] as const;

export const SalesChannels: React.FC = () => {
  const {
    estado,
    obtenerHabitacionesDisponiblesParaRango,
    procesarSolicitudCanal,
    rechazarSolicitudCanal,
    simularNuevaReservaCanal,
  } = usePms();

  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [seleccionHabitacion, setSeleccionHabitacion] = useState<Record<string, string>>({});
  const timerMensajeRef = useRef<number | null>(null);

  const mostrarMensaje = (ok: boolean, texto: string) => {
    if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    setMensaje({ ok, texto });
    timerMensajeRef.current = window.setTimeout(() => {
      setMensaje(null);
      timerMensajeRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    };
  }, []);

  const conteosPorCanal = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const r of estado.reservas) {
      if (r.estado !== 'Cancelada') {
        mapa[r.origen] = (mapa[r.origen] || 0) + 1;
      }
    }
    return mapa;
  }, [estado.reservas]);

  const disponibilidadSolicitudes = useMemo(() => {
    const mapa = new Map<
      string,
      { candidatasCompatibles: typeof estado.habitaciones; opcionDefault: string }
    >();
    for (const sol of estado.solicitudesCanal) {
      if (sol.estado !== 'Pendiente') continue;
      const disponibles = obtenerHabitacionesDisponiblesParaRango(
        sol.fechaIngreso,
        sol.fechaSalida
      );
      const candidatasCompatibles = disponibles.filter((h) =>
        esTipoCompatibleConCapacidad(h.tipo, sol.cantidadHuespedes)
      );
      const candidatasMismoTipo = candidatasCompatibles.filter((h) => h.tipo === sol.tipoHabitacion);
      const opcionDefault = candidatasMismoTipo[0]?.id || candidatasCompatibles[0]?.id || '';
      mapa.set(sol.id, { candidatasCompatibles, opcionDefault });
    }
    return mapa;
  }, [estado.solicitudesCanal, obtenerHabitacionesDisponiblesParaRango]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Canales de venta y control de cupos
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Simulación local de reservas entrantes desde portales externos. Valida inventario real en grilla para evitar sobreventa.
          </p>
        </div>

        <button
          type="button"
          onClick={simularNuevaReservaCanal}
          className="inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Simular entrada de reserva externa</span>
        </button>
      </div>

      {mensaje && (
        <div
          className={`flex items-center justify-between rounded-md border px-3.5 py-2 text-xs font-medium ${
            mensaje.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{mensaje.texto}</span>
          <button type="button" onClick={() => setMensaje(null)} className="p-1">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Cupo disponible actual por canal */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {CANALES_RESUMEN.map((canal) => {
          const confirmadas = conteosPorCanal[canal] || 0;
          return (
            <div
              key={canal}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Globe className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                <span className="truncate">{canal}</span>
              </div>
              <p className="mt-1.5 font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                {confirmadas}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Reservas activas / históricas
              </p>
            </div>
          );
        })}
      </div>

      {/* Cola de reservas entrantes */}
      <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="rounded-t-lg border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
          Bandeja de solicitudes entrantes ({estado.solicitudesCanal.length})
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {estado.solicitudesCanal.map((sol) => {
            const infoDisp = disponibilidadSolicitudes.get(sol.id);
            const candidatasCompatibles = infoDisp?.candidatasCompatibles || [];
            const hayDisponibilidad = candidatasCompatibles.length > 0;
            const opcionDefault = infoDisp?.opcionDefault || '';
            const elegidaGuardada = seleccionHabitacion[sol.id];
            const habElegidaId =
              elegidaGuardada && candidatasCompatibles.some((h) => h.id === elegidaGuardada)
                ? elegidaGuardada
                : opcionDefault;

            return (
              <div
                key={sol.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 sm:px-4 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {sol.canal}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {sol.codigoExterno}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        sol.estado === 'Pendiente'
                          ? 'text-amber-700 dark:text-amber-400'
                          : sol.estado === 'Confirmada'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {sol.estado}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {sol.apellidoHuesped}, {sol.nombreHuesped}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({sol.documento} · {sol.cantidadHuespedes} pers.)
                    </span>
                  </p>

                  <p className="text-slate-600 dark:text-slate-400">
                    Categoría solicitada: <strong>{sol.tipoHabitacion}</strong> ·{' '}
                    <span className="font-mono-tabular">
                      {sol.fechaIngreso} al {sol.fechaSalida}
                    </span>{' '}
                    · {formatearMoneda(sol.tarifaNoche)}/noche
                  </p>
                </div>

                {sol.estado === 'Pendiente' && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                    {hayDisponibilidad ? (
                      <>
                        <select
                          value={habElegidaId}
                          onChange={(e) =>
                            setSeleccionHabitacion({
                              ...seleccionHabitacion,
                              [sol.id]: e.target.value,
                            })
                          }
                          aria-label="Asignar habitación disponible"
                          className="h-10 sm:h-9 w-full sm:w-auto rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {candidatasCompatibles.map((h) => (
                            <option key={h.id} value={h.id}>
                              Hab. {h.numero} · {h.tipo} ({h.estado})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const r = procesarSolicitudCanal(sol.id, habElegidaId);
                            mostrarMensaje(r.ok, r.mensaje);
                          }}
                          className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Confirmar en grilla</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 text-rose-700 dark:text-rose-300">
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                        <span>Sin cupo libre para evitar sobreventa</span>
                        <button
                          type="button"
                          onClick={() => {
                            rechazarSolicitudCanal(sol.id);
                            mostrarMensaje(
                              false,
                              `Solicitud ${sol.codigoExterno} rechazada por falta de disponibilidad.`
                            );
                          }}
                          className="min-h-[40px] sm:min-h-[34px] rounded-md border border-rose-300 px-3 py-1.5 font-medium hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/40"
                        >
                          Rechazar sin cupo
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
