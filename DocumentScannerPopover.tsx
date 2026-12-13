import React, { useState } from 'react';
import { ScanLine, X } from 'lucide-react';
import { Huesped } from '../types/pms';

export interface DatosDocumentoLeido {
  nombre: string;
  apellido: string;
  tipoDocumento: Huesped['tipoDocumento'];
  numeroDocumento: string;
  nacionalidad: string;
}

interface DocumentScannerPopoverProps {
  onAplicarLectura: (datos: DatosDocumentoLeido) => void;
}

const EJEMPLOS_LECTURA: { etiqueta: string; cadenaCruda: string; datos: DatosDocumentoLeido }[] = [
  {
    etiqueta: 'DNI argentino (frente/dorso PDF417)',
    cadenaCruda: '00481920312@ALVARADO@VALERIA SOLEDAD@F@37412890@B@18/06/1993',
    datos: {
      nombre: 'Valeria Soledad',
      apellido: 'Alvarado',
      tipoDocumento: 'DNI',
      numeroDocumento: '37.412.890',
      nacionalidad: 'Argentina',
    },
  },
  {
    etiqueta: 'DNI argentino (pasajero masculino)',
    cadenaCruda: '00512904418@CASTRO@MATÍAS EZEQUIEL@M@33908114@A@04/11/1988',
    datos: {
      nombre: 'Matías Ezequiel',
      apellido: 'Castro',
      tipoDocumento: 'DNI',
      numeroDocumento: '33.908.114',
      nacionalidad: 'Argentina',
    },
  },
  {
    etiqueta: 'Pasaporte extranjero (lectura óptica)',
    cadenaCruda: 'P<BRASILVA<<BRUNO<HENRIQUE<<<<<<<<<BR9928410',
    datos: {
      nombre: 'Bruno Henrique',
      apellido: 'Silva',
      tipoDocumento: 'Pasaporte',
      numeroDocumento: 'BR-9928410',
      nacionalidad: 'Brasileña',
    },
  },
];

function formatearDni(valor: string): string {
  const digitos = valor.replace(/\D/g, '');
  if (digitos.length === 8) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5)}`;
  }
  if (digitos.length === 7) {
    return `${digitos.slice(0, 1)}.${digitos.slice(1, 4)}.${digitos.slice(4)}`;
  }
  return valor.trim();
}

function capitalizarPalabras(txt: string): string {
  return txt
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join(' ');
}

export const DocumentScannerPopover: React.FC<DocumentScannerPopoverProps> = ({
  onAplicarLectura,
}) => {
  const [abierto, setAbierto] = useState(false);
  const [textoCodigo, setTextoCodigo] = useState('');
  const [avisoError, setAvisoError] = useState<string | null>(null);

  const interpretarCadena = (cadena: string) => {
    setAvisoError(null);
    const limpia = cadena.trim();
    if (!limpia) {
      setAvisoError('Pegá una cadena de código de DNI o elegí un documento de ejemplo.');
      return;
    }

    // Formato típico PDF417 DNI argentino: tramite@APELLIDO@NOMBRE@SEXO@DNI@...
    if (limpia.includes('@')) {
      const partes = limpia.split('@');
      if (partes.length >= 5) {
        const apellido = capitalizarPalabras(partes[1] || '');
        const nombre = capitalizarPalabras(partes[2] || '');
        const doc = formatearDni(partes[4] || '');
        if (apellido && nombre && doc) {
          onAplicarLectura({
            nombre,
            apellido,
            tipoDocumento: 'DNI',
            numeroDocumento: doc,
            nacionalidad: 'Argentina',
          });
          setAbierto(false);
          setTextoCodigo('');
          return;
        }
      }
    }

    // Formato simple separado por coma: Apellido, Nombre, Documento
    if (limpia.includes(',')) {
      const partes = limpia.split(',').map((s) => s.trim());
      if (partes.length >= 3) {
        onAplicarLectura({
          apellido: capitalizarPalabras(partes[0]),
          nombre: capitalizarPalabras(partes[1]),
          tipoDocumento: 'DNI',
          numeroDocumento: formatearDni(partes[2]),
          nacionalidad: partes[3] ? capitalizarPalabras(partes[3]) : 'Argentina',
        });
        setAbierto(false);
        setTextoCodigo('');
        return;
      }
    }

    setAvisoError(
      'Formato no reconocido. Usá un código con "@" (ej.: 001@GOMEZ@LUCIA@F@34812590) o "Apellido, Nombre, DNI".'
    );
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="inline-flex min-h-[40px] sm:min-h-[32px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        <ScanLine className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
        <span className="hidden sm:inline">Lectura rápida de documento</span>
        <span className="sm:hidden">Escanear DNI</span>
      </button>

      {abierto && (
        <div className="fixed inset-x-3 top-20 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full z-50 mt-2 sm:w-[360px] max-h-[calc(100dvh-6rem)] sm:max-h-[min(28rem,calc(100dvh-8rem))] scroll-tactil rounded-lg border border-slate-200 bg-white p-4 pb-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Simulador de lector óptico / código de DNI
            </span>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Elegí un documento simulado para autocompletar los datos al instante:
            </p>
            <div className="space-y-1.5">
              {EJEMPLOS_LECTURA.map((ej, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onAplicarLectura(ej.datos);
                    setAbierto(false);
                  }}
                  className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs hover:bg-blue-50 hover:border-blue-300 transition-colors dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {ej.datos.apellido}, {ej.datos.nombre}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ej.etiqueta} · {ej.datos.tipoDocumento} {ej.datos.numeroDocumento}
                  </div>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-2.5 mt-2.5 dark:border-slate-800">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                O pegá lectura de lector / formato "Apellido, Nombre, DNI"
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={textoCodigo}
                  onChange={(e) => setTextoCodigo(e.target.value)}
                  placeholder="Ej.: Pérez, Carolina, 36812900"
                  className="h-9 flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => interpretarCadena(textoCodigo)}
                  className="h-9 rounded-md bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Cargar
                </button>
              </div>
              {avisoError && (
                <p className="mt-1 text-[11px] text-rose-700 dark:text-rose-300">{avisoError}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
