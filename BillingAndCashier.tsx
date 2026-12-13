import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, Building2, FileText, Plus, Receipt, Wallet, X } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import {
  CategoriaExtra,
  ComprobanteEmitido,
  MedioPago,
  PresupuestoEvento,
  TipoDesayuno,
  TipoFactura,
  TurnoRecepcion,
} from '../types/pms';
import { formatearMoneda, obtenerTurnoActualSegunHora, sumarDias } from '../utils/dates';
import { obtenerDetalleDesayuno, TIPOS_DESAYUNO_DETALLE } from '../utils/pricing';
import { SideDrawer } from './SideDrawer';

interface BillingAndCashierProps {
  reservaInicialId?: string | null;
}

const CATEGORIAS_EXTRA: Exclude<CategoriaExtra, 'Alojamiento'>[] = [
  'Desayuno',
  'Bar / restaurante',
  'Frigobar',
  'Lavandería',
  'Spa',
  'Salones / eventos',
  'Cochera / otros',
];

const TARIFA_SALON_HORA: Record<PresupuestoEvento['salon'], number> = {
  'Salón Panorámico (hasta 80 pers.)': 55000,
  'Sala Ejecutiva (hasta 24 pers.)': 32000,
  'Salón Jardín (hasta 120 pers.)': 72000,
};

