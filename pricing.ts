import {
  CategoriaEstrellas,
  CategoriaExtra,
  Habitacion,
  ReglaTarifa,
  Reserva,
  ServicioHotelId,
  TipoDesayuno,
  TipoHabitacion,
} from '../types/pms';
import { esFinDeSemana, rangosSeSuperponen } from './dates';

export const TIPOS_HABITACION_ORDEN: TipoHabitacion[] = [
  'Single',
  'Doble matrimonial',
  'Doble twin',
  'Triple',
  'Cuádruple',
  'Suite',
  'Comunicadas / familiares',
];

export const CAPACIDAD_POR_TIPO: Record<TipoHabitacion, number> = {
  Single: 1,
  'Doble matrimonial': 2,
  'Doble twin': 2,
  Triple: 3,
  'Cuádruple': 4,
  Suite: 3,
  'Comunicadas / familiares': 5,
};

export interface DefinicionDesayuno {
  tipo: Exclude<TipoDesayuno, 'Sin desayuno'>;
  contenido: string;
  notaServicio: string;
}

export const TIPOS_DESAYUNO_DETALLE: DefinicionDesayuno[] = [
  {
    tipo: 'Desayuno continental',
    contenido:
      'Infusión (café, té o mate cocido), 2 medialunas por persona, tostadas, mermelada y manteca, y opcionalmente jugo.',
    notaServicio: 'Servicio en mesa o bandeja individual.',
  },
  {
    tipo: 'Desayuno buffet',
    contenido:
      'Infusiones, frutas de estación, fiambres, panificación salada y dulce, yogures y cereales, con opción de repetir.',
    notaServicio: 'Autoservicio asistido en salón desayunador.',
  },
  {
    tipo: 'Desayuno americano',
    contenido:
      'Igual que desayuno buffet más huevos revueltos, panceta y embutidos calientes, con opción de repetir.',
    notaServicio: 'Incluye estación caliente preparada al momento.',
  },
  {
    tipo: 'Desayuno brasilero',
    contenido:
      'Igual que desayuno buffet más frutas tropicales, comidas típicas y panificación local (como chipá o pan de queso).',
    notaServicio: 'Mesa regional ampliada con frutas tropicales.',
  },
];

export const CATALOGO_SERVICIOS_HOTEL: { id: ServicioHotelId; etiqueta: string }[] = [
  { id: 'desayuno', etiqueta: 'Desayuno' },
  { id: 'bano_privado', etiqueta: 'Baño privado' },
  { id: 'tv_cable', etiqueta: 'TV con cable' },
  { id: 'calefaccion_central', etiqueta: 'Calefacción central' },
  { id: 'wifi', etiqueta: 'Red inalámbrica (Wi-Fi)' },
  { id: 'ventiladores', etiqueta: 'Ventiladores' },
  { id: 'servicio_mucamas', etiqueta: 'Servicio de mucamas' },
  { id: 'deposito_equipaje', etiqueta: 'Depósito de equipaje' },
  { id: 'caja_seguridad', etiqueta: 'Caja de seguridad' },
  { id: 'area_medica', etiqueta: 'Área médica protegida' },
  { id: 'atencion_24hs', etiqueta: 'Atención y reservas las 24 hs' },
  {
    id: 'recambio_amenidades',
    etiqueta: 'Recambio diario de toallones, shampoo y acondicionador',
  },
];

const TARIFAS_BASE_POR_ESTRELLA: Record<CategoriaEstrellas, Record<TipoHabitacion, number>> = {
  1: {
    Single: 32000,
    'Doble matrimonial': 44000,
    'Doble twin': 44000,
    Triple: 56000,
    'Cuádruple': 66000,
    Suite: 78000,
    'Comunicadas / familiares': 82000,
  },
  2: {
    Single: 46000,
    'Doble matrimonial': 62000,
    'Doble twin': 62000,
    Triple: 79000,
    'Cuádruple': 94000,
    Suite: 112000,
    'Comunicadas / familiares': 118000,
  },
  3: {
    Single: 68000,
    'Doble matrimonial': 92000,
    'Doble twin': 92000,
    Triple: 118000,
    'Cuádruple': 142000,
    Suite: 175000,
    'Comunicadas / familiares': 185000,
  },
  4: {
    Single: 105000,
    'Doble matrimonial': 145000,
    'Doble twin': 145000,
    Triple: 185000,
    'Cuádruple': 220000,
    Suite: 285000,
    'Comunicadas / familiares': 295000,
  },
  5: {
    Single: 168000,
    'Doble matrimonial': 235000,
    'Doble twin': 235000,
    Triple: 295000,
    'Cuádruple': 350000,
    Suite: 460000,
    'Comunicadas / familiares': 485000,
  },
};

