import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Coffee,
  CreditCard,
  History,
  KeyRound,
  LogIn,
  LogOut,
  MessageSquare,
  Receipt,
  XCircle,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { Reserva } from '../types/pms';
import { diferenciaDias, formatearFechaCorta, formatearMoneda, sumarDias } from '../utils/dates';
import { esTipoCompatibleConCapacidad } from '../utils/pricing';
import { GuestCommunicationPanel } from './GuestCommunicationPanel';
import { SideDrawer } from './SideDrawer';

interface ReservationDetailDrawerProps {
  reserva: Reserva | null;
  onCerrar: () => void;
  onIrACuentaReserva: (reservaId: string) => void;
  onAbrirIngreso: (reserva: Reserva) => void;
  onAbrirEgreso: (reserva: Reserva) => void;
  onFeedback: (tipo: 'exito' | 'error', texto: string) => void;
}

export const ReservationDetailDrawer: React.FC<ReservationDetailDrawerProps> = ({
  reserva,
  onCerrar,
  onIrACuentaReserva,
  onAbrirIngreso,
  onAbrirEgreso,
  onFeedback,
}) => {
  const {
    estado,
    validarMovimientoReserva,
    moverReserva,
    marcarNoPresentado,
    cancelarReserva,
  } = usePms();

  const [pestanaDrawer, setPestanaDrawer] = useState<'detalle' | 'mensajes'>('detalle');
  const [mostrandoCancelacion, setMostrandoCancelacion] = useState(false);
  const [motivoCancelacion, setMotivoCancelacion] = useState('');

  // Reubicación táctil directa (sin depender del mouse)
  const [mostrandoReubicacion, setMostrandoReubicacion] = useState(false);
  const [nuevaHabId, setNuevaHabId] = useState('');
  const [nuevaFechaIngreso, setNuevaFechaIngreso] = useState('');
  const [nuevaFechaSalida, setNuevaFechaSalida] = useState('');
  const [registrarNovedadReub, setRegistrarNovedadReub] = useState(true);

  const reservaActual = useMemo(
    () => (reserva ? estado.reservas.find((r) => r.id === reserva.id) || null : null),
    [reserva, estado.reservas]
  );

  const huesped = useMemo(
    () => (reservaActual ? estado.huespedes.find((h) => h.id === reservaActual.huespedId) : undefined),
    [reservaActual, estado.huespedes]
  );
  const hab = useMemo(
    () => (reservaActual ? estado.habitaciones.find((h) => h.id === reservaActual.habitacionId) : undefined),
    [reservaActual, estado.habitaciones]
  );
  const { totalCargos, totalPagos } = useMemo(() => {
    if (!reservaActual) return { totalCargos: 0, totalPagos: 0 };
    let cargos = 0;
    let pagos = 0;
    for (const c of estado.cargos) {
      if (c.reservaId === reservaActual.id) cargos += c.total;
    }
    for (const p of estado.pagos) {
      if (p.reservaId === reservaActual.id) pagos += p.monto;
    }
    return { totalCargos: cargos, totalPagos: pagos };
  }, [reservaActual, estado.cargos, estado.pagos]);

  const abrirPanelReubicacion = () => {
    if (!reservaActual) return;
    setNuevaHabId(reservaActual.habitacionId);
    setNuevaFechaIngreso(reservaActual.fechaIngreso);
    setNuevaFechaSalida(reservaActual.fechaSalida);
    setMostrandoCancelacion(false);
    setMostrandoReubicacion(true);
  };

  const validacionReubicacion = useMemo(() => {
    if (!reservaActual || !mostrandoReubicacion || !nuevaHabId || !nuevaFechaIngreso || !nuevaFechaSalida) {
      return null;
    }
    return validarMovimientoReserva(
      reservaActual.id,
      nuevaHabId,
      nuevaFechaIngreso,
      nuevaFechaSalida
    );
  }, [reservaActual, mostrandoReubicacion, nuevaHabId, nuevaFechaIngreso, nuevaFechaSalida, validarMovimientoReserva]);

  const mensajesReserva = useMemo(
    () =>
      reservaActual
        ? estado.mensajesHuesped.filter((m) => m.reservaId === reservaActual.id).length
        : 0,
    [estado.mensajesHuesped, reservaActual]
  );

  if (!reservaActual) return null;

  const saldo = totalCargos - totalPagos;
  const noches = Math.max(1, diferenciaDias(reservaActual.fechaIngreso, reservaActual.fechaSalida));

  const aplicarReubicacion = () => {
    if (!validacionReubicacion?.valido) return;
    const res = moverReserva(
      reservaActual.id,
      nuevaHabId,
      nuevaFechaIngreso,
      nuevaFechaSalida,
      registrarNovedadReub
    );
    setMostrandoReubicacion(false);
    onFeedback(res.ok ? 'exito' : 'error', res.mensaje);
    if (res.ok) onCerrar();
  };

  const puedeReubicar =
    reservaActual.estado === 'Reservada' ||
    reservaActual.estado === 'Alojado' ||
    reservaActual.estado === 'Egreso del día';

  return (
    <SideDrawer
      abierto={!!reservaActual}
      onCerrar={() => {
        setMostrandoCancelacion(false);
        setMostrandoReubicacion(false);
        setPestanaDrawer('detalle');
        onCerrar();
      }}
      etiquetaSuperior={`${reservaActual.codigo} · ${reservaActual.estado} · ${reservaActual.origen}`}
      titulo={huesped ? `${huesped.apellido}, ${huesped.nombre}` : 'Detalle de reserva'}
      subtitulo={`Habitación ${hab?.numero || '-'} (${hab?.tipo || '-'}) · ${noches} ${
        noches === 1 ? 'noche' : 'noches'
      } · ${reservaActual.cantidadHuespedes} pasajero(s)`}
      ancho="lg"
      accionesPie={
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const id = reservaActual.id;
                onCerrar();
                onIrACuentaReserva(id);
              }}
              className="flex min-h-[42px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>Cuenta y extras</span>
            </button>

            {puedeReubicar && (
              <button
                type="button"
                onClick={abrirPanelReubicacion}
                className="flex min-h-[42px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                <span>Reubicar / fechas</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {reservaActual.estado === 'Reservada' && (
              <button
                type="button"
                onClick={() => {
                  const r = reservaActual;
                  onCerrar();
                  onAbrirIngreso(r);
                }}
                className="flex min-h-[44px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Realizar ingreso</span>
              </button>
            )}

            {(reservaActual.estado === 'Alojado' || reservaActual.estado === 'Egreso del día') && (
              <button
                type="button"
                onClick={() => {
                  const r = reservaActual;
                  onCerrar();
                  onAbrirEgreso(r);
                }}
                className="flex min-h-[44px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Realizar egreso</span>
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Navegación interna entre detalle y mensajes */}
        <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setPestanaDrawer('detalle')}
            className={`min-h-[36px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors ${
              pestanaDrawer === 'detalle'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Detalle y movimientos
          </button>
          <button
            type="button"
            onClick={() => setPestanaDrawer('mensajes')}
            className={`flex min-h-[36px] sm:min-h-[30px] items-center justify-center gap-1.5 rounded px-3 text-xs font-medium transition-colors ${
              pestanaDrawer === 'mensajes'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Mensajes ({mensajesReserva})</span>
          </button>
        </div>

        {pestanaDrawer === 'mensajes' ? (
          huesped ? (
            <GuestCommunicationPanel
              huesped={huesped}
              reserva={reservaActual}
              onNotificar={(ok, txt) => onFeedback(ok ? 'exito' : 'error', txt)}
            />
          ) : (
            <p className="rounded-md border border-slate-200 p-4 text-center text-slate-500 dark:border-slate-800">
              No se encontró la ficha del huésped asociada a esta reserva.
            </p>
          )
        ) : (
          <>
        {/* Resumen de estadía y saldo en tabla compacta */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-md border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800">
          <div className="bg-white p-2.5 dark:bg-slate-900">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Ingreso</span>
            <strong className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatearFechaCorta(reservaActual.fechaIngreso)}
            </strong>
          </div>
          <div className="bg-white p-2.5 dark:bg-slate-900">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Egreso</span>
            <strong className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatearFechaCorta(reservaActual.fechaSalida)}
            </strong>
          </div>
          <div className="bg-white p-2.5 dark:bg-slate-900">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Tarifa / noche</span>
            <strong className="font-mono-tabular text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatearMoneda(reservaActual.tarifaNoche)}
            </strong>
          </div>
          <div className="bg-white p-2.5 dark:bg-slate-900">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Saldo actual</span>
            <strong
              className={`font-mono-tabular text-xs font-bold ${
                saldo > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {saldo <= 0 ? 'Saldada ($ 0)' : formatearMoneda(saldo)}
            </strong>
          </div>
        </div>

        {/* Datos del huésped y servicios de la estadía */}
        <div className="rounded-md border border-slate-200 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-slate-500 dark:text-slate-400">Documento y contacto</span>
            <span className="font-medium text-slate-800 dark:text-slate-200 text-right">
              {huesped ? `${huesped.tipoDocumento} ${huesped.numeroDocumento}` : '-'}
              {huesped?.telefono ? ` · ${huesped.telefono}` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Coffee className="h-3.5 w-3.5" />
              <span>Desayuno</span>
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {reservaActual.tipoDesayuno}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-slate-500 dark:text-slate-400">Estado de cobro</span>
            <span className="font-mono-tabular text-slate-800 dark:text-slate-200">
              Cargos {formatearMoneda(totalCargos)} · Pagos {formatearMoneda(totalPagos)}
            </span>
          </div>
          {(reservaActual.garantiaTarjeta || reservaActual.numeroLlave) && (
            <div className="flex items-center justify-between px-3 py-2 gap-2">
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Garantía / Llave</span>
              </span>
              <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                <span>{reservaActual.garantiaTarjeta || 'Sin tarjeta'}</span>
                {reservaActual.numeroLlave && (
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-600 dark:text-slate-300">
                    <KeyRound className="h-3 w-3" />
                    {reservaActual.numeroLlave}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>

        {reservaActual.observaciones && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
            <strong className="font-semibold">Observaciones:</strong> {reservaActual.observaciones}
          </div>
        )}

        {/* Reubicación táctil de habitación o fechas */}
        {mostrandoReubicacion && (
          <div className="rounded-md border border-blue-200 bg-blue-50/60 p-3 space-y-3 dark:border-blue-900/60 dark:bg-blue-950/20">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Reubicar habitación o modificar fechas
              </span>
              <button
                type="button"
                onClick={() => setMostrandoReubicacion(false)}
                className="text-slate-500 hover:underline"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Habitación de destino
                </label>
                <select
                  value={nuevaHabId}
                  onChange={(e) => setNuevaHabId(e.target.value)}
                  className="h-10 sm:h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {estado.habitaciones.map((h) => (
                    <option
                      key={h.id}
                      value={h.id}
                      disabled={!esTipoCompatibleConCapacidad(h.tipo, reservaActual.cantidadHuespedes)}
                    >
                      Hab. {h.numero} · {h.tipo} ({h.estado})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ingreso
                </label>
                <input
                  type="date"
                  value={nuevaFechaIngreso}
                  onChange={(e) => {
                    const f = e.target.value;
                    setNuevaFechaIngreso(f);
                    if (f >= nuevaFechaSalida) {
                      setNuevaFechaSalida(sumarDias(f, 1));
                    }
                  }}
                  className="h-10 sm:h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Egreso
                </label>
                <input
                  type="date"
                  value={nuevaFechaSalida}
                  onChange={(e) => setNuevaFechaSalida(e.target.value)}
                  className="h-10 sm:h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={!validacionReubicacion?.valido}
                  onClick={aplicarReubicacion}
                  className="h-10 sm:h-8 w-full rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600"
                >
                  Aplicar cambio
                </button>
              </div>
            </div>

            {validacionReubicacion && !validacionReubicacion.valido && validacionReubicacion.motivoBloqueo && (
              <p className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                {validacionReubicacion.motivoBloqueo}
              </p>
            )}

            {validacionReubicacion &&
              validacionReubicacion.valido &&
              validacionReubicacion.advertencias.length > 0 && (
                <div className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  {validacionReubicacion.advertencias.map((adv, idx) => (
                    <p key={idx} className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{adv}</span>
                    </p>
                  ))}
                </div>
              )}

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={registrarNovedadReub}
                onChange={(e) => setRegistrarNovedadReub(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Registrar movimiento en el Libro de Novedades</span>
            </label>
          </div>
        )}

        {/* Acciones de reserva (No presentado / Cancelar) */}
        {reservaActual.estado === 'Reservada' && (
          <div className="space-y-2">
            {!mostrandoCancelacion ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const r = marcarNoPresentado(reservaActual.id);
                    onCerrar();
                    onFeedback(r.ok ? 'exito' : 'error', r.mensaje);
                  }}
                  className="flex min-h-[40px] sm:min-h-[32px] items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <span>Marcar No presentado</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMostrandoReubicacion(false);
                    setMostrandoCancelacion(true);
                  }}
                  className="flex min-h-[40px] sm:min-h-[32px] items-center gap-1.5 rounded-md border border-rose-300 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Cancelar reserva</span>
                </button>
              </div>
            ) : (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-3 space-y-2 dark:border-rose-900/60 dark:bg-rose-950/30">
                <label className="block font-medium text-rose-900 dark:text-rose-200">
                  Motivo de cancelación
                </label>
                <input
                  type="text"
                  value={motivoCancelacion}
                  onChange={(e) => setMotivoCancelacion(e.target.value)}
                  placeholder="Ej.: Cambio de itinerario del pasajero"
                  className="h-9 w-full rounded border border-rose-300 bg-white px-2.5 text-xs dark:border-rose-800 dark:bg-slate-900 dark:text-slate-100"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrandoCancelacion(false)}
                    className="rounded px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const r = cancelarReserva(reservaActual.id, motivoCancelacion);
                      onCerrar();
                      onFeedback(r.ok ? 'exito' : 'error', r.mensaje);
                    }}
                    className="rounded bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
                  >
                    Confirmar cancelación
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Historial de movimientos */}
        <div>
          <h4 className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 mb-2">
            <History className="h-3.5 w-3.5" />
            <span>Historial de movimientos ({reservaActual.historial.length})</span>
          </h4>
          <div className="rounded-md border border-slate-200 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800">
            {reservaActual.historial.map((item) => (
              <div key={item.id} className="px-3 py-2">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular">{item.fechaHora}</span>
                  <span>{item.operador}</span>
                </div>
                <p className="mt-0.5 text-slate-800 dark:text-slate-200">{item.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
          </>
        )}
      </div>
    </SideDrawer>
  );
};
