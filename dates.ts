export function obtenerFechaHoyDispositivo(): string {
  const ahora = new Date();
  return formatearFechaISO(ahora);
}

export function formatearFechaISO(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function parsearFechaISO(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, (mes || 1) - 1, dia || 1, 12, 0, 0, 0);
}

export function sumarDias(iso: string, dias: number): string {
  const fecha = parsearFechaISO(iso);
  fecha.setDate(fecha.getDate() + dias);
  return formatearFechaISO(fecha);
}

export function diferenciaDias(inicioISO: string, finISO: string): number {
  const inicio = parsearFechaISO(inicioISO);
  const fin = parsearFechaISO(finISO);
  const msPorDia = 24 * 60 * 60 * 1000;
  return Math.round((fin.getTime() - inicio.getTime()) / msPorDia);
}

export function generarRangoFechas(inicioISO: string, cantidadDias: number): string[] {
  const resultado: string[] = [];
  for (let i = 0; i < cantidadDias; i++) {
    resultado.push(sumarDias(inicioISO, i));
  }
  return resultado;
}

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function formatearFechaCorta(iso: string): string {
  const d = parsearFechaISO(iso);
  const diaSemana = DIAS_CORTOS[d.getDay()];
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = MESES_CORTOS[d.getMonth()];
  return `${diaSemana} ${dia} ${mes}`;
}

export function formatearFechaLarga(iso: string): string {
  const d = parsearFechaISO(iso);
  const diaSemana = DIAS_LARGOS[d.getDay()];
  const dia = d.getDate();
  const mes = MESES_LARGOS[d.getMonth()];
  const anio = d.getFullYear();
  return `${diaSemana} ${dia} de ${mes} de ${anio}`;
}

export function formatearFechaNumerica(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function esFinDeSemana(iso: string): boolean {
  const dia = parsearFechaISO(iso).getDay();
  return dia === 0 || dia === 6;
}

export function formatearHoraActual(): string {
  const ahora = new Date();
  return ahora.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatearFechaHoraActual(): string {
  const ahora = new Date();
  const fecha = formatearFechaNumerica(formatearFechaISO(ahora));
  const hora = ahora.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${fecha} ${hora}`;
}

export function obtenerTurnoActualSegunHora(fecha = new Date()): 'Mañana' | 'Tarde' | 'Noche' {
  const hora = fecha.getHours();
  if (hora >= 6 && hora < 14) return 'Mañana';
  if (hora >= 14 && hora < 22) return 'Tarde';
  return 'Noche';
}

export function esHorarioNocturnoDispositivo(fecha = new Date()): boolean {
  const hora = fecha.getHours();
  return hora >= 19 || hora < 7;
}

const FORMATO_MONEDA_ARS = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function formatearMoneda(monto: number): string {
  const valor = Number.isFinite(monto) ? Math.round(monto) : 0;
  return FORMATO_MONEDA_ARS.format(valor);
}

export function rangosSeSuperponen(
  inicioA: string,
  finA: string,
  inicioB: string,
  finB: string
): boolean {
  // En hotelería la fecha de salida permite un nuevo ingreso el mismo día (inicioA < finB && inicioB < finA)
  return inicioA < finB && inicioB < finA;
}
