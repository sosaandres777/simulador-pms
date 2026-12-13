import React, { useEffect, useMemo, useRef, useState } from 'react';
import { History, MessageSquare, Plus, Save, Search, User } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { Huesped } from '../types/pms';
import { formatearMoneda } from '../utils/dates';
import { DocumentScannerPopover } from './DocumentScannerPopover';
import { GuestCommunicationPanel } from './GuestCommunicationPanel';

interface GuestDirectoryProps {
  huespedInicialId?: string | null;
}

const FORM_VACIO: Omit<Huesped, 'id'> = {
  nombre: '',
  apellido: '',
  tipoDocumento: 'DNI',
  numeroDocumento: '',
  nacionalidad: 'Argentina',
  telefono: '',
  correo: '',
  cuit: '',
  condicionIva: 'Consumidor final',
  preferencias: '',
  notas: '',
  frecuente: false,
};

function huespedAForm(h: Huesped | null): Omit<Huesped, 'id'> {
  if (!h) return FORM_VACIO;
  return {
    nombre: h.nombre,
    apellido: h.apellido,
    tipoDocumento: h.tipoDocumento,
    numeroDocumento: h.numeroDocumento,
    nacionalidad: h.nacionalidad,
    telefono: h.telefono,
    correo: h.correo,
    cuit: h.cuit || '',
    condicionIva: h.condicionIva,
    preferencias: h.preferencias,
    notas: h.notas,
    frecuente: h.frecuente,
  };
}

