import { EtapaComunicacion, Habitacion, HotelConfig, Huesped, Reserva } from '../types/pms';
import { formatearFechaCorta } from './dates';

export interface DefinicionEtapaMensaje {
  etapa: EtapaComunicacion;
  etiqueta: string;
  momento: string;
  descripcion: string;
}

export const ETAPAS_COMUNICACION: DefinicionEtapaMensaje[] = [
  {
    etapa: 'confirmacion',
    etiqueta: 'Confirmación de reserva',
    momento: 'Al reservar',
    descripcion: 'Resumen de fechas, categoría, desayuno y datos del establecimiento.',
  },
  {
    etapa: 'preingreso',
    etiqueta: 'Recordatorio previo e ingreso digital',
    momento: '24-48 hs antes',
    descripcion: 'Horarios de llegada, ubicación y solicitud anticipada de datos para agilizar recepción.',
  },
  {
    etapa: 'estadia',
    etiqueta: 'Consulta durante la estadía',
    momento: 'Alojado',
    descripcion: 'Control de bienestar en habitación, limpieza, desayuno y asistencia en turno.',
  },
  {
    etapa: 'postegreso',
    etiqueta: 'Agradecimiento y reseña',
    momento: 'Luego del egreso',
    descripcion: 'Despedida cordial e invitación a dejar opinión sobre la estadía.',
  },
];

export function generarPlantillaMensajeHuesped(params: {
  etapa: EtapaComunicacion;
  config: HotelConfig;
  huesped: Huesped;
  reserva: Reserva;
  habitacion?: Habitacion;
}): { asunto: string; contenido: string } {
  const { etapa, config, huesped, reserva, habitacion } = params;
  const saludo = `Hola ${huesped.nombre} ${huesped.apellido},`;
  const unidad = habitacion ? `habitación ${habitacion.numero} (${habitacion.tipo})` : reserva.tipoSolicitado;
  const fIngreso = formatearFechaCorta(reserva.fechaIngreso);
  const fEgreso = formatearFechaCorta(reserva.fechaSalida);

  switch (etapa) {
    case 'confirmacion':
      return {
        asunto: `Confirmación de reserva ${reserva.codigo} · ${config.nombre}`,
        contenido: `${saludo}\n\nConfirmamos tu reserva ${reserva.codigo} en ${config.nombre} (${config.direccionHotel}, ${config.zonaBarrio}).\n• Ingreso: ${fIngreso} desde las ${config.horaIngreso} hs\n• Egreso: ${fEgreso} hasta las ${config.horaEgreso} hs\n• Unidad asignada: ${unidad} para ${reserva.cantidadHuespedes} pasajero(s)\n• Régimen incluido: ${reserva.tipoDesayuno}\n\nAnte cualquier consulta o cambio de horario de llegada, escribinos o comunicate al ${config.telefonoHotel}.\n¡Te esperamos!`,
      };
    case 'preingreso':
      return {
        asunto: `Recordatorio de llegada e ingreso digital · Reserva ${reserva.codigo}`,
        contenido: `${saludo}\n\nTu ingreso en ${config.nombre} está previsto para el ${fIngreso} a partir de las ${config.horaIngreso} hs.\n\nPara agilizar tu recepción en mostrador mediante nuestro ingreso digital previo, podés confirmarnos:\n1. Horario estimado de llegada.\n2. Si necesitás cochera cubierta o preferencias de almohadas.\n3. Datos fiscales en caso de requerir Factura A.\n\nDirección: ${config.direccionHotel} · Desayuno servido de ${config.horarioDesayuno} hs.\n¡Buen viaje!`,
      };
    case 'estadia':
      return {
        asunto: `¿Cómo va tu estadía en ${config.nombre}? · Hab. ${habitacion?.numero || ''}`,
        contenido: `${saludo}\n\nQueremos asegurarnos de que estés disfrutando tu estadía en la ${unidad}.\nSi necesitás repaso de limpieza en un horario puntual, toallones adicionales, despertador o reservar mesa para el desayuno (${config.horarioDesayuno} hs), respondé este mensaje o avisá en recepción las 24 hs.\n\nAtentamente,\nEquipo de Recepción · ${config.nombre}`,
      };
    case 'postegreso':
      return {
        asunto: `¡Gracias por elegir ${config.nombre}! · Estadía ${reserva.codigo}`,
        contenido: `${saludo}\n\nMuchas gracias por habernos visitado en ${config.nombre}.\nEsperamos que tu estadía haya sido cómoda y que el servicio de recepción, limpieza y ${reserva.tipoDesayuno.toLowerCase()} haya cumplido tus expectativas.\n\nTu opinión nos ayuda a seguir mejorando cada día: si querés compartir una reseña o comentario sobre tu experiencia, te lo agradecemos mucho.\n¡Hasta la próxima!`,
      };
  }
}
