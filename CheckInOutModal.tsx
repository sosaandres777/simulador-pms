import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coffee,
  CreditCard,
  KeyRound,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { Huesped, MedioPago, OrigenReserva, Reserva, TipoDesayuno, TipoFactura } from '../types/pms';
import { diferenciaDias, formatearMoneda, sumarDias } from '../utils/dates';
import {
  calcularOcupacionPorFecha,
  esTipoCompatibleConCapacidad,
  obtenerDetalleDesayuno,
  TIPOS_DESAYUNO_DETALLE,
} from '../utils/pricing';
import { DocumentScannerPopover } from './DocumentScannerPopover';
import { SideDrawer } from './SideDrawer';

interface CheckInModalProps {
  reservaInicial?: Reserva;
  habitacionPreseleccionadaId?: string;
  fechaIngresoPreseleccionada?: string;
  modoSinReserva?: boolean;
  soloReserva?: boolean;
  onCerrar: () => void;
  onExito: (mensaje: string) => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  reservaInicial,
  habitacionPreseleccionadaId,
  fechaIngresoPreseleccionada,
  modoSinReserva = false,
  soloReserva = false,
  onCerrar,
  onExito,
}) => {
  const {
    estado,
    registrarIngresoOReserva,
    obtenerHabitacionesDisponiblesParaRango,
    cotizarTarifaParaRango,
  } = usePms();

  const huespedExistente = reservaInicial
    ? estado.huespedes.find((h) => h.id === reservaInicial.huespedId)
    : undefined;

  // Permite elegir en el momento entre "Solo reserva" o "Ingreso inmediato" cuando viene de una celda libre
  const [esSoloReserva, setEsSoloReserva] = useState<boolean>(soloReserva);
  const [huespedSeleccionadoId, setHuespedSeleccionadoId] = useState<string>(
    huespedExistente?.id || ''
  );
  const [nombre, setNombre] = useState(huespedExistente?.nombre || '');
  const [apellido, setApellido] = useState(huespedExistente?.apellido || '');
  const [tipoDocumento, setTipoDocumento] = useState<Huesped['tipoDocumento']>(
    huespedExistente?.tipoDocumento || 'DNI'
  );
  const [numeroDocumento, setNumeroDocumento] = useState(
    huespedExistente?.numeroDocumento || ''
  );
  const [nacionalidad, setNacionalidad] = useState(huespedExistente?.nacionalidad || 'Argentina');
  const [telefono, setTelefono] = useState(huespedExistente?.telefono || '');
  const [correo, setCorreo] = useState(huespedExistente?.correo || '');
  const [condicionIva, setCondicionIva] = useState<Huesped['condicionIva']>(
    huespedExistente?.condicionIva || 'Consumidor final'
  );
  const [cuit, setCuit] = useState(huespedExistente?.cuit || '');
  const [preferencias, setPreferencias] = useState(huespedExistente?.preferencias || '');

  const [fechaIngreso, setFechaIngreso] = useState(
    reservaInicial?.fechaIngreso || fechaIngresoPreseleccionada || estado.config.fechaOperativa
  );
  const [fechaSalida, setFechaSalida] = useState(
    reservaInicial?.fechaSalida ||
      sumarDias(fechaIngresoPreseleccionada || estado.config.fechaOperativa, 2)
  );
  const [cantidadHuespedes, setCantidadHuespedes] = useState(
    reservaInicial?.cantidadHuespedes || 1
  );

  const habitacionesDisponibles = useMemo(
    () => obtenerHabitacionesDisponiblesParaRango(fechaIngreso, fechaSalida, reservaInicial?.id),
    [fechaIngreso, fechaSalida, reservaInicial?.id, estado.reservas, estado.habitaciones]
  );

  const [habitacionId, setHabitacionId] = useState(
    reservaInicial?.habitacionId ||
      habitacionPreseleccionadaId ||
      habitacionesDisponibles[0]?.id ||
      ''
  );

  const habitacionActual = estado.habitaciones.find((h) => h.id === habitacionId);

  const [tipoDesayuno, setTipoDesayuno] = useState<TipoDesayuno>(
    reservaInicial?.tipoDesayuno || 'Desayuno continental'
  );
  const tarifaBaseSeleccionada =
    habitacionActual?.tarifaBase || estado.config.tarifasPorTipo['Doble matrimonial'];

  const ocupacionFechaIngreso = useMemo(
    () => calcularOcupacionPorFecha(estado.habitaciones, estado.reservas, fechaIngreso),
    [estado.habitaciones, estado.reservas, fechaIngreso]
  );

  const cotizacionDinamica = useMemo(
    () => cotizarTarifaParaRango(tarifaBaseSeleccionada, fechaIngreso, fechaSalida),
    [cotizarTarifaParaRango, tarifaBaseSeleccionada, fechaIngreso, fechaSalida]
  );

  const tarifaEditadaManualRef = useRef(false);
  const [tarifaNoche, setTarifaNoche] = useState<number>(() =>
    reservaInicial?.tarifaNoche ?? cotizacionDinamica.tarifaFinal
  );
  const [origen, setOrigen] = useState<OrigenReserva>(
    reservaInicial?.origen || (modoSinReserva ? 'Sin reserva' : 'Recepción directa')
  );
  const [garantiaTarjeta, setGarantiaTarjeta] = useState(
    reservaInicial?.garantiaTarjeta || 'Visa terminada en '
  );
  const [numeroLlave, setNumeroLlave] = useState(
    reservaInicial?.numeroLlave ||
      (habitacionActual ? `T-${habitacionActual.numero}A` : 'T-101A')
  );
  const [recordatoriosEntregados, setRecordatoriosEntregados] = useState(
    reservaInicial?.recordatoriosEntregados ?? true
  );
  const [observaciones, setObservaciones] = useState(reservaInicial?.observaciones || '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reservaInicial && !tarifaEditadaManualRef.current) {
      setTarifaNoche(cotizacionDinamica.tarifaFinal);
    }
  }, [reservaInicial, cotizacionDinamica.tarifaFinal]);

  useEffect(() => {
    if (habitacionesDisponibles.length === 0) {
      if (habitacionId !== '') setHabitacionId('');
      return;
    }
    const sigueDisponible = habitacionesDisponibles.some((h) => h.id === habitacionId);
    if (!sigueDisponible) {
      const primera = habitacionesDisponibles[0];
      setHabitacionId(primera.id);
      if (!reservaInicial && !tarifaEditadaManualRef.current) {
        const cotiz = cotizarTarifaParaRango(primera.tarifaBase, fechaIngreso, fechaSalida);
        setTarifaNoche(cotiz.tarifaFinal);
      }
      setNumeroLlave(`T-${primera.numero}A`);
    }
  }, [
    habitacionesDisponibles,
    habitacionId,
    reservaInicial,
    cotizarTarifaParaRango,
    fechaIngreso,
    fechaSalida,
  ]);

  const detalleDesayuno = obtenerDetalleDesayuno(tipoDesayuno);

  const aplicarHuespedExistente = (id: string) => {
    setHuespedSeleccionadoId(id);
    const encontrado = estado.huespedes.find((h) => h.id === id);
    if (!encontrado) return;
    setNombre(encontrado.nombre);
    setApellido(encontrado.apellido);
    setTipoDocumento(encontrado.tipoDocumento);
    setNumeroDocumento(encontrado.numeroDocumento);
    setNacionalidad(encontrado.nacionalidad);
    setTelefono(encontrado.telefono);
    setCorreo(encontrado.correo);
    setCondicionIva(encontrado.condicionIva);
    setCuit(encontrado.cuit || '');
    setPreferencias(encontrado.preferencias);
  };

  const cambiarHabitacion = (nuevoId: string) => {
    setHabitacionId(nuevoId);
    const hab = estado.habitaciones.find((h) => h.id === nuevoId);
    if (hab) {
      if (!reservaInicial) {
        tarifaEditadaManualRef.current = false;
        const cotiz = cotizarTarifaParaRango(hab.tarifaBase, fechaIngreso, fechaSalida);
        setTarifaNoche(cotiz.tarifaFinal);
      }
      setNumeroLlave(`T-${hab.numero}A`);
    }
  };

  const manejarEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nombre.trim() || !apellido.trim() || !numeroDocumento.trim()) {
      setError('Completá nombre, apellido y número de documento del huésped.');
      return;
    }
    if (!habitacionId) {
      setError('Seleccioná una habitación disponible.');
      return;
    }
    if (!esSoloReserva && !garantiaTarjeta.trim()) {
      setError('Registrá la tarjeta o medio de garantía para formalizar el ingreso.');
      return;
    }

    const res = registrarIngresoOReserva({
      reservaExistenteId: reservaInicial?.id,
      huesped: {
        id: huespedSeleccionadoId || huespedExistente?.id,
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        tipoDocumento,
        numeroDocumento: numeroDocumento.trim(),
        nacionalidad: nacionalidad.trim() || 'Argentina',
        telefono: telefono.trim(),
        correo: correo.trim(),
        cuit: cuit.trim() || undefined,
        condicionIva,
        preferencias: preferencias.trim(),
        notas: huespedExistente?.notas || '',
        frecuente: huespedExistente?.frecuente || false,
      },
      habitacionId,
      fechaIngreso,
      fechaSalida,
      cantidadHuespedes,
      origen,
      tipoDesayuno,
      tarifaNoche,
      garantiaTarjeta: garantiaTarjeta.trim(),
      numeroLlave: numeroLlave.trim(),
      recordatoriosEntregados,
      observaciones: observaciones.trim(),
      soloReserva: esSoloReserva,
    });

    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    onExito(res.mensaje);
    onCerrar();
  };

  const noches = Math.max(1, diferenciaDias(fechaIngreso, fechaSalida));
  const formId = 'form-ingreso-reserva-drawer';

  return (
    <SideDrawer
      abierto
      onCerrar={onCerrar}
      etiquetaSuperior={
        reservaInicial
          ? `Confirmación de ingreso · ${reservaInicial.codigo}`
          : esSoloReserva
          ? 'Nueva reserva en grilla'
          : 'Ingreso directo sin reserva'
      }
      titulo={
        esSoloReserva
          ? 'Nueva reserva de alojamiento'
          : reservaInicial
          ? `Ingreso · Hab. ${habitacionActual?.numero || ''}`
          : 'Ingreso directo sin reserva'
      }
      subtitulo={
        esSoloReserva
          ? 'Asigná habitación, fechas, desayuno y titular para bloquear el cupo.'
          : 'Verificá identidad, desayuno, garantía, llave y recordatorios del hotel.'
      }
      ancho="xl"
      accionesCabecera={
        <DocumentScannerPopover
          onAplicarLectura={(datos) => {
            setHuespedSeleccionadoId('');
            setNombre(datos.nombre);
            setApellido(datos.apellido);
            setTipoDocumento(datos.tipoDocumento);
            setNumeroDocumento(datos.numeroDocumento);
            setNacionalidad(datos.nacionalidad);
          }}
        />
      }
      accionesPie={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total alojamiento ({noches} {noches === 1 ? 'noche' : 'noches'}):{' '}
            <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
              {formatearMoneda(noches * tarifaNoche)}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCerrar}
              className="flex min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={formId}
              className="flex min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {esSoloReserva ? 'Confirmar reserva' : 'Confirmar ingreso y entregar llave'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={manejarEnvio} className="space-y-4">
        {/* Selector rápido Reserva vs Ingreso directo cuando se crea desde la grilla */}
        {!reservaInicial && (
          <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setEsSoloReserva(true);
                if (origen === 'Sin reserva') setOrigen('Recepción directa');
              }}
              className={`min-h-[38px] sm:min-h-[32px] rounded text-xs font-medium transition-colors ${
                esSoloReserva
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Solo reserva
            </button>
            <button
              type="button"
              onClick={() => {
                setEsSoloReserva(false);
                if (!reservaInicial) setOrigen('Sin reserva');
              }}
              className={`min-h-[38px] sm:min-h-[32px] rounded text-xs font-medium transition-colors ${
                !esSoloReserva
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Ingreso inmediato (sin reserva)
            </button>
          </div>
        )}

        {!reservaInicial && (
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Cargar ficha de huésped existente (opcional)
            </label>
            <select
              value={huespedSeleccionadoId}
              onChange={(e) => aplicarHuespedExistente(e.target.value)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Nuevo huésped</option>
              {estado.huespedes.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.apellido}, {h.nombre} ({h.tipoDocumento} {h.numeroDocumento})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nombre *
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Apellido *
            </label>
            <input
              type="text"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              required
            />
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tipo
              </label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value as Huesped['tipoDocumento'])}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="DNI">DNI</option>
                <option value="Pasaporte">Pasaporte</option>
                <option value="Cédula">Cédula</option>
              </select>
            </div>
            <div className="col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Número *
              </label>
              <input
                type="text"
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                required
              />
            </div>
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
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Condición tributaria
            </label>
            <select
              value={condicionIva}
              onChange={(e) => setCondicionIva(e.target.value as Huesped['condicionIva'])}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Consumidor final">Consumidor final</option>
              <option value="Responsable inscripto">Responsable inscripto</option>
              <option value="Monotributista">Monotributista</option>
              <option value="Exento">Exento</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Ingreso
            </label>
            <input
              type="date"
              value={fechaIngreso}
              onChange={(e) => {
                const nuevaIngreso = e.target.value;
                setFechaIngreso(nuevaIngreso);
                if (nuevaIngreso && (!fechaSalida || nuevaIngreso >= fechaSalida)) {
                  setFechaSalida(sumarDias(nuevaIngreso, 1));
                }
              }}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Egreso
            </label>
            <input
              type="date"
              value={fechaSalida}
              onChange={(e) => setFechaSalida(e.target.value)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Huéspedes
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={cantidadHuespedes}
              onChange={(e) => {
                const v = Number(e.target.value);
                setCantidadHuespedes(Number.isFinite(v) ? Math.max(1, Math.min(5, Math.trunc(v))) : 1);
              }}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Origen
            </label>
            <select
              value={origen}
              onChange={(e) => setOrigen(e.target.value as OrigenReserva)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Recepción directa">Recepción directa</option>
              <option value="Sin reserva">Sin reserva</option>
              <option value="Motor web propio">Motor web propio</option>
              <option value="Booking">Booking</option>
              <option value="Despegar">Despegar</option>
              <option value="Expedia">Expedia</option>
              <option value="Agencia corporativa">Agencia corporativa</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Habitación asignada ({noches} {noches === 1 ? 'noche' : 'noches'})
            </label>
            <select
              value={habitacionId}
              onChange={(e) => cambiarHabitacion(e.target.value)}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {habitacionesDisponibles.map((h) => (
                <option
                  key={h.id}
                  value={h.id}
                  disabled={!esTipoCompatibleConCapacidad(h.tipo, cantidadHuespedes)}
                >
                  Hab. {h.numero} · {h.tipo} ({h.estado}) · {formatearMoneda(h.tarifaBase)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tarifa por noche (ARS)
            </label>
            <input
              type="number"
              min={0}
              step={500}
              value={tarifaNoche}
              onChange={(e) => {
                const v = Number(e.target.value);
                tarifaEditadaManualRef.current = true;
                setTarifaNoche(Number.isFinite(v) ? Math.max(0, v) : 0);
              }}
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Desglose de tarifa dinámica por ocupación o temporada */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <TrendingUp className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>
              Base <strong className="font-mono-tabular">{formatearMoneda(cotizacionDinamica.tarifaBase)}</strong> · Ocupación del día{' '}
              <strong className="font-mono-tabular">{ocupacionFechaIngreso.porcentaje}%</strong>
            </span>
            {cotizacionDinamica.reglasAplicadas.length > 0 ? (
              <span className="text-slate-800 dark:text-slate-100 font-medium">
                · Reglas:{' '}
                {cotizacionDinamica.reglasAplicadas
                  .map(
                    (r) => `${r.nombre} (${r.impactoPorcentaje > 0 ? '+' : ''}${r.impactoPorcentaje}%)`
                  )
                  .join(', ')}{' '}
                → <strong className="font-mono-tabular">{formatearMoneda(cotizacionDinamica.tarifaFinal)}</strong>
              </span>
            ) : (
              <span>· Sin recargos ni descuentos activos para estas fechas.</span>
            )}
          </div>
          {tarifaNoche !== cotizacionDinamica.tarifaFinal && (
            <button
              type="button"
              onClick={() => {
                tarifaEditadaManualRef.current = false;
                setTarifaNoche(cotizacionDinamica.tarifaFinal);
              }}
              className="font-semibold text-blue-700 hover:underline dark:text-blue-400 shrink-0"
            >
              Aplicar sugerida ({formatearMoneda(cotizacionDinamica.tarifaFinal)})
            </button>
          )}
        </div>

        {/* Tipo de desayuno detallado */}
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Coffee className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span>Régimen de desayuno</span>
            </label>
            <select
              value={tipoDesayuno}
              onChange={(e) => setTipoDesayuno(e.target.value as TipoDesayuno)}
              aria-label="Tipo de desayuno"
              className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Sin desayuno">Sin desayuno (solo alojamiento)</option>
              {TIPOS_DESAYUNO_DETALLE.map((d) => (
                <option key={d.tipo} value={d.tipo}>
                  {d.tipo} ({formatearMoneda(estado.config.tarifasDesayuno[d.tipo])}/pers.)
                </option>
              ))}
            </select>
          </div>
          {detalleDesayuno ? (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Incluye:</strong> {detalleDesayuno.contenido}{' '}
              <span className="text-slate-500 dark:text-slate-400">
                ({detalleDesayuno.notaServicio})
              </span>
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estadía sin desayuno incluido; podrá cargarse como consumo extra si el huésped lo solicita.
            </p>
          )}
        </div>

        {habitacionActual &&
          !esSoloReserva &&
          (habitacionActual.estado === 'Libre y sucia' || habitacionActual.estado === 'En limpieza') && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Atención: la habitación {habitacionActual.numero} figura actualmente como{' '}
                <strong>{habitacionActual.estado}</strong>. Podés cambiarla por otra limpia o confirmar
                con Gobernanta antes de entregar la llave.
              </span>
            </div>
          )}

        {!esSoloReserva && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <CreditCard className="h-3.5 w-3.5" />
                Tarjeta de garantía *
              </label>
              <input
                type="text"
                value={garantiaTarjeta}
                onChange={(e) => setGarantiaTarjeta(e.target.value)}
                placeholder="Ej.: Visa terminada en 4821"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <KeyRound className="h-3.5 w-3.5" />
                Llave / tarjeta magnética
              </label>
              <input
                type="text"
                value={numeroLlave}
                onChange={(e) => setNumeroLlave(e.target.value)}
                placeholder="Ej.: T-101A / T-101B"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordatoriosEntregados}
                  onChange={(e) => setRecordatoriosEntregados(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  Informé horarios (Ingreso {estado.config.horaIngreso} · Egreso{' '}
                  {estado.config.horaEgreso} · Desayuno {estado.config.horarioDesayuno}), régimen{' '}
                  <strong>{tipoDesayuno}</strong>, clave de red inalámbrica y servicios incluidos.
                </span>
              </label>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Observaciones de la estadía
          </label>
          <input
            type="text"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Notas internas de recepción, cochera, horarios especiales..."
            className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}
      </form>
    </SideDrawer>
  );
};

interface CheckOutModalProps {
  reserva: Reserva;
  onCerrar: () => void;
  onExito: (mensaje: string) => void;
}

export const CheckOutModal: React.FC<CheckOutModalProps> = ({ reserva, onCerrar, onExito }) => {
  const { estado, agregarCargo, registrarPagoYComprobante, registrarEgreso } = usePms();

  const huesped = useMemo(
    () => estado.huespedes.find((h) => h.id === reserva.huespedId),
    [estado.huespedes, reserva.huespedId]
  );
  const habitacion = useMemo(
    () => estado.habitaciones.find((h) => h.id === reserva.habitacionId),
    [estado.habitaciones, reserva.habitacionId]
  );
  const cargosReserva = useMemo(
    () => estado.cargos.filter((c) => c.reservaId === reserva.id),
    [estado.cargos, reserva.id]
  );
  const pagosReserva = useMemo(
    () => estado.pagos.filter((p) => p.reservaId === reserva.id),
    [estado.pagos, reserva.id]
  );

  const totalCargos = useMemo(
    () => cargosReserva.reduce((acc, c) => acc + c.total, 0),
    [cargosReserva]
  );
  const totalPagos = useMemo(
    () => pagosReserva.reduce((acc, p) => acc + p.monto, 0),
    [pagosReserva]
  );
  const saldoPendiente = Math.max(0, totalCargos - totalPagos);

  const [medioPago, setMedioPago] = useState<MedioPago>('Tarjeta de crédito');
  const [tipoFactura, setTipoFactura] = useState<TipoFactura>(
    huesped?.condicionIva === 'Responsable inscripto' ? 'Factura A' : 'Factura B'
  );
  const [referenciaPago, setReferenciaPago] = useState('Liquidación de egreso');
  const [extraFrigobar, setExtraFrigobar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const agregarFrigobarRapido = () => {
    const monto = estado.config.adicionalesSugeridos['Frigobar'];
    agregarCargo(reserva.id, 'Frigobar', 'Consumo frigobar declarado al egreso', 1, monto);
    setExtraFrigobar(true);
  };

  const cobrarYFinalizar = () => {
    setError(null);
    if (saldoPendiente > 0) {
      registrarPagoYComprobante({
        reservaId: reserva.id,
        monto: saldoPendiente,
        medioPago,
        referencia: referenciaPago,
        emitirFactura: tipoFactura,
        detalleFactura: `Liquidación estadía ${reserva.codigo} · Habitación ${habitacion?.numero ?? ''}`,
      });
    }
    const res = registrarEgreso(reserva.id, true);
    if (!res.ok) {
      setError(res.mensaje);
      return;
    }
    onExito(res.mensaje);
    onCerrar();
  };

  return (
    <SideDrawer
      abierto
      onCerrar={onCerrar}
      etiquetaSuperior={`Cierre de estadía · ${reserva.codigo}`}
      titulo={`Egreso · Habitación ${habitacion?.numero || ''}`}
      subtitulo={`${huesped ? `${huesped.nombre} ${huesped.apellido}` : reserva.codigo} · ${
        reserva.tipoDesayuno
      } · ${huesped?.condicionIva || 'Consumidor final'}`}
      ancho="lg"
      accionesPie={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={onCerrar}
            className="flex min-h-[44px] sm:min-h-[36px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={cobrarYFinalizar}
            className="flex min-h-[44px] sm:min-h-[36px] items-center justify-center rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {saldoPendiente > 0
              ? `Cobrar ${formatearMoneda(saldoPendiente)}, emitir ${tipoFactura} y egresar`
              : 'Confirmar egreso y avisar a limpieza'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-md border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-md bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            <span>Consumos registrados ({cargosReserva.length})</span>
            {!extraFrigobar && (
              <button
                type="button"
                onClick={agregarFrigobarRapido}
                className="text-blue-700 hover:underline dark:text-blue-400"
              >
                + Sumar frigobar ({formatearMoneda(estado.config.adicionalesSugeridos['Frigobar'])})
              </button>
            )}
          </div>
          <div className="max-h-52 scroll-tactil divide-y divide-slate-100 dark:divide-slate-800">
            {cargosReserva.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-3 py-2 text-xs">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">{c.descripcion}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {c.fecha} · {c.categoria} ({c.cantidad} u.)
                  </p>
                </div>
                <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                  {formatearMoneda(c.total)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-slate-200 bg-slate-200 text-xs dark:border-slate-800 dark:bg-slate-800">
          <div className="bg-slate-50 p-3 dark:bg-slate-900">
            <span className="text-slate-500 dark:text-slate-400 block">Total cargos</span>
            <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatearMoneda(totalCargos)}
            </span>
          </div>
          <div className="bg-slate-50 p-3 dark:bg-slate-900">
            <span className="text-slate-500 dark:text-slate-400 block">Pagos previos</span>
            <span className="font-mono-tabular text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              {formatearMoneda(totalPagos)}
            </span>
          </div>
          <div className="bg-slate-50 p-3 dark:bg-slate-900">
            <span className="text-slate-500 dark:text-slate-400 block">Saldo a cobrar</span>
            <span
              className={`font-mono-tabular text-sm font-bold ${
                saldoPendiente > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {formatearMoneda(saldoPendiente)}
            </span>
          </div>
        </div>

        {saldoPendiente > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-md border border-slate-200 p-3 dark:border-slate-800">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Medio de pago
              </label>
              <select
                value={medioPago}
                onChange={(e) => setMedioPago(e.target.value as MedioPago)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                <option value="Tarjeta de débito">Tarjeta de débito</option>
                <option value="Efectivo">Efectivo</option>
                <option value="Transferencia bancaria">Transferencia bancaria</option>
                <option value="Billetera virtual">Billetera virtual</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <Receipt className="h-3.5 w-3.5" />
                Comprobante fiscal
              </label>
              <select
                value={tipoFactura}
                onChange={(e) => setTipoFactura(e.target.value as TipoFactura)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Factura A">Factura A</option>
                <option value="Factura B">Factura B</option>
                <option value="Factura C">Factura C</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Referencia
              </label>
              <input
                type="text"
                value={referenciaPago}
                onChange={(e) => setReferenciaPago(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>La cuenta corriente está saldada. Podés liberar la habitación directamente.</span>
          </div>
        )}

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Al confirmar el egreso, la habitación {habitacion?.numero} pasará automáticamente a estado{' '}
          <strong>Libre y sucia</strong> y se enviará un aviso a Gobernanta / Limpieza.
        </p>

        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}
      </div>
    </SideDrawer>
  );
};