export const BillingAndCashier: React.FC<BillingAndCashierProps> = ({ reservaInicialId }) => {
  const {
    estado,
    agregarCargo,
    registrarPagoYComprobante,
    abrirTurnoCaja,
    registrarMovimientoCaja,
    cerrarTurnoCajaActual,
    agregarPresupuestoEvento,
    actualizarEstadoPresupuestoEvento,
  } = usePms();

  const [subVista, setSubVista] = useState<'folios' | 'caja' | 'comprobantes' | 'eventos'>('folios');
  const reservasActivasOTodas = useMemo(
    () => estado.reservas.filter((r) => r.estado !== 'Cancelada'),
    [estado.reservas]
  );

  const [reservaSelId, setReservaSelId] = useState<string>(
    reservaInicialId ||
      reservasActivasOTodas.find((r) => r.estado === 'Alojado' || r.estado === 'Egreso del día')?.id ||
      reservasActivasOTodas[0]?.id ||
      ''
  );

  useEffect(() => {
    if (reservaInicialId) {
      setReservaSelId(reservaInicialId);
      setSubVista('folios');
    }
  }, [reservaInicialId]);

  useEffect(() => {
    if (reservasActivasOTodas.length === 0) {
      if (reservaSelId !== '') setReservaSelId('');
      return;
    }
    if (!reservasActivasOTodas.some((r) => r.id === reservaSelId)) {
      const preferida =
        reservasActivasOTodas.find((r) => r.estado === 'Alojado' || r.estado === 'Egreso del día') ||
        reservasActivasOTodas[0];
      setReservaSelId(preferida.id);
    }
  }, [reservasActivasOTodas, reservaSelId]);

  // Estado formulario extra (con tipos de desayuno detallados)
  const [categoriaExtra, setCategoriaExtra] = useState<Exclude<CategoriaExtra, 'Alojamiento'>>('Desayuno');
  const [tipoDesayunoExtra, setTipoDesayunoExtra] =
    useState<Exclude<TipoDesayuno, 'Sin desayuno'>>('Desayuno continental');
  const [descExtra, setDescExtra] = useState(
    'Desayuno continental (infusión, 2 medialunas, tostadas, mermelada y manteca)'
  );
  const [cantExtra, setCantExtra] = useState(1);
  const [montoExtra, setMontoExtra] = useState<number>(
    estado.config.tarifasDesayuno['Desayuno continental']
  );

  // Estado formulario cobro y facturación
  const [montoCobro, setMontoCobro] = useState<number>(0);
  const [medioPago, setMedioPago] = useState<MedioPago>('Tarjeta de crédito');
  const [referenciaCobro, setReferenciaCobro] = useState('');
  const [emitirComprobante, setEmitirComprobante] = useState(true);
  const [tipoFactura, setTipoFactura] = useState<TipoFactura>('Factura B');
  const [comprobanteVista, setComprobanteVista] = useState<ComprobanteEmitido | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const timerAvisoRef = useRef<number | null>(null);

  const mostrarAviso = (texto: string) => {
    if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    setAviso(texto);
    timerAvisoRef.current = window.setTimeout(() => {
      setAviso(null);
      timerAvisoRef.current = null;
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    };
  }, []);

  // Estado caja
  const [turnoNuevo, setTurnoNuevo] = useState<TurnoRecepcion>(() => obtenerTurnoActualSegunHora());
  const [recepcionistaCaja, setRecepcionistaCaja] = useState('Recepción titular');
  const [saldoInicialCaja, setSaldoInicialCaja] = useState(85000);
  const [movTipo, setMovTipo] = useState<'Ingreso' | 'Egreso'>('Egreso');
  const [movConcepto, setMovConcepto] = useState('');
  const [movMedio, setMovMedio] = useState<MedioPago>('Efectivo');
  const [movMonto, setMovMonto] = useState(5000);
  const [obsCierreCaja, setObsCierreCaja] = useState('');

  // Estado generador de presupuestos de eventos/salones
  const [evCliente, setEvCliente] = useState('');
  const [evContacto, setEvContacto] = useState('');
  const [evSalon, setEvSalon] = useState<PresupuestoEvento['salon']>(
    'Salón Panorámico (hasta 80 pers.)'
  );
  const [evFecha, setEvFecha] = useState(() => sumarDias(estado.config.fechaOperativa, 7));
  const ultimaFechaOpRef = useRef(estado.config.fechaOperativa);
  const [evHoras, setEvHoras] = useState(4);
  const [evAsistentes, setEvAsistentes] = useState(30);
  const [evCatering, setEvCatering] = useState<PresupuestoEvento['tipoCatering']>(
    'Desayuno continental grupal'
  );
  const [evAudiovisual, setEvAudiovisual] = useState(true);
  const [evDescuento, setEvDescuento] = useState(0);
  const [evObs, setEvObs] = useState('');
  const [presupuestoVista, setPresupuestoVista] = useState<PresupuestoEvento | null>(null);

  useEffect(() => {
    if (ultimaFechaOpRef.current !== estado.config.fechaOperativa) {
      ultimaFechaOpRef.current = estado.config.fechaOperativa;
      setEvFecha(sumarDias(estado.config.fechaOperativa, 7));
    }
  }, [estado.config.fechaOperativa]);

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );
  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );
  const saldosPorReserva = useMemo(() => {
    const mapa = new Map<string, { cargos: number; pagos: number; saldo: number }>();
    for (const c of estado.cargos) {
      const actual = mapa.get(c.reservaId);
      if (actual) {
        actual.cargos += c.total;
      } else {
        mapa.set(c.reservaId, { cargos: c.total, pagos: 0, saldo: c.total });
      }
    }
    for (const p of estado.pagos) {
      const actual = mapa.get(p.reservaId);
      if (actual) {
        actual.pagos += p.monto;
      } else {
        mapa.set(p.reservaId, { cargos: 0, pagos: p.monto, saldo: -p.monto });
      }
    }
    for (const val of mapa.values()) {
      val.saldo = val.cargos - val.pagos;
    }
    return mapa;
  }, [estado.cargos, estado.pagos]);

  const reservaActual = useMemo(
    () => estado.reservas.find((r) => r.id === reservaSelId) || null,
    [estado.reservas, reservaSelId]
  );
  const huespedActual = reservaActual ? mapaHuespedes.get(reservaActual.huespedId) || null : null;
  const habActual = reservaActual ? mapaHabitaciones.get(reservaActual.habitacionId) || null : null;

  const cargosReserva = useMemo(
    () => estado.cargos.filter((c) => c.reservaId === reservaSelId),
    [estado.cargos, reservaSelId]
  );
  const folioActual = saldosPorReserva.get(reservaSelId);
  const totalCargos = folioActual?.cargos ?? 0;
  const totalPagos = folioActual?.pagos ?? 0;
  const saldoPendiente = folioActual?.saldo ?? 0;

  useEffect(() => {
    setMontoCobro(Math.max(0, saldoPendiente));
    if (huespedActual) {
      setTipoFactura(
        huespedActual.condicionIva === 'Responsable inscripto' ? 'Factura A' : 'Factura B'
      );
    }
  }, [reservaSelId, saldoPendiente, huespedActual?.condicionIva]);

  const seleccionarTipoDesayunoExtra = (tipo: Exclude<TipoDesayuno, 'Sin desayuno'>) => {
    setTipoDesayunoExtra(tipo);
    setMontoExtra(estado.config.tarifasDesayuno[tipo]);
    const det = obtenerDetalleDesayuno(tipo);
    setDescExtra(det ? `${tipo} (${det.contenido})` : tipo);
  };

  const seleccionarCategoriaExtra = (cat: Exclude<CategoriaExtra, 'Alojamiento'>) => {
    setCategoriaExtra(cat);
    if (cat === 'Desayuno') {
      seleccionarTipoDesayunoExtra(tipoDesayunoExtra);
      return;
    }
    setMontoExtra(estado.config.adicionalesSugeridos[cat]);
    const sugerenciasTexto: Record<Exclude<CategoriaExtra, 'Alojamiento'>, string> = {
      Desayuno: 'Desayuno continental',
      'Bar / restaurante': 'Consumo en bar, cafetería o restaurante',
      Frigobar: 'Consumo frigobar en habitación',
      'Lavandería': 'Servicio de lavandería y planchado',
      Spa: 'Acceso a spa y circuito hídrico',
      'Salones / eventos': 'Alquiler de salón / evento corporativo',
      'Cochera / otros': 'Estacionamiento en cochera cubierta',
    };
    setDescExtra(sugerenciasTexto[cat]);
  };

  const manejarAgregarExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservaActual) return;
    agregarCargo(reservaActual.id, categoriaExtra, descExtra, cantExtra, montoExtra);
    mostrarAviso(`Cargo "${descExtra}" agregado a la cuenta corriente.`);
  };

  const manejarRegistrarCobro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservaActual || montoCobro <= 0) return;
    const comp = registrarPagoYComprobante({
      reservaId: reservaActual.id,
      monto: montoCobro,
      medioPago,
      referencia: referenciaCobro || 'Cobro en mostrador',
      emitirFactura: emitirComprobante ? tipoFactura : undefined,
      detalleFactura: `Servicios de hotelería · Reserva ${reservaActual.codigo} (Hab. ${habActual?.numero ?? '-'})`,
    });
    setReferenciaCobro('');
    if (comp) {
      setComprobanteVista(comp);
      mostrarAviso(`Cobro registrado y ${comp.tipo} N° ${comp.numero} emitida.`);
    } else {
      mostrarAviso('Cobro registrado correctamente en la cuenta y en caja.');
    }
  };

  const importesEvento = useMemo(() => {
    const costoSalon = TARIFA_SALON_HORA[evSalon] * Math.max(1, evHoras);
    let unitarioCatering = 0;
    if (evCatering === 'Pausa de café y medialunas') {
      unitarioCatering = Math.round(estado.config.tarifasDesayuno['Desayuno continental'] * 0.75);
    } else if (evCatering === 'Desayuno continental grupal') {
      unitarioCatering = estado.config.tarifasDesayuno['Desayuno continental'];
    } else if (evCatering === 'Desayuno buffet grupal') {
      unitarioCatering = estado.config.tarifasDesayuno['Desayuno buffet'];
    } else if (evCatering === 'Almuerzo o cena ejecutiva') {
      unitarioCatering = Math.round(estado.config.tarifasDesayuno['Desayuno americano'] * 1.65);
    }
    const costoCatering = unitarioCatering * Math.max(1, evAsistentes);
    const costoAudio = evAudiovisual ? 48000 : 0;
    const subtotal = costoSalon + costoCatering + costoAudio;
    const total = Math.round(subtotal * (1 - Math.min(50, Math.max(0, evDescuento)) / 100));
    return { costoSalon, costoCatering, costoAudio, subtotal, total };
  }, [
    evSalon,
    evHoras,
    evCatering,
    evAsistentes,
    evAudiovisual,
    evDescuento,
    estado.config.tarifasDesayuno,
  ]);

  const manejarCrearPresupuesto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evCliente.trim()) return;
    const creado = agregarPresupuestoEvento({
      clienteOEmpresa: evCliente.trim(),
      contacto: evContacto.trim(),
      salon: evSalon,
      fechaEvento: evFecha,
      horasUso: evHoras,
      cantidadAsistentes: evAsistentes,
      tipoCatering: evCatering,
      equipamientoAudiovisual: evAudiovisual,
      descuentoPorcentaje: evDescuento,
      subtotal: importesEvento.subtotal,
      total: importesEvento.total,
      estado: 'Enviado',
      observaciones: evObs.trim(),
    });
    setEvCliente('');
    setEvContacto('');
    setEvObs('');
    setPresupuestoVista(creado);
    mostrarAviso(`Presupuesto ${creado.codigo} generado por ${formatearMoneda(creado.total)}.`);
  };

  const cajaAbierta = useMemo(
    () => estado.turnosCaja.find((t) => t.abierta) || null,
    [estado.turnosCaja]
  );

  const calcularResumenCaja = (movimientos: { tipo: 'Ingreso' | 'Egreso'; monto: number; medioPago: MedioPago }[]) => {
    let ingresos = 0;
    let egresos = 0;
    let efectivoNeto = 0;
    for (const m of movimientos) {
      if (m.tipo === 'Ingreso') {
        ingresos += m.monto;
        if (m.medioPago === 'Efectivo') efectivoNeto += m.monto;
      } else {
        egresos += m.monto;
        if (m.medioPago === 'Efectivo') efectivoNeto -= m.monto;
      }
    }
    return { ingresos, egresos, neto: ingresos - egresos, efectivoNeto };
  };

  const resumenCajaAbierta = useMemo(
    () => (cajaAbierta ? calcularResumenCaja(cajaAbierta.movimientos) : null),
    [cajaAbierta]
  );

  const detalleDesayunoActivo =
    categoriaExtra === 'Desayuno' ? obtenerDetalleDesayuno(tipoDesayunoExtra) : null;

  return (
    <div className="space-y-3 pb-10 lg:pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Cuentas corrientes, extras y facturación
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cargos con 4 tipos de desayuno, Factura A, B o C, caja por turno y presupuestos de salones.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 w-full sm:w-auto dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubVista('folios')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              subVista === 'folios'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Cuentas y extras
          </button>
          <button
            type="button"
            onClick={() => setSubVista('eventos')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              subVista === 'eventos'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Salones ({estado.presupuestosEventos.length})
          </button>
          <button
            type="button"
            onClick={() => setSubVista('caja')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              subVista === 'caja'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Caja del turno
          </button>
          <button
            type="button"
            onClick={() => setSubVista('comprobantes')}
            className={`min-h-[38px] sm:min-h-[30px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              subVista === 'comprobantes'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Facturas ({estado.comprobantes.length})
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

      {subVista === 'folios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Selector táctil en móvil/tablet + lista fija en escritorio */}
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="rounded-t-lg border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              Cuentas corrientes ({reservasActivasOTodas.length})
            </div>

            {/* Selector rápido en móvil/tablet */}
            <div className="p-2.5 lg:hidden">
              <select
                value={reservaSelId}
                onChange={(e) => setReservaSelId(e.target.value)}
                aria-label="Seleccionar cuenta corriente de estadía"
                className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {reservasActivasOTodas.map((r) => {
                  const h = mapaHuespedes.get(r.huespedId);
                  const hab = mapaHabitaciones.get(r.habitacionId);
                  const saldo = saldosPorReserva.get(r.id)?.saldo ?? 0;
                  return (
                    <option key={r.id} value={r.id}>
                      Hab. {hab?.numero} · {h ? `${h.apellido}, ${h.nombre}` : r.codigo} · Saldo{' '}
                      {formatearMoneda(saldo)}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="hidden lg:block max-h-[580px] scroll-tactil divide-y divide-slate-100 dark:divide-slate-800">
              {reservasActivasOTodas.map((r) => {
                const h = mapaHuespedes.get(r.huespedId);
                const hab = mapaHabitaciones.get(r.habitacionId);
                const saldo = saldosPorReserva.get(r.id)?.saldo ?? 0;
                const activa = r.id === reservaSelId;

                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setReservaSelId(r.id)}
                    className={`w-full px-3.5 py-2.5 text-left transition-colors ${
                      activa
                        ? 'bg-slate-100 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {h ? `${h.apellido}, ${h.nombre}` : r.codigo}
                      </span>
                      <span
                        className={`font-mono-tabular font-semibold shrink-0 ${
                          saldo > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatearMoneda(saldo)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Hab. {hab?.numero} · {r.codigo} · {r.tipoDesayuno}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {reservaActual ? (
              <>
                <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0F172A]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <div>
                      <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50">
                        Cuenta · Hab. {habActual?.numero} ({reservaActual.codigo})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {huespedActual?.nombre} {huespedActual?.apellido} · {reservaActual.tipoDesayuno} ·{' '}
                        {huespedActual?.condicionIva}
                        {huespedActual?.cuit ? ` · CUIT ${huespedActual.cuit}` : ''}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-xs w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Cargos</span>
                        <strong className="font-mono-tabular text-sm text-slate-900 dark:text-slate-100">
                          {formatearMoneda(totalCargos)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Pagado</span>
                        <strong className="font-mono-tabular text-sm text-emerald-700 dark:text-emerald-400">
                          {formatearMoneda(totalPagos)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Saldo</span>
                        <strong
                          className={`font-mono-tabular text-sm ${
                            saldoPendiente > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {formatearMoneda(saldoPendiente)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Lista móvil/tablet natural + Tabla escritorio */}
                  <div className="mt-3 lg:max-h-56 lg:scroll-tactil">
                    <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {cargosReserva.length === 0 ? (
                        <p className="py-4 text-center text-slate-400">
                          Aún no se registraron cargos en esta cuenta.
                        </p>
                      ) : (
                        cargosReserva.map((c) => (
                          <div key={c.id} className="flex items-center justify-between py-2 gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {c.descripcion}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {c.fecha} · {c.categoria} ({c.cantidad} u.)
                              </p>
                            </div>
                            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                              {formatearMoneda(c.total)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <table className="hidden sm:table w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <tr>
                          <th className="py-2 font-medium">Fecha</th>
                          <th className="py-2 font-medium">Concepto</th>
                          <th className="py-2 font-medium">Categoría</th>
                          <th className="py-2 text-right font-medium">Cant.</th>
                          <th className="py-2 text-right font-medium">Importe</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {cargosReserva.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-4 text-center text-slate-400">
                              Aún no se registraron cargos en esta cuenta.
                            </td>
                          </tr>
                        ) : (
                          cargosReserva.map((c) => (
                            <tr key={c.id}>
                              <td className="py-2 font-mono-tabular text-slate-600 dark:text-slate-400">
                                {c.fecha}
                              </td>
                              <td className="py-2 font-medium text-slate-900 dark:text-slate-100">
                                {c.descripcion}
                              </td>
                              <td className="py-2 text-slate-600 dark:text-slate-400">
                                {c.categoria}
                              </td>
                              <td className="py-2 text-right font-mono-tabular">{c.cantidad}</td>
                              <td className="py-2 text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                                {formatearMoneda(c.total)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Cargar extras con detalle de los 4 tipos de desayuno */}
                <form
                  onSubmit={manejarAgregarExtra}
                  className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]"
                >
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Plus className="h-4 w-4" />
                    Cargar extra o consumo adicional
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Rubro
                      </label>
                      <select
                        value={categoriaExtra}
                        onChange={(e) =>
                          seleccionarCategoriaExtra(
                            e.target.value as Exclude<CategoriaExtra, 'Alojamiento'>
                          )
                        }
                        className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {CATEGORIAS_EXTRA.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        {categoriaExtra === 'Desayuno' ? 'Tipo de desayuno' : 'Descripción'}
                      </label>
                      {categoriaExtra === 'Desayuno' ? (
                        <select
                          value={tipoDesayunoExtra}
                          onChange={(e) =>
                            seleccionarTipoDesayunoExtra(
                              e.target.value as Exclude<TipoDesayuno, 'Sin desayuno'>
                            )
                          }
                          className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {TIPOS_DESAYUNO_DETALLE.map((d) => (
                            <option key={d.tipo} value={d.tipo}>
                              {d.tipo}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={descExtra}
                          onChange={(e) => setDescExtra(e.target.value)}
                          className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:col-span-5 sm:grid-cols-5 gap-2">
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          Cant.
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={cantExtra}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setCantExtra(Number.isFinite(v) ? Math.max(1, Math.trunc(v)) : 1);
                          }}
                          className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          Unitario (ARS)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={montoExtra}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setMontoExtra(Number.isFinite(v) ? Math.max(0, v) : 0);
                          }}
                          className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>

                  {detalleDesayunoActivo && (
                    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
                      <strong>{detalleDesayunoActivo.tipo}:</strong> {detalleDesayunoActivo.contenido}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Subtotal a imputar:{' '}
                      <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
                        {formatearMoneda(cantExtra * montoExtra)}
                      </strong>
                    </span>
                    <button
                      type="submit"
                      className="min-h-[42px] sm:min-h-[34px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      Cargar a la cuenta
                    </button>
                  </div>
                </form>

                {/* Registrar cobro y emitir Factura A, B o C */}
                <form
                  onSubmit={manejarRegistrarCobro}
                  className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]"
                >
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Receipt className="h-4 w-4" />
                    Registrar cobro y emitir comprobante (Factura A, B o C)
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Importe a cobrar (ARS)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={montoCobro}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setMontoCobro(Number.isFinite(v) ? Math.max(0, v) : 0);
                        }}
                        className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Medio de pago
                      </label>
                      <select
                        value={medioPago}
                        onChange={(e) => setMedioPago(e.target.value as MedioPago)}
                        className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Efectivo">Efectivo</option>
                        <option value="Tarjeta de débito">Tarjeta de débito</option>
                        <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                        <option value="Transferencia bancaria">Transferencia bancaria</option>
                        <option value="Billetera virtual">Billetera virtual</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Referencia / cupón
                      </label>
                      <input
                        type="text"
                        value={referenciaCobro}
                        onChange={(e) => setReferenciaCobro(e.target.value)}
                        placeholder="Ej.: Lote 04 / Cupón 921"
                        className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={emitirComprobante}
                          onChange={(e) => setEmitirComprobante(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        <span>Emitir factura fiscal al cobrar</span>
                      </label>

                      {emitirComprobante && (
                        <select
                          value={tipoFactura}
                          onChange={(e) => setTipoFactura(e.target.value as TipoFactura)}
                          aria-label="Tipo de factura"
                          className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="Factura A">Factura A</option>
                          <option value="Factura B">Factura B</option>
                          <option value="Factura C">Factura C</option>
                        </select>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={montoCobro <= 0}
                      className="min-h-[42px] sm:min-h-[34px] w-full sm:w-auto rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      Registrar cobro
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
                Seleccioná una estadía para visualizar su cuenta corriente.
              </div>
            )}
          </div>
        </div>
      )}

      {subVista === 'eventos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <form
            onSubmit={manejarCrearPresupuesto}
            className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Building2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              Generador de presupuestos para salones y eventos
            </h3>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Empresa, institución o cliente *
              </label>
              <input
                type="text"
                value={evCliente}
                onChange={(e) => setEvCliente(e.target.value)}
                required
                placeholder="Ej.: Asociación Médica del Sur"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Contacto y teléfono/correo
              </label>
              <input
                type="text"
                value={evContacto}
                onChange={(e) => setEvContacto(e.target.value)}
                placeholder="Ej.: Laura Méndez · +54 9 11 4520-1100"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Salón
                </label>
                <select
                  value={evSalon}
                  onChange={(e) => setEvSalon(e.target.value as PresupuestoEvento['salon'])}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Salón Panorámico (hasta 80 pers.)">Salón Panorámico (hasta 80 pers.)</option>
                  <option value="Sala Ejecutiva (hasta 24 pers.)">Sala Ejecutiva (hasta 24 pers.)</option>
                  <option value="Salón Jardín (hasta 120 pers.)">Salón Jardín (hasta 120 pers.)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Fecha del evento
                </label>
                <input
                  type="date"
                  value={evFecha}
                  onChange={(e) => setEvFecha(e.target.value)}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Horas
                </label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={evHoras}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEvHoras(Number.isFinite(v) ? Math.max(1, Math.min(16, Math.trunc(v))) : 1);
                  }}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Asistentes
                </label>
                <input
                  type="number"
                  min={1}
                  max={150}
                  value={evAsistentes}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEvAsistentes(Number.isFinite(v) ? Math.max(1, Math.min(150, Math.trunc(v))) : 1);
                  }}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Bonif. (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={evDescuento}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEvDescuento(Number.isFinite(v) ? Math.max(0, Math.min(50, v)) : 0);
                  }}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Servicio gastronómico / desayuno grupal
              </label>
              <select
                value={evCatering}
                onChange={(e) => setEvCatering(e.target.value as PresupuestoEvento['tipoCatering'])}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Sin servicio gastronómico">Sin servicio gastronómico</option>
                <option value="Pausa de café y medialunas">Pausa de café y medialunas</option>
                <option value="Desayuno continental grupal">Desayuno continental grupal</option>
                <option value="Desayuno buffet grupal">Desayuno buffet grupal</option>
                <option value="Almuerzo o cena ejecutiva">Almuerzo o cena ejecutiva</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={evAudiovisual}
                onChange={(e) => setEvAudiovisual(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Incluir proyector, pantalla y sonido ($ 48.000)</span>
            </label>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Observaciones de armado
              </label>
              <input
                type="text"
                value={evObs}
                onChange={(e) => setEvObs(e.target.value)}
                placeholder="Ej.: Armado en formato auditorio y acreditaciones"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex justify-between">
                <span>Alquiler de salón ({evHoras} hs):</span>
                <span className="font-mono-tabular">{formatearMoneda(importesEvento.costoSalon)}</span>
              </div>
              <div className="flex justify-between">
                <span>Servicio gastronómico ({evAsistentes} pers.):</span>
                <span className="font-mono-tabular">{formatearMoneda(importesEvento.costoCatering)}</span>
              </div>
              <div className="flex justify-between">
                <span>Equipamiento audiovisual:</span>
                <span className="font-mono-tabular">{formatearMoneda(importesEvento.costoAudio)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-50">
                <span>Total presupuestado:</span>
                <span className="font-mono-tabular">{formatearMoneda(importesEvento.total)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[42px] sm:min-h-[36px] w-full rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Emitir presupuesto de evento
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="rounded-t-lg border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                Presupuestos emitidos ({estado.presupuestosEventos.length})
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {estado.presupuestosEventos.map((p) => (
                  <div key={p.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                          {p.codigo}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {p.clienteOEmpresa}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400">
                        {p.salon} · {p.fechaEvento} ({p.horasUso} hs · {p.cantidadAsistentes} asistentes) · {p.tipoCatering}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                      <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-100">
                        {formatearMoneda(p.total)}
                      </span>
                      <select
                        value={p.estado}
                        onChange={(e) =>
                          actualizarEstadoPresupuestoEvento(
                            p.id,
                            e.target.value as PresupuestoEvento['estado']
                          )
                        }
                        aria-label="Estado del presupuesto"
                        className="h-9 sm:h-7 rounded border border-slate-300 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Borrador">Borrador</option>
                        <option value="Enviado">Enviado</option>
                        <option value="Confirmado">Confirmado</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setPresupuestoVista(p)}
                        className="min-h-[36px] sm:min-h-[28px] rounded border border-slate-300 px-2.5 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        Detalle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subVista === 'caja' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 space-y-3">
            {cajaAbierta && resumenCajaAbierta ? (
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3.5 dark:border-slate-800 dark:bg-[#0F172A]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50">
                      <Wallet className="h-4 w-4 text-emerald-600" />
                      Caja abierta · Turno {cajaAbierta.turno}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Responsable: {cajaAbierta.recepcionista} · Apertura {cajaAbierta.horaApertura} ({cajaAbierta.fechaOperativa})
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Turno activo
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-md border border-slate-200 bg-slate-200 text-xs dark:border-slate-800 dark:bg-slate-800">
                  <div className="bg-slate-50 p-2.5 dark:bg-slate-900">
                    <span className="text-slate-500 dark:text-slate-400 block">Saldo inicial</span>
                    <strong className="font-mono-tabular text-sm text-slate-900 dark:text-slate-100">
                      {formatearMoneda(cajaAbierta.saldoInicial)}
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-2.5 dark:bg-slate-900">
                    <span className="text-slate-500 dark:text-slate-400 block">Ingresos</span>
                    <strong className="font-mono-tabular text-sm text-emerald-700 dark:text-emerald-400">
                      {formatearMoneda(resumenCajaAbierta.ingresos)}
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-2.5 dark:bg-slate-900">
                    <span className="text-slate-500 dark:text-slate-400 block">Egresos</span>
                    <strong className="font-mono-tabular text-sm text-rose-700 dark:text-rose-400">
                      {formatearMoneda(resumenCajaAbierta.egresos)}
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-2.5 dark:bg-slate-900">
                    <span className="text-slate-500 dark:text-slate-400 block">Efectivo</span>
                    <strong className="font-mono-tabular text-sm text-slate-900 dark:text-slate-100">
                      {formatearMoneda(resumenCajaAbierta.efectivoNeto)}
                    </strong>
                  </div>
                </div>

                    <div className="lg:max-h-56 lg:scroll-tactil divide-y divide-slate-100 text-xs dark:divide-slate-800">
                      {cajaAbierta.movimientos.map((m) => (
                        <div key={m.id} className="flex items-center justify-between py-2 gap-2">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {m.concepto}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {m.fechaHora} · {m.medioPago}
                            </p>
                          </div>
                          <span
                            className={`font-mono-tabular font-semibold shrink-0 ${
                              m.tipo === 'Ingreso'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {m.tipo === 'Ingreso' ? '+' : '-'} {formatearMoneda(m.monto)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Registrar ingreso o egreso manual de caja
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          value={movTipo}
                          onChange={(e) => setMovTipo(e.target.value as 'Ingreso' | 'Egreso')}
                          className="h-10 sm:h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="Egreso">Egreso</option>
                          <option value="Ingreso">Ingreso</option>
                        </select>
                        <input
                          type="text"
                          value={movConcepto}
                          onChange={(e) => setMovConcepto(e.target.value)}
                          placeholder="Concepto (ej. compra insumos)"
                          className="h-10 sm:h-8 sm:col-span-2 rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <input
                          type="number"
                          min={1}
                          value={movMonto}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setMovMonto(Number.isFinite(v) ? Math.max(0, v) : 0);
                          }}
                          className="h-10 sm:h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <select
                          value={movMedio}
                          onChange={(e) => setMovMedio(e.target.value as MedioPago)}
                          className="h-10 sm:h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="Efectivo">Efectivo</option>
                          <option value="Transferencia bancaria">Transferencia bancaria</option>
                          <option value="Tarjeta de débito">Tarjeta de débito</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const r = registrarMovimientoCaja(movTipo, movConcepto, movMedio, movMonto);
                            setMovConcepto('');
                            mostrarAviso(r.mensaje);
                          }}
                          className="min-h-[40px] sm:min-h-[32px] rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Asentar movimiento
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-3 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={obsCierreCaja}
                        onChange={(e) => setObsCierreCaja(e.target.value)}
                        placeholder="Observación de arqueo / cierre de turno..."
                        className="h-10 sm:h-8 flex-1 rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const r = cerrarTurnoCajaActual(obsCierreCaja);
                          setObsCierreCaja('');
                          mostrarAviso(r.mensaje);
                        }}
                        className="min-h-[42px] sm:min-h-[32px] rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        Cerrar caja del turno
                      </button>
                    </div>
                  </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
                  <Banknote className="h-4 w-4 text-amber-600" />
                  Apertura de caja por turno
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Actualmente no hay un turno de caja abierto. Iniciá uno para registrar cobros y movimientos de efectivo.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Turno
                    </label>
                    <select
                      value={turnoNuevo}
                      onChange={(e) => setTurnoNuevo(e.target.value as TurnoRecepcion)}
                      className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="Mañana">Mañana</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noche">Noche</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Recepcionista
                    </label>
                    <input
                      type="text"
                      value={recepcionistaCaja}
                      onChange={(e) => setRecepcionistaCaja(e.target.value)}
                      className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Fondo inicial (ARS)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={saldoInicialCaja}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setSaldoInicialCaja(Number.isFinite(v) ? Math.max(0, v) : 0);
                      }}
                      className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    abrirTurnoCaja(turnoNuevo, recepcionistaCaja, saldoInicialCaja);
                    mostrarAviso(`Turno ${turnoNuevo} abierto correctamente.`);
                  }}
                  className="min-h-[42px] sm:min-h-[34px] w-full sm:w-auto rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Abrir turno de caja
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0F172A]">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Historial de cierres de caja ({estado.turnosCaja.length})
            </h4>
            <div className="space-y-2.5 lg:max-h-[500px] lg:scroll-tactil">
              {estado.turnosCaja.map((t) => {
                const res = calcularResumenCaja(t.movimientos);
                return (
                  <div
                    key={t.id}
                    className="rounded-md border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex justify-between font-semibold text-slate-900 dark:text-slate-100">
                      <span>
                        Turno {t.turno} · {t.fechaOperativa}
                      </span>
                      <span>{t.abierta ? 'Abierta' : `Cerrada (${t.horaCierre})`}</span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.recepcionista} · Ingresos {formatearMoneda(res.ingresos)} · Egresos{' '}
                      {formatearMoneda(res.egresos)}
                    </p>
                    {t.observacionCierre && (
                      <p className="mt-1 text-slate-700 dark:text-slate-300">
                        {t.observacionCierre}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subVista === 'comprobantes' && (
        <>
          {/* Vista móvil 1 columna */}
          <div className="md:hidden space-y-2">
            {estado.comprobantes.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {c.tipo} · <span className="font-mono-tabular">{c.numero}</span>
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 truncate">{c.huespedNombre}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {c.fechaEmision} · {c.medioPago}
                  </p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <p className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-100">
                    {formatearMoneda(c.total)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setComprobanteVista(c)}
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-[11px] font-medium dark:border-slate-700"
                  >
                    Ver factura
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Tabla escritorio */}
          <div className="hidden md:block rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#0F172A]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Tipo</th>
                  <th className="px-3 py-2.5 font-semibold">Número</th>
                  <th className="px-3 py-2.5 font-semibold">Fecha emisión</th>
                  <th className="px-3 py-2.5 font-semibold">Receptor</th>
                  <th className="px-3 py-2.5 font-semibold">Condición IVA</th>
                  <th className="px-3 py-2.5 font-semibold">Medio de pago</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Vista</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {estado.comprobantes.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                      {c.tipo}
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular">{c.numero}</td>
                    <td className="px-3 py-2.5 font-mono-tabular text-slate-600 dark:text-slate-400">
                      {c.fechaEmision}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {c.huespedNombre}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {c.documentoOCuit}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">{c.condicionIva}</td>
                    <td className="px-3 py-2.5">{c.medioPago}</td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      {formatearMoneda(c.total)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setComprobanteVista(c)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Ver factura</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Panel lateral de Factura A, B o C */}
      <SideDrawer
        abierto={!!comprobanteVista}
        onCerrar={() => setComprobanteVista(null)}
        etiquetaSuperior={comprobanteVista?.tipo}
        titulo={comprobanteVista ? `Comprobante N° ${comprobanteVista.numero}` : ''}
        ancho="md"
        accionesPie={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setComprobanteVista(null)}
              className="min-h-[42px] sm:min-h-[34px] w-full sm:w-auto rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              Cerrar comprobante
            </button>
          </div>
        }
      >
        {comprobanteVista && (
          <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between">
              <span>Emisor:</span>
              <strong>{estado.config.nombre}</strong>
            </div>
            <div className="flex justify-between">
              <span>CUIT emisor:</span>
              <span className="font-mono-tabular">{estado.config.cuitHotel}</span>
            </div>
            <div className="flex justify-between">
              <span>Fecha de emisión:</span>
              <span className="font-mono-tabular">{comprobanteVista.fechaEmision}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 dark:border-slate-800" />
            <div className="flex justify-between">
              <span>Cliente / Huésped:</span>
              <strong>{comprobanteVista.huespedNombre}</strong>
            </div>
            <div className="flex justify-between">
              <span>Documento / CUIT:</span>
              <span className="font-mono-tabular">{comprobanteVista.documentoOCuit}</span>
            </div>
            <div className="flex justify-between">
              <span>Condición IVA:</span>
              <span>{comprobanteVista.condicionIva}</span>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 mt-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {comprobanteVista.detalle}
              </p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                Medio de pago: {comprobanteVista.medioPago}
              </p>
            </div>
            {comprobanteVista.tipo === 'Factura A' && (
              <>
                <div className="flex justify-between pt-1">
                  <span>Neto gravado:</span>
                  <span className="font-mono-tabular">
                    {formatearMoneda(comprobanteVista.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>IVA (21%):</span>
                  <span className="font-mono-tabular">{formatearMoneda(comprobanteVista.iva)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-50">
              <span>Total emitido:</span>
              <span className="font-mono-tabular">{formatearMoneda(comprobanteVista.total)}</span>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Panel lateral de Presupuesto de Salón / Evento */}
      <SideDrawer
        abierto={!!presupuestoVista}
        onCerrar={() => setPresupuestoVista(null)}
        etiquetaSuperior={
          presupuestoVista ? `Presupuesto de salón y evento · ${presupuestoVista.estado}` : undefined
        }
        titulo={presupuestoVista?.codigo || ''}
        ancho="md"
        accionesPie={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPresupuestoVista(null)}
              className="min-h-[42px] sm:min-h-[34px] w-full sm:w-auto rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              Cerrar presupuesto
            </button>
          </div>
        }
      >
        {presupuestoVista && (
          <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between">
              <span>Establecimiento:</span>
              <strong>{estado.config.nombre}</strong>
            </div>
            <div className="flex justify-between">
              <span>Cliente / Entidad:</span>
              <strong>{presupuestoVista.clienteOEmpresa}</strong>
            </div>
            {presupuestoVista.contacto && (
              <div className="flex justify-between">
                <span>Contacto:</span>
                <span>{presupuestoVista.contacto}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Espacio reservado:</span>
              <span>{presupuestoVista.salon}</span>
            </div>
            <div className="flex justify-between">
              <span>Fecha y duración:</span>
              <span className="font-mono-tabular">
                {presupuestoVista.fechaEvento} · {presupuestoVista.horasUso} hs
              </span>
            </div>
            <div className="flex justify-between">
              <span>Asistentes:</span>
              <span className="font-mono-tabular">
                {presupuestoVista.cantidadAsistentes} personas
              </span>
            </div>
            <div className="flex justify-between">
              <span>Gastronomía:</span>
              <span>{presupuestoVista.tipoCatering}</span>
            </div>
            <div className="flex justify-between">
              <span>Audiovisual:</span>
              <span>{presupuestoVista.equipamientoAudiovisual ? 'Incluido' : 'No incluido'}</span>
            </div>
            {presupuestoVista.observaciones && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                {presupuestoVista.observaciones}
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-50">
              <span>Importe total estimado:</span>
              <span className="font-mono-tabular">{formatearMoneda(presupuestoVista.total)}</span>
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
};
