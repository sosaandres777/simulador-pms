import React, { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Flag, X } from 'lucide-react';
import { formatearFechaISO, formatearFechaLarga, parsearFechaISO } from '../utils/dates';
import {
  FeriadoArgentina,
  obtenerFeriadoArgentina,
  obtenerFeriadosPorMes,
} from '../utils/argentinaHolidays';

interface HolidayCalendarPopoverProps {
  fechaSeleccionada: string;
  onSeleccionarFecha: (fechaISO: string) => void;
}

const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DIAS_CABECERA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

export const HolidayCalendarPopover: React.FC<HolidayCalendarPopoverProps> = ({
  fechaSeleccionada,
  onSeleccionarFecha,
}) => {
  const [abierto, setAbierto] = useState(false);
  const fechaBase = parsearFechaISO(fechaSeleccionada);
  const [anioVista, setAnioVista] = useState<number>(fechaBase.getFullYear());
  const [mesVista, setMesVista] = useState<number>(fechaBase.getMonth());
  const [feriadoActivo, setFeriadoActivo] = useState<FeriadoArgentina | null>(
    () => obtenerFeriadoArgentina(fechaSeleccionada) || null
  );

  const primerDiaMes = new Date(anioVista, mesVista, 1, 12, 0, 0);
  const diasEnMes = new Date(anioVista, mesVista + 1, 0).getDate();
  // Convertir domingo (0) en 6 y lunes (1) en 0
  const offsetInicio = (primerDiaMes.getDay() + 6) % 7;

  const feriadosDelMes = obtenerFeriadosPorMes(anioVista, mesVista);

  const irMesAnterior = () => {
    if (mesVista === 0) {
      setMesVista(11);
      setAnioVista((a) => a - 1);
    } else {
      setMesVista((m) => m - 1);
    }
  };

  const irMesSiguiente = () => {
    if (mesVista === 11) {
      setMesVista(0);
      setAnioVista((a) => a + 1);
    } else {
      setMesVista((m) => m + 1);
    }
  };

  const celdas: (string | null)[] = [];
  for (let i = 0; i < offsetInicio; i++) celdas.push(null);
  for (let d = 1; d <= diasEnMes; d++) {
    celdas.push(formatearFechaISO(new Date(anioVista, mesVista, d, 12, 0, 0)));
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const d = parsearFechaISO(fechaSeleccionada);
          setAnioVista(d.getFullYear());
          setMesVista(d.getMonth());
          setAbierto((v) => !v);
        }}
        className="flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <CalendarIcon className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
        <span>Feriados</span>
      </button>

      {abierto && (
        <div className="fixed inset-x-3 top-24 sm:inset-x-auto sm:absolute sm:left-0 lg:right-0 lg:left-auto sm:top-full z-50 mt-2 sm:w-[340px] max-h-[calc(100dvh-7rem)] sm:max-h-[calc(100dvh-10rem)] scroll-tactil rounded-lg border border-slate-200 bg-white p-4 pb-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={irMesAnterior}
                className="rounded p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[130px] text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                {NOMBRES_MESES[mesVista]} {anioVista}
              </span>
              <button
                type="button"
                onClick={irMesSiguiente}
                className="rounded p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Mes siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Cerrar calendario"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            {DIAS_CABECERA.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {celdas.map((iso, idx) => {
              if (!iso) return <div key={`vacio-${idx}`} className="h-8" />;
              const diaNum = Number(iso.split('-')[2]);
              const feriado = obtenerFeriadoArgentina(iso);
              const seleccionado = iso === fechaSeleccionada;

              return (
                <button
                  key={iso}
                  type="button"
                  onMouseEnter={() => {
                    if (feriado) setFeriadoActivo(feriado);
                  }}
                  onClick={() => {
                    if (feriado) setFeriadoActivo(feriado);
                    onSeleccionarFecha(iso);
                    setAbierto(false);
                  }}
                  title={feriado ? `${feriado.nombre} (${feriado.tipo})` : formatearFechaLarga(iso)}
                  className={`relative h-8 rounded-md text-xs font-medium tabular-nums transition-colors ${
                    seleccionado
                      ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                      : feriado
                      ? 'bg-amber-100 text-amber-900 font-semibold hover:bg-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:hover:bg-amber-900/80'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {diaNum}
                  {feriado && !seleccionado && (
                    <span className="block mx-auto h-1 w-3 rounded-xs bg-amber-600 dark:bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          {feriadoActivo && (
            <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/40">
              <div className="flex items-start gap-2">
                <Flag className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-950 dark:text-amber-100">
                    {feriadoActivo.nombre}
                  </p>
                  <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                    {feriadoActivo.fecha.split('-').reverse().join('/')} · {feriadoActivo.tipo}
                  </p>
                  <p className="text-amber-900/80 dark:text-amber-200/80 mt-1">
                    {feriadoActivo.detalle}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Feriados nacionales en {NOMBRES_MESES[mesVista]} ({feriadosDelMes.length})
            </p>
            {feriadosDelMes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-500">
                No hay feriados nacionales registrados en este mes.
              </p>
            ) : (
              <ul className="space-y-1 max-h-32 scroll-tactil pr-1">
                {feriadosDelMes.map((f) => (
                  <li key={f.fecha}>
                    <button
                      type="button"
                      onClick={() => {
                        setFeriadoActivo(f);
                        onSeleccionarFecha(f.fecha);
                        setAbierto(false);
                      }}
                      className="w-full text-left rounded px-1.5 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-baseline justify-between gap-2"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {f.fecha.split('-')[2]}/{f.fecha.split('-')[1]} · {f.nombre}
                      </span>
                      <span className="text-[11px] text-amber-700 dark:text-amber-400 shrink-0">
                        {f.tipo.replace('Feriado ', '')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
