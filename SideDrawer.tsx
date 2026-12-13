import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SideDrawerProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  etiquetaSuperior?: string;
  ancho?: 'md' | 'lg' | 'xl';
  accionesPie?: React.ReactNode;
  accionesCabecera?: React.ReactNode;
  children: React.ReactNode;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({
  abierto,
  onCerrar,
  titulo,
  subtitulo,
  etiquetaSuperior,
  ancho = 'lg',
  accionesPie,
  accionesCabecera,
  children,
}) => {
  useEffect(() => {
    if (!abierto) return;
    const manejarEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', manejarEsc);
    return () => window.removeEventListener('keydown', manejarEsc);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const claseAncho =
    ancho === 'md'
      ? 'sm:max-w-md'
      : ancho === 'xl'
      ? 'sm:max-w-2xl'
      : 'sm:max-w-xl';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-stretch sm:justify-end bg-slate-950/45 backdrop-blur-[1px] overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={onCerrar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex w-full ${claseAncho} max-h-[92dvh] sm:max-h-[100dvh] sm:h-full flex-col rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A] transition-transform duration-150`}
      >
        {/* Indicador táctil de arrastre en móvil */}
        <div className="sm:hidden shrink-0 flex justify-center pt-2 pb-1">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Cabecera fija del panel */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70">
          <div className="min-w-0 flex-1">
            {etiquetaSuperior && (
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {etiquetaSuperior}
              </p>
            )}
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
              {titulo}
            </h2>
            {subtitulo && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {subtitulo}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {accionesCabecera}
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar panel"
              className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 min-h-0 scroll-tactil px-4 py-4 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] sm:px-5">
          {children}
        </div>

        {/* Pie fijo opcional */}
        {accionesPie && (
          <div className="shrink-0 border-t border-slate-200 bg-slate-50/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:px-5 dark:border-slate-800 dark:bg-slate-900/80">
            {accionesPie}
          </div>
        )}
      </div>
    </div>
  );
};
