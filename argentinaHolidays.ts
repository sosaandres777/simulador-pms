export type TipoFeriadoArgentina =
  | 'Feriado inamovible'
  | 'Feriado trasladable'
  | 'Feriado con fines turísticos'
  | 'Día no laborable';

export interface FeriadoArgentina {
  fecha: string; // YYYY-MM-DD
  nombre: string;
  tipo: TipoFeriadoArgentina;
  detalle: string;
}

const FERIADOS_ARGENTINA: FeriadoArgentina[] = [
  // 2025
  {
    fecha: '2025-01-01',
    nombre: 'Año Nuevo',
    tipo: 'Feriado inamovible',
    detalle: 'Inicio del año calendario. Alta demanda turística.',
  },
  {
    fecha: '2025-03-03',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Fin de semana largo de Carnaval con ocupación elevada.',
  },
  {
    fecha: '2025-03-04',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Segunda jornada de feriado nacional por Carnaval.',
  },
  {
    fecha: '2025-03-24',
    nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional inamovible.',
  },
  {
    fecha: '2025-04-02',
    nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional conmemorativo.',
  },
  {
    fecha: '2025-04-17',
    nombre: 'Jueves Santo',
    tipo: 'Día no laborable',
    detalle: 'Inicio de Semana Santa con gran movimiento turístico.',
  },
  {
    fecha: '2025-04-18',
    nombre: 'Viernes Santo',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional de Semana Santa.',
  },
  {
    fecha: '2025-05-01',
    nombre: 'Día del Trabajador',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional inamovible.',
  },
  {
    fecha: '2025-05-02',
    nombre: 'Puente turístico',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Jornada puente vinculada al Día del Trabajador.',
  },
  {
    fecha: '2025-05-25',
    nombre: 'Día de la Revolución de Mayo',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado patrio nacional.',
  },
  {
    fecha: '2025-06-16',
    nombre: 'Paso a la Inmortalidad del General Martín Miguel de Güemes',
    tipo: 'Feriado trasladable',
    detalle: 'Trasladado al lunes para conformar fin de semana largo.',
  },
  {
    fecha: '2025-06-20',
    nombre: 'Paso a la Inmortalidad del General Manuel Belgrano',
    tipo: 'Feriado inamovible',
    detalle: 'Día de la Bandera. Fin de semana largo.',
  },
  {
    fecha: '2025-07-09',
    nombre: 'Día de la Independencia',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado patrio nacional. Temporada invernal.',
  },
  {
    fecha: '2025-08-15',
    nombre: 'Puente turístico',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Jornada turística previa al 17 de agosto.',
  },
  {
    fecha: '2025-08-17',
    nombre: 'Paso a la Inmortalidad del General José de San Martín',
    tipo: 'Feriado trasladable',
    detalle: 'Conmemoración nacional.',
  },
  {
    fecha: '2025-10-12',
    nombre: 'Día del Respeto a la Diversidad Cultural',
    tipo: 'Feriado trasladable',
    detalle: 'Feriado nacional de octubre.',
  },
  {
    fecha: '2025-11-21',
    nombre: 'Puente turístico',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Jornada puente turística de noviembre.',
  },
  {
    fecha: '2025-11-24',
    nombre: 'Día de la Soberanía Nacional',
    tipo: 'Feriado trasladable',
    detalle: 'Trasladado del 20 de noviembre al lunes.',
  },
  {
    fecha: '2025-12-08',
    nombre: 'Día de la Inmaculada Concepción de María',
    tipo: 'Feriado inamovible',
    detalle: 'Fin de semana largo de diciembre.',
  },
  {
    fecha: '2025-12-25',
    nombre: 'Navidad',
    tipo: 'Feriado inamovible',
    detalle: 'Celebración de Navidad.',
  },

  // 2026
  {
    fecha: '2026-01-01',
    nombre: 'Año Nuevo',
    tipo: 'Feriado inamovible',
    detalle: 'Primer feriado del año. Estadías de temporada de verano.',
  },
  {
    fecha: '2026-02-16',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Lunes de Carnaval. Fin de semana extralargo.',
  },
  {
    fecha: '2026-02-17',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Martes de Carnaval. Alta demanda en plazas turísticas.',
  },
  {
    fecha: '2026-03-23',
    nombre: 'Feriado puente con fines turísticos',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Lunes puente turístico previo al 24 de marzo.',
  },
  {
    fecha: '2026-03-24',
    nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional inamovible.',
  },
  {
    fecha: '2026-04-02',
    nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas (y Jueves Santo)',
    tipo: 'Feriado inamovible',
    detalle: 'Coincide con Jueves Santo. Fin de semana extralargo de abril.',
  },
  {
    fecha: '2026-04-03',
    nombre: 'Viernes Santo',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional de Semana Santa.',
  },
  {
    fecha: '2026-05-01',
    nombre: 'Día del Trabajador',
    tipo: 'Feriado inamovible',
    detalle: 'Viernes feriado. Fin de semana largo de tres días.',
  },
  {
    fecha: '2026-05-25',
    nombre: 'Día de la Revolución de Mayo',
    tipo: 'Feriado inamovible',
    detalle: 'Lunes feriado patrio. Fin de semana largo de mayo.',
  },
  {
    fecha: '2026-06-15',
    nombre: 'Paso a la Inmortalidad del General Martín Miguel de Güemes',
    tipo: 'Feriado trasladable',
    detalle: 'Trasladado del 17 de junio al lunes 15 para fin de semana largo.',
  },
  {
    fecha: '2026-06-20',
    nombre: 'Paso a la Inmortalidad del General Manuel Belgrano',
    tipo: 'Feriado inamovible',
    detalle: 'Día de la Bandera Nacional.',
  },
  {
    fecha: '2026-07-09',
    nombre: 'Día de la Independencia',
    tipo: 'Feriado inamovible',
    detalle: 'Jueves patrio en inicio de receso invernal.',
  },
  {
    fecha: '2026-07-10',
    nombre: 'Feriado puente con fines turísticos',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Viernes puente turístico posterior al Día de la Independencia.',
  },
  {
    fecha: '2026-08-17',
    nombre: 'Paso a la Inmortalidad del General José de San Martín',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional. Fin de semana largo de agosto.',
  },
  {
    fecha: '2026-10-12',
    nombre: 'Día del Respeto a la Diversidad Cultural',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional. Fin de semana largo de octubre.',
  },
  {
    fecha: '2026-11-23',
    nombre: 'Día de la Soberanía Nacional',
    tipo: 'Feriado trasladable',
    detalle: 'Trasladado del 20 de noviembre al lunes 23. Fin de semana largo.',
  },
  {
    fecha: '2026-12-07',
    nombre: 'Feriado puente con fines turísticos',
    tipo: 'Feriado con fines turísticos',
    detalle: 'Lunes puente turístico previo al 8 de diciembre.',
  },
  {
    fecha: '2026-12-08',
    nombre: 'Día de la Inmaculada Concepción de María',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional de diciembre. Fin de semana extralargo.',
  },
  {
    fecha: '2026-12-25',
    nombre: 'Navidad',
    tipo: 'Feriado inamovible',
    detalle: 'Viernes feriado por Navidad. Fin de semana largo festivo.',
  },

  // 2027
  {
    fecha: '2027-01-01',
    nombre: 'Año Nuevo',
    tipo: 'Feriado inamovible',
    detalle: 'Viernes feriado de inicio de año.',
  },
  {
    fecha: '2027-02-08',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Lunes de Carnaval.',
  },
  {
    fecha: '2027-02-09',
    nombre: 'Carnaval',
    tipo: 'Feriado inamovible',
    detalle: 'Martes de Carnaval.',
  },
  {
    fecha: '2027-03-24',
    nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional inamovible.',
  },
  {
    fecha: '2027-03-25',
    nombre: 'Jueves Santo',
    tipo: 'Día no laborable',
    detalle: 'Día no laborable de Semana Santa.',
  },
  {
    fecha: '2027-03-26',
    nombre: 'Viernes Santo',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional de Semana Santa.',
  },
  {
    fecha: '2027-04-02',
    nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas',
    tipo: 'Feriado inamovible',
    detalle: 'Viernes feriado nacional.',
  },
  {
    fecha: '2027-05-01',
    nombre: 'Día del Trabajador',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional inamovible.',
  },
  {
    fecha: '2027-05-25',
    nombre: 'Día de la Revolución de Mayo',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado patrio nacional.',
  },
  {
    fecha: '2027-06-20',
    nombre: 'Paso a la Inmortalidad del General Manuel Belgrano',
    tipo: 'Feriado inamovible',
    detalle: 'Día de la Bandera Nacional.',
  },
  {
    fecha: '2027-06-21',
    nombre: 'Paso a la Inmortalidad del General Martín Miguel de Güemes',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional.',
  },
  {
    fecha: '2027-07-09',
    nombre: 'Día de la Independencia',
    tipo: 'Feriado inamovible',
    detalle: 'Viernes feriado patrio.',
  },
  {
    fecha: '2027-08-16',
    nombre: 'Paso a la Inmortalidad del General José de San Martín',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional.',
  },
  {
    fecha: '2027-10-11',
    nombre: 'Día del Respeto a la Diversidad Cultural',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional.',
  },
  {
    fecha: '2027-11-22',
    nombre: 'Día de la Soberanía Nacional',
    tipo: 'Feriado trasladable',
    detalle: 'Lunes feriado nacional.',
  },
  {
    fecha: '2027-12-08',
    nombre: 'Día de la Inmaculada Concepción de María',
    tipo: 'Feriado inamovible',
    detalle: 'Feriado nacional.',
  },
  {
    fecha: '2027-12-25',
    nombre: 'Navidad',
    tipo: 'Feriado inamovible',
    detalle: 'Celebración de Navidad.',
  },
];

const MAPA_FERIADOS = new Map<string, FeriadoArgentina>(
  FERIADOS_ARGENTINA.map((f) => [f.fecha, f])
);

export function obtenerFeriadoArgentina(fechaISO: string): FeriadoArgentina | undefined {
  return MAPA_FERIADOS.get(fechaISO);
}

export function obtenerFeriadosPorMes(anio: number, mesBaseCero: number): FeriadoArgentina[] {
  const prefijo = `${anio}-${String(mesBaseCero + 1).padStart(2, '0')}-`;
  return FERIADOS_ARGENTINA.filter((f) => f.fecha.startsWith(prefijo));
}
