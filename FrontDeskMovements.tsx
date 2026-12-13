import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LogIn, LogOut, Plus, UserCheck, X } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { Reserva } from '../types/pms';
import { formatearFechaLarga, formatearMoneda } from '../utils/dates';
import { CheckInModal, CheckOutModal } from './CheckInOutModal';

interface FrontDeskMovementsProps {
  onIrACuentaReserva: (reservaId: string) => void;
  pestanaInicial?: 'llegadas' | 'salidas' | 'alojados';
}

export const FrontDeskMovements: React.FC<FrontDeskMovementsProps> = ({
  onIrACuentaReserva,
  pestanaInicial,
}) => {
  const { estado, marcarNoPresentado } = usePms();
  const [pestana, setPestana] = useState<'llegadas' | 'salidas' | 'alojados'>(
    pestanaInicial || 'llegadas'
  );
  const [modalIngreso, setModalIngreso] = useState<{
    reserva?: Reserva;
    modoSinReserva?: boolean;
    soloReserva?: boolean;
  } | null>(null);
  const [modalEgreso, setModalEgreso] = useState<Reserva | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const timerAvisoRef = useRef<number | null>(null);

  const mostrarAviso = (texto: string) => {
    if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    setAviso(texto);
    timerAvisoRef.current = window.setTimeout(() => {
      setAviso(null);
      timerAvisoRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    };
  }, []);

  useEffect(() => {
    if (pestanaInicial) {
      setPestana(pestanaInicial);
    }
  }, [pestanaInicial]);

  const hoyOp = estado.config.fechaOperativa;

  const { llegadasPendientes, salidasDelDia, huespedesAlojados } = useMemo(() => {
    const llegadas: Reserva[] = [];
    const salidas: Reserva[] = [];
    const alojados: Reserva[] = [];

    for (const r of estado.reservas) {
      if (r.estado === 'Reservada' && r.fechaIngreso <= hoyOp) {
        llegadas.push(r);
      } else if (r.estado === 'Alojado' || r.estado === 'Egreso del día') {
        alojados.push(r);
        if (r.fechaSalida <= hoyOp) {
          salidas.push(r);
        }
      }
    }
    return { llegadasPendientes: llegadas, salidasDelDia: salidas, huespedesAlojados: alojados };
  }, [estado.reservas, hoyOp]);

  const listaActiva =
    pestana === 'llegadas'
      ? llegadasPendientes
      : pestana === 'salidas'
      ? salidasDelDia
      : huespedesAlojados;

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );
  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );
  const saldosPorReserva = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of estado.cargos) {
      mapa.set(c.reservaId, (mapa.get(c.reservaId) || 0) + c.total);
    }
    for (const p of estado.pagos) {
      mapa.set(p.reservaId, (mapa.get(p.reservaId) || 0) - p.monto);
    }
    return mapa;
  }, [estado.cargos, estado.pagos]);

  return (
    <div className="space-y-3">
      {/* Cabecera compacta de consola */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Ingresos y egresos del día
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fecha operativa: {formatearFechaLarga(hoyOp)} · Gestión de mostrador
          </p>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2">
          <button
            type="button"
            onClick={() => setModalIngreso({ soloReserva: true })}
            className="flex min-h-[42px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva reserva</span>
          </button>
          <button
            type="button"
            onClick={() => setModalIngreso({ modoSinReserva: true, soloReserva: false })}
            className="flex min-h-[42px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Ingreso sin reserva</span>
          </button>
        </div>
      </div>

      {aviso && (
        <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Tabs segmentados táctiles */}
      <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setPestana('llegadas')}
          className={`min-h-[40px] sm:min-h-[32px] rounded px-2.5 sm:px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
            pestana === 'llegadas'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          Llegadas ({llegadasPendientes.length})
        </button>
        <button
          type="button"
          onClick={() => setPestana('salidas')}
          className={`min-h-[40px] sm:min-h-[32px] rounded px-2.5 sm:px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
            pestana === 'salidas'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          Salidas ({salidasDelDia.length})
        </button>
        <button
          type="button"
          onClick={() => setPestana('alojados')}
          className={`min-h-[40px] sm:min-h-[32px] rounded px-2.5 sm:px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
            pestana === 'alojados'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          Alojados ({huespedesAlojados.length})
        </button>
      </div>

      {/* Vista móvil/tablet: filas cómodas de 1 columna sin recorte */}
      <div className="md:hidden space-y-2">
        {listaActiva.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-400">
            No hay movimientos registrados en esta sección para la fecha operativa actual.
          </div>
        ) : (
          listaActiva.map((res) => {
            const huesped = mapaHuespedes.get(res.huespedId);
            const hab = mapaHabitaciones.get(res.habitacionId);
            const saldo = saldosPorReserva.get(res.id) || 0;

            return (
              <div
                key={res.id}
                className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {huesped ? `${huesped.apellido}, ${huesped.nombre}` : res.codigo}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="font-mono-tabular font-medium text-slate-700 dark:text-slate-300">
                        Hab. {hab?.numero}
                      </span>{' '}
                      · {hab?.tipo} · {res.codigo}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {res.fechaIngreso} → {res.fechaSalida} · {res.origen}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-100 block">
                      {formatearMoneda(saldo)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {res.estado}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onIrACuentaReserva(res.id)}
                    className="flex min-h-[42px] flex-1 items-center justify-center rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Cuenta
                  </button>
                  {res.estado === 'Reservada' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const r = marcarNoPresentado(res.id);
                          mostrarAviso(r.mensaje);
                        }}
                        className="flex min-h-[42px] flex-1 items-center justify-center rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        No presentado
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalIngreso({ reserva: res, soloReserva: false })}
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white dark:bg-blue-600"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>Ingresar</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalEgreso(res)}
                      className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-md bg-amber-700 px-3 text-xs font-semibold text-white"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Egresar</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Vista escritorio: tabla de alta densidad operativa */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        {listaActiva.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No hay movimientos registrados en esta sección para la fecha operativa actual.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Código</th>
                <th className="px-3 py-2.5 font-semibold">Huésped</th>
                <th className="px-3 py-2.5 font-semibold">Habitación</th>
                <th className="px-3 py-2.5 font-semibold">Estadía</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 font-semibold">Origen</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
                <th className="px-3 py-2.5 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {listaActiva.map((res) => {
                const huesped = mapaHuespedes.get(res.huespedId);
                const hab = mapaHabitaciones.get(res.habitacionId);
                const saldo = saldosPorReserva.get(res.id) || 0;

                return (
                  <tr
                    key={res.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3 py-2 font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      {res.codigo}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {huesped ? `${huesped.apellido}, ${huesped.nombre}` : 'Sin datos'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {huesped ? `${huesped.tipoDocumento} ${huesped.numeroDocumento}` : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        Hab. {hab?.numero}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {hab?.tipo} · {hab?.estado}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono-tabular text-slate-700 dark:text-slate-300">
                      {res.fechaIngreso} → {res.fechaSalida}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      {res.estado}
                    </td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{res.origen}</td>
                    <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      {formatearMoneda(saldo)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onIrACuentaReserva(res.id)}
                          className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Cuenta
                        </button>
                        {res.estado === 'Reservada' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const r = marcarNoPresentado(res.id);
                                mostrarAviso(r.mensaje);
                              }}
                              className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                            >
                              No presentado
                            </button>
                            <button
                              type="button"
                              onClick={() => setModalIngreso({ reserva: res, soloReserva: false })}
                              className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                            >
                              <LogIn className="h-3 w-3" />
                              <span>Ingresar</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setModalEgreso(res)}
                            className="inline-flex items-center gap-1 rounded bg-amber-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-amber-800"
                          >
                            <LogOut className="h-3 w-3" />
                            <span>Egresar</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {modalIngreso && (
        <CheckInModal
          reservaInicial={modalIngreso.reserva}
          modoSinReserva={modalIngreso.modoSinReserva}
          soloReserva={modalIngreso.soloReserva}
          onCerrar={() => setModalIngreso(null)}
          onExito={(msg) => mostrarAviso(msg)}
        />
      )}

      {modalEgreso && (
        <CheckOutModal
          reserva={modalEgreso}
          onCerrar={() => setModalEgreso(null)}
          onExito={(msg) => mostrarAviso(msg)}
        />
      )}
    </div>
  );
};