const ADICIONALES_POR_ESTRELLA: Record<
  CategoriaEstrellas,
  Record<Exclude<CategoriaExtra, 'Alojamiento'>, number>
> = {
  1: {
    Desayuno: 4500,
    Frigobar: 3200,
    'Bar / restaurante': 7500,
    'Lavandería': 5000,
    Spa: 12000,
    'Salones / eventos': 45000,
    'Cochera / otros': 6000,
  },
  2: {
    Desayuno: 6500,
    Frigobar: 4500,
    'Bar / restaurante': 10500,
    'Lavandería': 6800,
    Spa: 18000,
    'Salones / eventos': 75000,
    'Cochera / otros': 8500,
  },
  3: {
    Desayuno: 9500,
    Frigobar: 6200,
    'Bar / restaurante': 14500,
    'Lavandería': 9200,
    Spa: 28000,
    'Salones / eventos': 125000,
    'Cochera / otros': 12000,
  },
  4: {
    Desayuno: 14500,
    Frigobar: 8900,
    'Bar / restaurante': 21000,
    'Lavandería': 13500,
    Spa: 45000,
    'Salones / eventos': 210000,
    'Cochera / otros': 18000,
  },
  5: {
    Desayuno: 22000,
    Frigobar: 13500,
    'Bar / restaurante': 32000,
    'Lavandería': 19500,
    Spa: 72000,
    'Salones / eventos': 360000,
    'Cochera / otros': 26000,
  },
};

const TARIFAS_DESAYUNO_POR_ESTRELLA: Record<
  CategoriaEstrellas,
  Record<Exclude<TipoDesayuno, 'Sin desayuno'>, number>
> = {
  1: {
    'Desayuno continental': 4500,
    'Desayuno buffet': 6800,
    'Desayuno americano': 8500,
    'Desayuno brasilero': 8800,
  },
  2: {
    'Desayuno continental': 6500,
    'Desayuno buffet': 9200,
    'Desayuno americano': 11500,
    'Desayuno brasilero': 12000,
  },
  3: {
    'Desayuno continental': 9500,
    'Desayuno buffet': 13500,
    'Desayuno americano': 16800,
    'Desayuno brasilero': 17500,
  },
  4: {
    'Desayuno continental': 14500,
    'Desayuno buffet': 19500,
    'Desayuno americano': 24000,
    'Desayuno brasilero': 25000,
  },
  5: {
    'Desayuno continental': 22000,
    'Desayuno buffet': 29500,
    'Desayuno americano': 36000,
    'Desayuno brasilero': 37500,
  },
};

export function calcularTarifasSugeridasPorEstrellas(
  estrellas: CategoriaEstrellas
): Record<TipoHabitacion, number> {
  return { ...TARIFAS_BASE_POR_ESTRELLA[estrellas] };
}

export function calcularAdicionalesSugeridosPorEstrellas(
  estrellas: CategoriaEstrellas
): Record<Exclude<CategoriaExtra, 'Alojamiento'>, number> {
  return { ...ADICIONALES_POR_ESTRELLA[estrellas] };
}

export function calcularTarifasDesayunoPorEstrellas(
  estrellas: CategoriaEstrellas
): Record<Exclude<TipoDesayuno, 'Sin desayuno'>, number> {
  return { ...TARIFAS_DESAYUNO_POR_ESTRELLA[estrellas] };
}

export function obtenerDetalleDesayuno(tipo: TipoDesayuno): DefinicionDesayuno | null {
  if (tipo === 'Sin desayuno') return null;
  return TIPOS_DESAYUNO_DETALLE.find((d) => d.tipo === tipo) || null;
}

