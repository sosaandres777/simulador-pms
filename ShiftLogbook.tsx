import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  MessageSquareWarning,
  Plus,
  X,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { EntradaNovedad, RegistroQueja, TurnoRecepcion } from '../types/pms';
import { obtenerTurnoActualSegunHora } from '../utils/dates';
import { SideDrawer } from './SideDrawer';

export const ShiftLogbook: React.FC = () => {
  const {
    estado,
    agregarNovedad,
    alternarNovedadResuelta,
    registrarProtocoloQueja,
    alternarSeguimientoQueja,
  } = usePms();

  const [categoria, setCategoria] = useState<EntradaNovedad['categoria']>('Recepción');
  const [turno, setTurno] = useState<TurnoRecepcion>(() => obtenerTurnoActualSegunHora());
  const [autor, setAutor] = useState('Recepción titular');
  const [habitacionNumero, setHabitacionNumero] = useState('');
  const [horaDespertador, setHoraDespertador] = useState('07:00');
  const [mensaje, setMensaje] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todas' | 'pendientes' | 'resueltas'>('todas');
  const [filtroCategoria, setFiltroCategoria] = useState<'todas' | 'Despertador' | 'Queja / reclamo'>('todas');

  // Protocolo guiado de manejo de quejas en panel lateral
  const [drawerQuejaAbierto, setDrawerQuejaAbierto] = useState(false);
  const estadiasAlojadas = useMemo(
    () =>
      estado.reservas.filter(
        (r) => r.estado === 'Alojado' || r.estado === 'Egreso del día'
      ),
    [estado.reservas]
  );
  const [qReservaId, setQReservaId] = useState(estadiasAlojadas[0]?.id || '');
  const [qMotivo, setQMotivo] = useState<RegistroQueja['motivo']>('Ruido');
  const [qDescripcion, setQDescripcion] = useState('');
  const [qDisculpas, setQDisculpas] = useState(true);
  const [qAccionHab, setQAccionHab] = useState<RegistroQueja['accionHabitacion']>(
    'Reubicación manteniendo tarifa'
  );
  const [qNuevaHabId, setQNuevaHabId] = useState('');
  const [qCortesia, setQCortesia] = useState(
    'Servicio de lavado y planchado sin cargo + disculpas formales'
  );
  const [qOperador, setQOperador] = useState('Recepción titular');
  const [avisoToast, setAvisoToast] = useState<{ ok: boolean; texto: string } | null>(null);
  const timerToastRef = useRef<number | null>(null);

  const habitacionesLimpiasLibres = useMemo(
    () => estado.habitaciones.filter((h) => h.estado === 'Libre y limpia'),
    [estado.habitaciones]
  );

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );
  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );

  useEffect(() => {
    if (!estadiasAlojadas.some((r) => r.id === qReservaId)) {
      setQReservaId(estadiasAlojadas[0]?.id || '');
    }
  }, [estadiasAlojadas, qReservaId]);

  useEffect(() => {
    if (qNuevaHabId && !habitacionesLimpiasLibres.some((h) => h.id === qNuevaHabId)) {
      setQNuevaHabId(habitacionesLimpiasLibres[0]?.id || '');
    }
  }, [habitacionesLimpiasLibres, qNuevaHabId]);

  useEffect(() => {
    return () => {
      if (timerToastRef.current) window.clearTimeout(timerToastRef.current);
    };
  }, []);

  const novedadesFiltradas = useMemo(
    () =>
      estado.novedades.filter((n) => {
        if (filtroEstado === 'pendientes' && n.resuelta) return false;
        if (filtroEstado === 'resueltas' && !n.resuelta) return false;
        if (filtroCategoria !== 'todas' && n.categoria !== filtroCategoria) return false;
        return true;
      }),
    [estado.novedades, filtroEstado, filtroCategoria]
  );

  const despertadoresPendientes = useMemo(
    () => estado.novedades.filter((n) => n.categoria === 'Despertador' && !n.resuelta),
    [estado.novedades]
  );

  const manejarEnviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mensaje.trim()) return;
    agregarNovedad({
      categoria,
      turno,
      autor,
      habitacionNumero: habitacionNumero || undefined,
      horaDespertador: categoria === 'Despertador' ? horaDespertador : undefined,
      mensaje:
        categoria === 'Despertador' && horaDespertador
          ? `Despertador programado ${horaDespertador} hs · ${mensaje}`
          : mensaje,
    });
    setMensaje('');
    setHabitacionNumero('');
  };

  const manejarRegistrarQueja = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qReservaId || !qDescripcion.trim()) return;
    const habDestinoFinal =
      qAccionHab === 'Misma habitación'
        ? undefined
        : qNuevaHabId || habitacionesLimpiasLibres[0]?.id;

    const r = registrarProtocoloQueja({
      reservaId: qReservaId,
      motivo: qMotivo,
      descripcion: qDescripcion,
      disculpasRegistradas: qDisculpas,
      accionHabitacion: qAccionHab,
      nuevaHabitacionId: habDestinoFinal,
      atencionPerjuicio: qCortesia,
      operador: qOperador,
    });
    if (timerToastRef.current) window.clearTimeout(timerToastRef.current);
    setAvisoToast({ ok: r.ok, texto: r.mensaje });
    timerToastRef.current = window.setTimeout(() => {
      setAvisoToast(null);
      timerToastRef.current = null;
    }, 5000);
    if (r.ok) {
      setDrawerQuejaAbierto(false);
      setQDescripcion('');
    }
  };

  const formQuejaId = 'form-protocolo-queja-drawer';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Libro de novedades, despertadores y quejas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pase de guardia entre turnos, pedidos de despertador y protocolo de reclamos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setQReservaId(estadiasAlojadas[0]?.id || '');
              setQNuevaHabId(habitacionesLimpiasLibres[0]?.id || '');
              setDrawerQuejaAbierto(true);
            }}
            className="inline-flex min-h-[42px] sm:min-h-[34px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-amber-700 px-3.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <MessageSquareWarning className="h-3.5 w-3.5" />
            <span>Protocolo de queja o reclamo</span>
          </button>

          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 w-full sm:w-auto dark:border-slate-800 dark:bg-slate-900">
            {(['todas', 'pendientes', 'resueltas'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltroEstado(f)}
                className={`min-h-[36px] sm:min-h-[28px] rounded px-2.5 text-xs font-medium capitalize transition-colors ${
                  filtroEstado === f
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {avisoToast && (
        <div
          className={`flex items-center justify-between rounded-md border px-3.5 py-2 text-xs font-medium ${
            avisoToast.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{avisoToast.texto}</span>
          <button type="button" onClick={() => setAvisoToast(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {(despertadoresPendientes.length > 0 || estado.quejas.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {despertadoresPendientes.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0F172A]">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                <AlarmClock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                Despertadores activos ({despertadoresPendientes.length})
              </h3>
              <div className="space-y-1.5 text-xs">
                {despertadoresPendientes.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <span>
                      <strong className="font-mono-tabular">
                        {d.horaDespertador || 'Programado'} · Hab. {d.habitacionNumero || '-'}
                      </strong>{' '}
                      — {d.mensaje}
                    </span>
                    <button
                      type="button"
                      onClick={() => alternarNovedadResuelta(d.id)}
                      className="min-h-[34px] sm:min-h-[26px] rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium hover:bg-slate-100 shrink-0 dark:border-slate-700 dark:bg-slate-900"
                    >
                      Cumplido
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {estado.quejas.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/20">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-950 dark:text-amber-200 mb-2">
                <AlertTriangle className="h-4 w-4" />
                Seguimiento de reclamos y cortesías ({estado.quejas.length})
              </h3>
              <div className="space-y-1.5 text-xs">
                {estado.quejas.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded border border-amber-200 bg-white px-3 py-2 dark:border-amber-900/40 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {q.huespedNombre} · {q.motivo} (Hab. {q.habitacionOrigenNumero}
                        {q.habitacionDestinoNumero ? ` → Hab. ${q.habitacionDestinoNumero}` : ''})
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {q.accionHabitacion} · Atención: {q.atencionPerjuicio}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => alternarSeguimientoQueja(q.id)}
                      className={`min-h-[36px] sm:min-h-[28px] rounded border px-2.5 text-[11px] font-medium shrink-0 ${
                        q.seguimientoCompletado
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                      }`}
                    >
                      {q.seguimientoCompletado ? 'Seguimiento OK' : 'Marcar seguimiento'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <form
          onSubmit={manejarEnviar}
          className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 h-fit dark:border-slate-800 dark:bg-[#0F172A]"
        >
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Plus className="h-4 w-4" />
            Nueva anotación o despertador
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Área / categoría
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as EntradaNovedad['categoria'])}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Recepción">Recepción</option>
                <option value="Despertador">Despertador</option>
                <option value="Queja / reclamo">Queja / reclamo</option>
                <option value="Limpieza">Limpieza</option>
                <option value="Mantenimiento">Mantenimiento</option>
                <option value="Facturación">Facturación</option>
                <option value="Movimiento de habitación">Movimiento de habitación</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Turno
              </label>
              <select
                value={turno}
                onChange={(e) => setTurno(e.target.value as TurnoRecepcion)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Mañana">Mañana</option>
                <option value="Tarde">Tarde</option>
                <option value="Noche">Noche</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Operador
              </label>
              <input
                type="text"
                value={autor}
                onChange={(e) => setAutor(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Habitación (opcional)
              </label>
              <select
                value={habitacionNumero}
                onChange={(e) => setHabitacionNumero(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">General</option>
                {estado.habitaciones.map((h) => (
                  <option key={h.id} value={h.numero}>
                    Hab. {h.numero}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {categoria === 'Despertador' && (
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Hora de despertador solicitada
              </label>
              <input
                type="time"
                value={horaDespertador}
                onChange={(e) => setHoraDespertador(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Detalle para el siguiente turno *
            </label>
            <textarea
              rows={3}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              required
              placeholder={
                categoria === 'Despertador'
                  ? 'Ej.: Llamar a la 203 y confirmar desayuno temprano.'
                  : 'Ej.: El pasajero de la 203 solicita factura a nombre de...'
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            className="min-h-[42px] sm:min-h-[34px] w-full rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Guardar en el Libro de Novedades
          </button>
        </form>

        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400 mr-1">Filtrar:</span>
            {(['todas', 'Despertador', 'Queja / reclamo'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFiltroCategoria(cat)}
                className={`min-h-[36px] sm:min-h-[28px] rounded border px-2.5 font-medium ${
                  filtroCategoria === cat
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat === 'todas' ? 'Todas las áreas' : cat}
              </button>
            ))}
          </div>

          {novedadesFiltradas.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
              No hay novedades registradas con el filtro actual.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F172A]">
              {novedadesFiltradas.map((nov) => (
                <div
                  key={nov.id}
                  className={`p-3.5 transition-colors ${nov.resuelta ? 'opacity-65' : ''}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {nov.categoria}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Turno {nov.turno}</span>
                        {nov.habitacionNumero && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                              Hab. {nov.habitacionNumero}
                            </span>
                          </>
                        )}
                        {nov.horaDespertador && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-semibold text-amber-700 dark:text-amber-400">
                              {nov.horaDespertador} hs
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{nov.fechaHora}</span>
                        <span aria-hidden="true">·</span>
                        <span>{nov.autor}</span>
                      </div>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed ${
                          nov.resuelta
                            ? 'line-through text-slate-500 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {nov.mensaje}
                      </p>
                      {nov.seguimientoPendiente && !nov.resuelta && (
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Seguimiento requerido: {nov.seguimientoPendiente}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => alternarNovedadResuelta(nov.id)}
                      className={`inline-flex min-h-[40px] sm:min-h-[30px] items-center justify-center gap-1.5 rounded border px-3 text-xs font-medium shrink-0 transition-colors ${
                        nov.resuelta
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {nov.resuelta ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Resuelta</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3.5 w-3.5" />
                          <span>Marcar resuelta</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Panel lateral de Protocolo Guiado de Quejas o Reclamos */}
      <SideDrawer
        abierto={drawerQuejaAbierto}
        onCerrar={() => setDrawerQuejaAbierto(false)}
        etiquetaSuperior="Atención al huésped"
        titulo="Protocolo guiado de quejas y reclamos"
        subtitulo="Escucha y disculpas, reubicación sin recargo, cortesía y seguimiento entre turnos."
        ancho="lg"
        accionesPie={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => setDrawerQuejaAbierto(false)}
              className="min-h-[42px] sm:min-h-[34px] rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={formQuejaId}
              className="min-h-[42px] sm:min-h-[34px] rounded-md bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Aplicar protocolo y registrar en novedades
            </button>
          </div>
        }
      >
        <form id={formQuejaId} onSubmit={manejarRegistrarQueja} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                1. Huésped alojado afectado *
              </label>
              <select
                value={qReservaId}
                onChange={(e) => setQReservaId(e.target.value)}
                required
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {estadiasAlojadas.map((r) => {
                  const h = mapaHuespedes.get(r.huespedId);
                  const hab = mapaHabitaciones.get(r.habitacionId);
                  return (
                    <option key={r.id} value={r.id}>
                      Hab. {hab?.numero} · {h ? `${h.apellido}, ${h.nombre}` : r.codigo}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Motivo del reclamo
              </label>
              <select
                value={qMotivo}
                onChange={(e) => setQMotivo(e.target.value as RegistroQueja['motivo'])}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Ruido">Ruido molesto</option>
                <option value="Olor">Olor en la habitación</option>
                <option value="Falla técnica en habitación">Falla técnica en habitación</option>
                <option value="Limpieza">Observación de limpieza</option>
                <option value="Otro">Otro inconveniente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Detalle de lo manifestado por el huésped *
            </label>
            <textarea
              rows={2}
              value={qDescripcion}
              onChange={(e) => setQDescripcion(e.target.value)}
              required
              placeholder="Ej.: Refiere ruido de cañerías y solicita una habitación más silenciosa."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <label className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50 cursor-pointer">
            <input
              type="checkbox"
              checked={qDisculpas}
              onChange={(e) => setQDisculpas(e.target.checked)}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>
              <strong>Paso 2:</strong> Se ofreció escucha activa y disculpas formales en nombre del establecimiento.
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                3. Resolución sobre la habitación
              </label>
              <select
                value={qAccionHab}
                onChange={(e) =>
                  setQAccionHab(e.target.value as RegistroQueja['accionHabitacion'])
                }
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Reubicación manteniendo tarifa">
                  Reubicación manteniendo tarifa
                </option>
                <option value="Reubicación con mejora de categoría">
                  Reubicación con mejora de categoría (sin cargo)
                </option>
                <option value="Misma habitación">
                  Permanecer en la misma habitación con asistencia
                </option>
              </select>
            </div>

            {qAccionHab !== 'Misma habitación' && (
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nueva habitación libre y limpia
                </label>
                <select
                  value={qNuevaHabId}
                  onChange={(e) => setQNuevaHabId(e.target.value)}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {habitacionesLimpiasLibres.length === 0 ? (
                    <option value="">Sin habitaciones libres y limpias ahora</option>
                  ) : (
                    habitacionesLimpiasLibres.map((h) => (
                      <option key={h.id} value={h.id}>
                        Hab. {h.numero} · {h.tipo} (Piso {h.piso})
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                4. Atención de perjuicios / cortesía
              </label>
              <input
                type="text"
                value={qCortesia}
                onChange={(e) => setQCortesia(e.target.value)}
                placeholder="Ej.: Lavado/planchado sin cargo, desayuno buffet cortesía"
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Operador
              </label>
              <input
                type="text"
                value={qOperador}
                onChange={(e) => setQOperador(e.target.value)}
                className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </form>
      </SideDrawer>
    </div>
  );
};
