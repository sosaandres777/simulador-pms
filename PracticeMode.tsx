import React from 'react';
import { ArrowRight, CheckCircle2, Circle, GraduationCap } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { ESCENARIOS_PRACTICA } from '../data/seedData';
import { ModuloActivo } from '../types/pms';

interface PracticeModeProps {
  onNavegarModulo: (modulo: ModuloActivo) => void;
}

export const PracticeMode: React.FC<PracticeModeProps> = ({ onNavegarModulo }) => {
  const { estado, alternarPasoPractica } = usePms();

  const totalPasos = ESCENARIOS_PRACTICA.reduce((a, e) => a + e.pasos.length, 0);
  const pasosCompletados = ESCENARIOS_PRACTICA.reduce(
    (a, e) => a + e.pasos.filter((p) => estado.pasosPracticaCompletados[p.id]).length,
    0
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
            <GraduationCap className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            <span>Escenarios prácticos guiados de recepción</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Practicá situaciones reales de mostrador paso a paso sobre los datos del simulador y marcá cada objetivo cumplido.
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Progreso general
          </span>
          <strong className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-50">
            {pasosCompletados} / {totalPasos} pasos
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {ESCENARIOS_PRACTICA.map((esc) => {
          const completadosEsc = esc.pasos.filter(
            (p) => estado.pasosPracticaCompletados[p.id]
          ).length;
          const finalizado = completadosEsc === esc.pasos.length;

          return (
            <div
              key={esc.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    Nivel {esc.nivel}
                  </span>
                  <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                    {completadosEsc}/{esc.pasos.length} completados
                  </span>
                </div>

                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {esc.titulo}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {esc.descripcion}
                </p>

                <div className="mt-2.5 rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  <strong>Situación:</strong> {esc.contexto}
                </div>

                <div className="mt-3 space-y-2">
                  {esc.pasos.map((paso) => {
                    const hecho = !!estado.pasosPracticaCompletados[paso.id];
                    return (
                      <div
                        key={paso.id}
                        className="flex items-center justify-between gap-2.5 rounded-md border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                      >
                        <button
                          type="button"
                          onClick={() => alternarPasoPractica(paso.id)}
                          className="flex min-h-[36px] items-start gap-2 text-left flex-1 py-0.5"
                        >
                          {hecho ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                          )}
                          <span
                            className={
                              hecho
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-200'
                            }
                          >
                            {paso.instruccion}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onNavegarModulo(paso.moduloSugerido)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <span>Ir</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {finalizado && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                  Escenario completado. Podés repetirlo o reiniciar los datos cuando quieras.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