export const GuestDirectory: React.FC<GuestDirectoryProps> = ({ huespedInicialId }) => {
  const { estado, guardarHuesped } = usePms();
  const [busqueda, setBusqueda] = useState('');
  const [huespedActivoId, setHuespedActivoId] = useState<string>(
    huespedInicialId || estado.huespedes[0]?.id || ''
  );
  const [creandoNuevo, setCreandoNuevo] = useState(false);
  const [formModificado, setFormModificado] = useState(false);
  const [pestanaInferior, setPestanaInferior] = useState<'historial' | 'comunicacion'>('historial');
  const [reservaComunicacionId, setReservaComunicacionId] = useState<string>('');
  const [avisoCom, setAvisoCom] = useState<{ ok: boolean; texto: string } | null>(null);
  const timerGuardadoRef = useRef<number | null>(null);

  const huespedesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return estado.huespedes;
    return estado.huespedes.filter(
      (h) =>
        `${h.nombre} ${h.apellido}`.toLowerCase().includes(q) ||
        h.numeroDocumento.toLowerCase().includes(q) ||
        h.correo.toLowerCase().includes(q)
    );
  }, [estado.huespedes, busqueda]);

  const huespedSeleccionado = useMemo(() => {
    if (creandoNuevo) return null;
    return (
      estado.huespedes.find((h) => h.id === huespedActivoId) || huespedesFiltrados[0] || null
    );
  }, [creandoNuevo, estado.huespedes, huespedActivoId, huespedesFiltrados]);

  const [form, setForm] = useState<Omit<Huesped, 'id'>>(() => huespedAForm(huespedSeleccionado));
  const [guardadoOk, setGuardadoOk] = useState<string | null>(null);

  const actualizarForm = (parcial: Partial<Omit<Huesped, 'id'>>) => {
    setFormModificado(true);
    setForm((prev) => ({ ...prev, ...parcial }));
  };

  const seleccionarHuesped = (h: Huesped) => {
    setCreandoNuevo(false);
    setFormModificado(false);
    setHuespedActivoId(h.id);
    setForm(huespedAForm(h));
    setGuardadoOk(null);
  };

  useEffect(() => {
    if (huespedInicialId) {
      const h = estado.huespedes.find((g) => g.id === huespedInicialId);
      if (h) seleccionarHuesped(h);
    }
  }, [huespedInicialId, estado.huespedes]);

  useEffect(() => {
    if (creandoNuevo) return;
    const existe = estado.huespedes.find((h) => h.id === huespedActivoId);
    if (!existe) {
      const primero = estado.huespedes[0] || null;
      setHuespedActivoId(primero?.id || '');
      setFormModificado(false);
      setForm(huespedAForm(primero));
    } else if (!formModificado) {
      setForm(huespedAForm(existe));
    }
  }, [estado.huespedes, huespedActivoId, creandoNuevo, formModificado]);

  useEffect(() => {
    return () => {
      if (timerGuardadoRef.current) window.clearTimeout(timerGuardadoRef.current);
    };
  }, []);

  const iniciarNuevo = () => {
    setCreandoNuevo(true);
    setFormModificado(false);
    setForm(FORM_VACIO);
    setGuardadoOk(null);
  };

  const manejarGuardar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim() || !form.numeroDocumento.trim()) return;
    const idGuardado = guardarHuesped({
      id: creandoNuevo ? undefined : huespedSeleccionado?.id,
      ...form,
      cuit: form.cuit?.trim() || undefined,
    });
    setCreandoNuevo(false);
    setFormModificado(false);
    setHuespedActivoId(idGuardado);
    if (timerGuardadoRef.current) window.clearTimeout(timerGuardadoRef.current);
    setGuardadoOk('Ficha del huésped actualizada correctamente.');
    timerGuardadoRef.current = window.setTimeout(() => {
      setGuardadoOk(null);
      timerGuardadoRef.current = null;
    }, 4000);
  };

  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );

  const historialEstadias = useMemo(
    () =>
      huespedSeleccionado
        ? estado.reservas.filter((r) => r.huespedId === huespedSeleccionado.id)
        : [],
    [huespedSeleccionado, estado.reservas]
  );

  useEffect(() => {
    if (historialEstadias.length === 0) {
      setReservaComunicacionId('');
      return;
    }
    if (!historialEstadias.some((r) => r.id === reservaComunicacionId)) {
      const activa =
        historialEstadias.find((r) => r.estado !== 'Cancelada' && r.estado !== 'Egresado') ||
        historialEstadias[0];
      setReservaComunicacionId(activa.id);
    }
  }, [historialEstadias, reservaComunicacionId]);

  const reservaParaComunicacion = useMemo(
    () => historialEstadias.find((r) => r.id === reservaComunicacionId) || historialEstadias[0] || null,
    [historialEstadias, reservaComunicacionId]
  );

  const mensajesHuespedCount = useMemo(
    () =>
      huespedSeleccionado
        ? estado.mensajesHuesped.filter((m) => m.huespedId === huespedSeleccionado.id).length
        : 0,
    [estado.mensajesHuesped, huespedSeleccionado]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Ficha unificada de huéspedes
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Datos personales, lectura rápida de documento, condición tributaria, preferencias e historial.
          </p>
        </div>
        <button
          type="button"
          onClick={iniciarNuevo}
          className="flex min-h-[42px] sm:min-h-[34px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nuevo huésped</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="border-b border-slate-200 p-2.5 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-3 sm:top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por apellido, nombre o DNI..."
                className="h-10 sm:h-8 w-full rounded-md border border-slate-300 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="max-h-64 lg:max-h-[540px] scroll-tactil divide-y divide-slate-100 dark:divide-slate-800">
            {huespedesFiltrados.map((h) => {
              const activo = !creandoNuevo && huespedSeleccionado?.id === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => seleccionarHuesped(h)}
                  className={`w-full px-3.5 py-2.5 text-left transition-colors min-h-[48px] ${
                    activo
                      ? 'bg-slate-100 dark:bg-slate-800/80'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {h.apellido}, {h.nombre}
                    </span>
                    {h.frecuente && (
                      <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        Frecuente
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {h.tipoDocumento} {h.numeroDocumento} · {h.condicionIva}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          <form
            onSubmit={manejarGuardar}
            className="rounded-lg border border-slate-200 bg-white p-4 space-y-3.5 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {creandoNuevo ? 'Alta de nuevo huésped' : `${form.nombre} ${form.apellido}`}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <DocumentScannerPopover
                  onAplicarLectura={(datos) =>
                    actualizarForm({
                      nombre: datos.nombre,
                      apellido: datos.apellido,
                      tipoDocumento: datos.tipoDocumento,
                      numeroDocumento: datos.numeroDocumento,
                      nacionalidad: datos.nacionalidad,
                    })
                  }
                />
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.frecuente}
                    onChange={(e) => actualizarForm({ frecuente: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  <span>Huésped frecuente</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nombre *
                </label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => actualizarForm({ nombre: e.target.value })}
                  required
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Apellido *
                </label>
                <input
                  type="text"
                  value={form.apellido}
                  onChange={(e) => actualizarForm({ apellido: e.target.value })}
                  required
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nacionalidad
                </label>
                <input
                  type="text"
                  value={form.nacionalidad}
                  onChange={(e) => actualizarForm({ nacionalidad: e.target.value })}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Tipo de documento
                </label>
                <select
                  value={form.tipoDocumento}
                  onChange={(e) =>
                    actualizarForm({ tipoDocumento: e.target.value as Huesped['tipoDocumento'] })
                  }
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="DNI">DNI</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="Cédula">Cédula</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Número *
                </label>
                <input
                  type="text"
                  value={form.numeroDocumento}
                  onChange={(e) => actualizarForm({ numeroDocumento: e.target.value })}
                  required
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Condición frente al IVA
                </label>
                <select
                  value={form.condicionIva}
                  onChange={(e) =>
                    actualizarForm({ condicionIva: e.target.value as Huesped['condicionIva'] })
                  }
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Consumidor final">Consumidor final</option>
                  <option value="Responsable inscripto">Responsable inscripto</option>
                  <option value="Monotributista">Monotributista</option>
                  <option value="Exento">Exento</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  CUIT (si corresponde)
                </label>
                <input
                  type="text"
                  value={form.cuit || ''}
                  onChange={(e) => actualizarForm({ cuit: e.target.value })}
                  placeholder="XX-XXXXXXXX-X"
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={form.telefono}
                  onChange={(e) => actualizarForm({ telefono: e.target.value })}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  value={form.correo}
                  onChange={(e) => actualizarForm({ correo: e.target.value })}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Preferencias de alojamiento
                </label>
                <textarea
                  rows={2}
                  value={form.preferencias}
                  onChange={(e) => actualizarForm({ preferencias: e.target.value })}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Notas internas de recepción
                </label>
                <textarea
                  rows={2}
                  value={form.notas}
                  onChange={(e) => actualizarForm({ notas: e.target.value })}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {guardadoOk ? (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {guardadoOk}
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="flex min-h-[42px] sm:min-h-[34px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Guardar ficha</span>
              </button>
            </div>
          </form>

          {!creandoNuevo && huespedSeleccionado && (
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setPestanaInferior('historial')}
                    className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                      pestanaInferior === 'historial'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Historial de estadías ({historialEstadias.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPestanaInferior('comunicacion')}
                    className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                      pestanaInferior === 'comunicacion'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Comunicación y mensajes ({mensajesHuespedCount})</span>
                  </button>
                </div>

                {pestanaInferior === 'comunicacion' && historialEstadias.length > 1 && (
                  <select
                    value={reservaComunicacionId}
                    onChange={(e) => setReservaComunicacionId(e.target.value)}
                    aria-label="Seleccionar estadía para mensajes"
                    className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {historialEstadias.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.codigo} · {res.fechaIngreso} al {res.fechaSalida} ({res.estado})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {pestanaInferior === 'historial' ? (
                historialEstadias.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Este huésped aún no registra estadías en el sistema.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {historialEstadias.map((res) => {
                      const hab = mapaHabitaciones.get(res.habitacionId);
                      return (
                        <div key={res.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <div>
                            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                              {res.codigo}
                            </span>{' '}
                            · Habitación {hab?.numero} ({hab?.tipo}) · {res.tipoDesayuno} ·{' '}
                            <span className="font-mono-tabular">
                              {res.fechaIngreso} al {res.fechaSalida}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {res.estado}
                            </span>
                            <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                              {formatearMoneda(res.tarifaNoche)}/noche
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : reservaParaComunicacion ? (
                <div className="space-y-2.5">
                  {avisoCom && (
                    <div
                      className={`rounded-md border px-3 py-2 text-xs font-medium ${
                        avisoCom.ok
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                      }`}
                    >
                      {avisoCom.texto}
                    </div>
                  )}
                  <GuestCommunicationPanel
                    huesped={huespedSeleccionado}
                    reserva={reservaParaComunicacion}
                    onNotificar={(ok, texto) => {
                      setAvisoCom({ ok, texto });
                      window.setTimeout(() => setAvisoCom(null), 4000);
                    }}
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Para registrar mensajes personalizados de estadía, primero generá una reserva o ingreso para este huésped desde la grilla.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
