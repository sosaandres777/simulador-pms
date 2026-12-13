import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Mail, MessageSquare, RotateCcw, Save, Send } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { CanalComunicacion, EtapaComunicacion, Huesped, Reserva } from '../types/pms';
import { ETAPAS_COMUNICACION, generarPlantillaMensajeHuesped } from '../utils/guestMessages';

interface GuestCommunicationPanelProps {
  huesped: Huesped;
  reserva: Reserva;
  reservasDelHuesped?: Reserva[];
  onCambiarReservaId?: (reservaId: string) => void;
  onNotificar?: (ok: boolean, texto: string) => void;
}

export const GuestCommunicationPanel: React.FC<GuestCommunicationPanelProps> = ({
  huesped,
  reserva,
  reservasDelHuesped,
  onCambiarReservaId,
  onNotificar,
}) => {
  const { estado, registrarMensajeHuesped } = usePms();

  const etapaSugeridaPorEstado: EtapaComunicacion = useMemo(() => {
    if (reserva.estado === 'Egresado') return 'postegreso';
    if (reserva.estado === 'Alojado' || reserva.estado === 'Egreso del día') return 'estadia';
    return reserva.fechaIngreso === estado.config.fechaOperativa ? 'preingreso' : 'confirmacion';
  }, [reserva.estado, reserva.fechaIngreso, estado.config.fechaOperativa]);

  const [etapa, setEtapa] = useState<EtapaComunicacion>(etapaSugeridaPorEstado);
  const [canal, setCanal] = useState<CanalComunicacion>('Correo electrónico');
  const [operador, setOperador] = useState('Recepción titular');
  const [asunto, setAsunto] = useState('');
  const [contenido, setContenido] = useState('');
  const [avisoLocal, setAvisoLocal] = useState<{ ok: boolean; texto: string } | null>(null);
  const timerAvisoRef = useRef<number | null>(null);

  const habitacion = useMemo(
    () => estado.habitaciones.find((h) => h.id === reserva.habitacionId),
    [estado.habitaciones, reserva.habitacionId]
  );

  useEffect(() => {
    setEtapa(etapaSugeridaPorEstado);
  }, [reserva.id, etapaSugeridaPorEstado]);

  useEffect(() => {
    const plantilla = generarPlantillaMensajeHuesped({
      etapa,
      config: estado.config,
      huesped,
      reserva,
      habitacion,
    });
    setAsunto(plantilla.asunto);
    setContenido(plantilla.contenido);
  }, [etapa, estado.config, huesped, reserva, habitacion]);

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    };
  }, []);

  const mensajesReserva = useMemo(
    () => estado.mensajesHuesped.filter((m) => m.reservaId === reserva.id),
    [estado.mensajesHuesped, reserva.id]
  );

  const etapasEnviadasSet = useMemo(() => {
    const set = new Set<EtapaComunicacion>();
    for (const m of mensajesReserva) {
      if (m.estadoEnvio === 'Enviado') set.add(m.etapa);
    }
    return set;
  }, [mensajesReserva]);

  const restaurarPlantilla = () => {
    const plantilla = generarPlantillaMensajeHuesped({
      etapa,
      config: estado.config,
      huesped,
      reserva,
      habitacion,
    });
    setAsunto(plantilla.asunto);
    setContenido(plantilla.contenido);
  };

  const enviarOGuardar = (estadoEnvio: 'Enviado' | 'Borrador guardado') => {
    const res = registrarMensajeHuesped({
      reservaId: reserva.id,
      huespedId: huesped.id,
      etapa,
      canal,
      asunto,
      contenido,
      operador,
      estadoEnvio,
    });
    if (onNotificar) onNotificar(res.ok, res.mensaje);
    if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    setAvisoLocal({ ok: res.ok, texto: res.mensaje });
    timerAvisoRef.current = window.setTimeout(() => {
      setAvisoLocal(null);
      timerAvisoRef.current = null;
    }, 4500);
  };

  return (
    <div className="space-y-3 text-xs">
      {reservasDelHuesped && reservasDelHuesped.length > 1 && onCambiarReservaId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            Estadía vinculada al mensaje:
          </span>
          <select
            value={reserva.id}
            onChange={(e) => onCambiarReservaId(e.target.value)}
            className="h-8 rounded border border-slate-300 bg-white px-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {reservasDelHuesped.map((r) => (
              <option key={r.id} value={r.id}>
                {r.codigo} · {r.fechaIngreso} al {r.fechaSalida} ({r.estado})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Etapas de comunicación antes, durante y después de la estadía */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ETAPAS_COMUNICACION.map((item) => {
          const activa = etapa === item.etapa;
          const yaEnviada = etapasEnviadasSet.has(item.etapa);
          return (
            <button
              key={item.etapa}
              type="button"
              onClick={() => setEtapa(item.etapa)}
              className={`flex items-start justify-between gap-2 rounded-md border p-2.5 text-left transition-colors ${
                activa
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.etiqueta}</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    activa ? 'text-slate-300 dark:text-blue-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.momento}
                </p>
              </div>
              {yaEnviada && (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    activa ? 'text-emerald-300' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                  aria-label="Enviado"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Editor de mensaje */}
      <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Canal de envío simulado
            </label>
            <select
              value={canal}
              onChange={(e) => setCanal(e.target.value as CanalComunicacion)}
              className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Correo electrónico">
                Correo electrónico ({huesped.correo || 'sin correo'})
              </option>
              <option value="Mensajería instantánea">
                Mensajería instantánea ({huesped.telefono || 'sin teléfono'})
              </option>
              <option value="Nota en recepción">Nota impresa en recepción</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Operador / turno
            </label>
            <input
              type="text"
              value={operador}
              onChange={(e) => setOperador(e.target.value)}
              className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            Asunto
          </label>
          <input
            type="text"
            value={asunto}
            onChange={(e) => setAsunto(e.target.value)}
            className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              Mensaje editable para {huesped.nombre} {huesped.apellido}
            </label>
            <button
              type="button"
              onClick={restaurarPlantilla}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Restaurar plantilla</span>
            </button>
          </div>
          <textarea
            rows={5}
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-2 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {avisoLocal && (
          <div
            className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
              avisoLocal.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            {avisoLocal.texto}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => enviarOGuardar('Borrador guardado')}
            className="inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Guardar borrador</span>
          </button>
          <button
            type="button"
            onClick={() => enviarOGuardar('Enviado')}
            className="inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Registrar envío simulado</span>
          </button>
        </div>
      </div>

      {/* Historial de comunicaciones registradas */}
      <div>
        <h4 className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 mb-2">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Registro de mensajes enviados y borradores ({mensajesReserva.length})</span>
        </h4>
        {mensajesReserva.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-200 px-3 py-4 text-center text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Todavía no hay comunicaciones registradas para esta estadía.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {mensajesReserva.map((m) => {
              const defEtapa = ETAPAS_COMUNICACION.find((e) => e.etapa === m.etapa);
              return (
                <div key={m.id} className="p-3 space-y-1 bg-white dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                      <Mail className="h-3 w-3 text-slate-500" />
                      <span>{defEtapa?.etiqueta || m.etapa}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-normal text-slate-500 dark:text-slate-400">{m.canal}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tabular ${
                        m.estadoEnvio === 'Enviado'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span>
                        {m.estadoEnvio} · {m.enviadoEn}
                      </span>
                    </span>
                  </div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{m.asunto}</p>
                  <p className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed">
                    {m.contenido}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