export function describirCategoriaHotel(estrellas: CategoriaEstrellas): string {
  switch (estrellas) {
    case 1:
      return 'Hospedaje esencial y funcional';
    case 2:
      return 'Hotel turístico estándar';
    case 3:
      return 'Hotel confortable de servicios completos';
    case 4:
      return 'Hotel superior de alta gama';
    case 5:
      return 'Gran categoría y servicios exclusivos';
  }
}

export function esTipoCompatibleConCapacidad(
  tipoHabitacion: TipoHabitacion,
  cantidadHuespedes: number
): boolean {
  return cantidadHuespedes <= CAPACIDAD_POR_TIPO[tipoHabitacion];
}

export function calcularOcupacionPorFecha(
  habitaciones: Habitacion[],
  reservas: Reserva[],
  fecha: string
): { ocupadas: number; operativas: number; porcentaje: number } {
  const operativasIds = new Set(
    habitaciones.filter((h) => h.estado !== 'Fuera de servicio').map((h) => h.id)
  );
  const ocupadasIds = new Set<string>();
  for (const r of reservas) {
    if (
      r.estado !== 'Cancelada' &&
      r.estado !== 'No presentado' &&
      r.estado !== 'Egresado' &&
      r.fechaIngreso <= fecha &&
      r.fechaSalida > fecha &&
      operativasIds.has(r.habitacionId)
    ) {
      ocupadasIds.add(r.habitacionId);
    }
  }
  const operativas = operativasIds.size;
  const ocupadas = ocupadasIds.size;
  return {
    ocupadas,
    operativas,
    porcentaje: operativas > 0 ? Math.round((ocupadas / operativas) * 100) : 0,
  };
}

export interface ResultadoTarifaDinamica {
  tarifaBase: number;
  tarifaFinal: number;
  ajustePorcentajeTotal: number;
  reglasAplicadas: {
    id: string;
    nombre: string;
    impactoPorcentaje: number;
  }[];
}

export function calcularTarifaDinamica(params: {
  tarifaBase: number;
  fechaIngreso: string;
  fechaSalida: string;
  porcentajeOcupacionGrilla: number;
  reglas: ReglaTarifa[];
}): ResultadoTarifaDinamica {
  const base = Number.isFinite(params.tarifaBase) ? Math.max(0, Math.round(params.tarifaBase)) : 0;
  const reglasAplicadas: ResultadoTarifaDinamica['reglasAplicadas'] = [];
  let ajustePorcentajeTotal = 0;

  for (const regla of params.reglas || []) {
    if (!regla.activa || !Number.isFinite(regla.porcentaje) || regla.porcentaje <= 0) continue;

    let coincide = false;
    if (regla.condicion === 'ocupacion_minima') {
      coincide = params.porcentajeOcupacionGrilla >= (regla.umbralOcupacion ?? 75);
    } else if (regla.condicion === 'ocupacion_maxima') {
      coincide = params.porcentajeOcupacionGrilla <= (regla.umbralOcupacion ?? 30);
    } else if (regla.condicion === 'temporada_fechas') {
      if (regla.fechaDesde && regla.fechaHasta) {
        coincide = rangosSeSuperponen(
          params.fechaIngreso,
          params.fechaSalida > params.fechaIngreso ? params.fechaSalida : params.fechaIngreso,
          regla.fechaDesde,
          regla.fechaHasta
        ) || (params.fechaIngreso >= regla.fechaDesde && params.fechaIngreso <= regla.fechaHasta);
      }
    } else if (regla.condicion === 'fin_de_semana') {
      coincide = esFinDeSemana(params.fechaIngreso);
    }

    if (coincide) {
      const impacto = regla.tipoAjuste === 'recargo' ? regla.porcentaje : -regla.porcentaje;
      ajustePorcentajeTotal += impacto;
      reglasAplicadas.push({
        id: regla.id,
        nombre: regla.nombre,
        impactoPorcentaje: impacto,
      });
    }
  }

  const factor = Math.max(0.3, 1 + ajustePorcentajeTotal / 100);
  const tarifaFinal = Math.max(1000, Math.round((base * factor) / 100) * 100);

  return {
    tarifaBase: base,
    tarifaFinal,
    ajustePorcentajeTotal,
    reglasAplicadas,
  };
}
