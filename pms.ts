export type CategoriaEstrellas = 1 | 2 | 3 | 4 | 5;

export type TemaAplicacion = 'claro' | 'nocturno' | 'automatico';

export type TipoPropiedad =
  | 'Hotel principal'
  | 'Anexo / departamentos temporarios'
  | 'Unidades especiales';

export type TipoHabitacion =
  | 'Single'
  | 'Doble matrimonial'
  | 'Doble twin'
  | 'Triple'
  | 'Cuádruple'
  | 'Suite'
  | 'Comunicadas / familiares';

export type EstadoHabitacion =
  | 'Libre y limpia'
  | 'Libre y sucia'
  | 'En limpieza'
  | 'Ocupada'
  | 'Fuera de servicio';

export type EstadoEstadia =
  | 'Reservada'
  | 'Alojado'
  | 'Egreso del día'
  | 'No presentado'
  | 'Egresado'
  | 'Cancelada';

export type OrigenReserva =
  | 'Recepción directa'
  | 'Sin reserva'
  | 'Motor web propio'
  | 'Booking'
  | 'Despegar'
  | 'Expedia'
  | 'Agencia corporativa';

export type TipoDesayuno =
  | 'Sin desayuno'
  | 'Desayuno continental'
  | 'Desayuno buffet'
  | 'Desayuno americano'
  | 'Desayuno brasilero';

export type CategoriaExtra =
  | 'Desayuno'
  | 'Frigobar'
  | 'Bar / restaurante'
  | 'Lavandería'
  | 'Spa'
  | 'Salones / eventos'
  | 'Alojamiento'
  | 'Cochera / otros';

export type TipoFactura = 'Factura A' | 'Factura B' | 'Factura C';

export type MedioPago =
  | 'Efectivo'
  | 'Tarjeta de débito'
  | 'Tarjeta de crédito'
  | 'Transferencia bancaria'
  | 'Billetera virtual';

export type TurnoRecepcion = 'Mañana' | 'Tarde' | 'Noche';

export type PeriodoFuncionamiento = 'Todo el año' | 'Por temporada';

export type ServicioHotelId =
  | 'desayuno'
  | 'bano_privado'
  | 'tv_cable'
  | 'calefaccion_central'
  | 'wifi'
  | 'ventiladores'
  | 'servicio_mucamas'
  | 'deposito_equipaje'
  | 'caja_seguridad'
  | 'area_medica'
  | 'atencion_24hs'
  | 'recambio_amenidades';

export type ModuloActivo =
  | 'grilla'
  | 'movimientos'
  | 'huespedes'
  | 'limpieza'
  | 'puntoventa'
  | 'cuentas'
  | 'canales'
  | 'auditoria'
  | 'novedades'
  | 'departamentos'
  | 'practica'
  | 'configuracion';

export type EtapaComunicacion = 'confirmacion' | 'preingreso' | 'estadia' | 'postegreso';

export type CanalComunicacion =
  | 'Correo electrónico'
  | 'Mensajería instantánea'
  | 'Nota en recepción';

export interface MensajeHuesped {
  id: string;
  reservaId: string;
  huespedId: string;
  etapa: EtapaComunicacion;
  canal: CanalComunicacion;
  asunto: string;
  contenido: string;
  enviadoEn: string;
  operador: string;
  estadoEnvio: 'Enviado' | 'Borrador guardado';
}

export type AreaPuntoVenta = 'Bar' | 'Restaurante' | 'Cafetería' | 'Frigobar';

export interface ProductoPuntoVenta {
  id: string;
  nombre: string;
  area: AreaPuntoVenta;
  precioVenta: number;
  costoUnitario: number;
  insumoPrincipal: string;
  existenciaActual: number;
  unidad: string;
  activo: boolean;
}

export interface ItemVentaPuntoVenta {
  productoId: string;
  nombre: string;
  area: AreaPuntoVenta;
  cantidad: number;
  precioUnitario: number;
  costoUnitario: number;
  subtotalVenta: number;
  subtotalCosto: number;
}

export interface VentaPuntoVenta {
  id: string;
  codigo: string;
  fechaHora: string;
  fechaOperativa: string;
  areaPrincipal: AreaPuntoVenta;
  destino: 'Cargo a habitación' | 'Venta directa en mostrador';
  reservaId?: string;
  habitacionNumero?: string;
  medioPago?: MedioPago;
  items: ItemVentaPuntoVenta[];
  totalVenta: number;
  costoTotal: number;
  margenBruto: number;
  operador: string;
  observacion?: string;
}

export type CondicionReglaTarifa =
  | 'ocupacion_minima'
  | 'ocupacion_maxima'
  | 'temporada_fechas'
  | 'fin_de_semana';

export interface ReglaTarifa {
  id: string;
  nombre: string;
  activa: boolean;
  condicion: CondicionReglaTarifa;
  umbralOcupacion?: number;
  fechaDesde?: string;
  fechaHasta?: string;
  tipoAjuste: 'recargo' | 'descuento';
  porcentaje: number;
}

export interface HotelConfig {
  nombre: string;
  tipoPropiedad: TipoPropiedad;
  estrellas: CategoriaEstrellas;
  fechaOperativa: string; // YYYY-MM-DD
  tema: TemaAplicacion;
  horaIngreso: string;
  horaEgreso: string;
  horarioDesayuno: string;
  cuitHotel: string;
  direccionHotel: string;
  zonaBarrio: string;
  telefonoHotel: string;
  correoHotel: string;
  sitioWebRedes: string;
  periodoFuncionamiento: PeriodoFuncionamiento;
  detalleTemporada?: string;
  serviciosIncluidos: Record<ServicioHotelId, boolean>;
  tarifasPorTipo: Record<TipoHabitacion, number>;
  adicionalesSugeridos: Record<Exclude<CategoriaExtra, 'Alojamiento'>, number>;
  tarifasDesayuno: Record<Exclude<TipoDesayuno, 'Sin desayuno'>, number>;
  reglasTarifa: ReglaTarifa[];
}

export interface Habitacion {
  id: string;
  numero: string;
  piso: number;
  tipo: TipoHabitacion;
  capacidadMaxima: number;
  estado: EstadoHabitacion;
  tarifaBase: number;
  camas: string;
  notaMantenimiento?: string;
  ultimaActualizacionLimpieza?: string;
}

export interface Huesped {
  id: string;
  nombre: string;
  apellido: string;
  tipoDocumento: 'DNI' | 'Pasaporte' | 'Cédula';
  numeroDocumento: string;
  nacionalidad: string;
  telefono: string;
  correo: string;
  cuit?: string;
  condicionIva: 'Consumidor final' | 'Responsable inscripto' | 'Monotributista' | 'Exento';
  preferencias: string;
  notas: string;
  frecuente: boolean;
}

export interface MovimientoHistorialReserva {
  id: string;
  fechaHora: string;
  descripcion: string;
  operador: string;
}

export interface Reserva {
  id: string;
  codigo: string;
  huespedId: string;
  habitacionId: string;
  tipoSolicitado: TipoHabitacion;
  fechaIngreso: string; // YYYY-MM-DD
  fechaSalida: string; // YYYY-MM-DD
  fechaCreacion?: string; // YYYY-MM-DD para cálculo de captación
  cantidadHuespedes: number;
  estado: EstadoEstadia;
  origen: OrigenReserva;
  tipoDesayuno: TipoDesayuno;
  tarifaNoche: number;
  garantiaTarjeta?: string;
  numeroLlave?: string;
  recordatoriosEntregados?: boolean;
  observaciones: string;
  historial: MovimientoHistorialReserva[];
}

export interface CargoFolio {
  id: string;
  reservaId: string;
  fecha: string;
  categoria: CategoriaExtra;
  descripcion: string;
  cantidad: number;
  montoUnitario: number;
  total: number;
}

export interface PagoFolio {
  id: string;
  reservaId: string;
  fechaHora: string;
  medioPago: MedioPago;
  monto: number;
  referencia: string;
  comprobanteEmitido?: TipoFactura;
}

export interface ComprobanteEmitido {
  id: string;
  numero: string;
  tipo: TipoFactura;
  fechaEmision: string;
  reservaId: string;
  huespedNombre: string;
  documentoOCuit: string;
  condicionIva: string;
  detalle: string;
  subtotal: number;
  iva: number;
  total: number;
  medioPago: MedioPago;
}

export interface MovimientoCaja {
  id: string;
  fechaHora: string;
  tipo: 'Ingreso' | 'Egreso';
  concepto: string;
  medioPago: MedioPago;
  monto: number;
}

export interface TurnoCaja {
  id: string;
  turno: TurnoRecepcion;
  recepcionista: string;
  fechaOperativa: string;
  abierta: boolean;
  horaApertura: string;
  horaCierre?: string;
  saldoInicial: number;
  movimientos: MovimientoCaja[];
  observacionCierre?: string;
}

export interface SolicitudCanal {
  id: string;
  canal: Exclude<OrigenReserva, 'Recepción directa' | 'Sin reserva'>;
  codigoExterno: string;
  nombreHuesped: string;
  apellidoHuesped: string;
  documento: string;
  telefono: string;
  correo: string;
  tipoHabitacion: TipoHabitacion;
  fechaIngreso: string;
  fechaSalida: string;
  cantidadHuespedes: number;
  tarifaNoche: number;
  observaciones: string;
  recibidaEn: string;
  estado: 'Pendiente' | 'Confirmada' | 'Rechazada sin disponibilidad';
}

export interface EntradaNovedad {
  id: string;
  fechaHora: string;
  fechaOperativa: string;
  turno: TurnoRecepcion;
  autor: string;
  categoria:
    | 'Recepción'
    | 'Limpieza'
    | 'Mantenimiento'
    | 'Facturación'
    | 'Movimiento de habitación'
    | 'Queja / reclamo'
    | 'Despertador'
    | 'Urgente';
  habitacionNumero?: string;
  mensaje: string;
  resuelta: boolean;
  horaDespertador?: string;
  seguimientoPendiente?: string;
}

export interface RegistroQueja {
  id: string;
  fechaHora: string;
  reservaId: string;
  huespedNombre: string;
  habitacionOrigenNumero: string;
  habitacionDestinoNumero?: string;
  motivo: 'Ruido' | 'Olor' | 'Falla técnica en habitación' | 'Limpieza' | 'Otro';
  descripcion: string;
  disculpasRegistradas: boolean;
  accionHabitacion:
    | 'Misma habitación'
    | 'Reubicación manteniendo tarifa'
    | 'Reubicación con mejora de categoría';
  atencionPerjuicio: string;
  seguimientoCompletado: boolean;
  operador: string;
}

export interface PresupuestoEvento {
  id: string;
  codigo: string;
  fechaCreacion: string;
  clienteOEmpresa: string;
  contacto: string;
  salon:
    | 'Salón Panorámico (hasta 80 pers.)'
    | 'Sala Ejecutiva (hasta 24 pers.)'
    | 'Salón Jardín (hasta 120 pers.)';
  fechaEvento: string;
  horasUso: number;
  cantidadAsistentes: number;
  tipoCatering:
    | 'Sin servicio gastronómico'
    | 'Pausa de café y medialunas'
    | 'Desayuno continental grupal'
    | 'Desayuno buffet grupal'
    | 'Almuerzo o cena ejecutiva';
  equipamientoAudiovisual: boolean;
  descuentoPorcentaje: number;
  subtotal: number;
  total: number;
  estado: 'Borrador' | 'Enviado' | 'Confirmado';
  observaciones: string;
}

export interface RegistroAuditoria {
  id: string;
  fechaAuditada: string;
  nuevaFechaOperativa: string;
  ejecutadaEn: string;
  habitacionesOcupadas: number;
  cargosAlojamientoGenerados: number;
  montoTotalCargado: number;
  noPresentadosMarcados: number;
  observaciones: string;
}

export interface EscenarioPractica {
  id: string;
  titulo: string;
  nivel: 'Inicial' | 'Intermedio' | 'Avanzado';
  descripcion: string;
  contexto: string;
  pasos: {
    id: string;
    instruccion: string;
    moduloSugerido: ModuloActivo;
  }[];
}

export interface EstadoPMS {
  config: HotelConfig;
  habitaciones: Habitacion[];
  huespedes: Huesped[];
  reservas: Reserva[];
  cargos: CargoFolio[];
  pagos: PagoFolio[];
  comprobantes: ComprobanteEmitido[];
  turnosCaja: TurnoCaja[];
  solicitudesCanal: SolicitudCanal[];
  novedades: EntradaNovedad[];
  quejas: RegistroQueja[];
  presupuestosEventos: PresupuestoEvento[];
  auditorias: RegistroAuditoria[];
  mensajesHuesped: MensajeHuesped[];
  productosPuntoVenta: ProductoPuntoVenta[];
  ventasPuntoVenta: VentaPuntoVenta[];
  pasosPracticaCompletados: Record<string, boolean>;
}

export interface PropiedadAlmacen {
  id: string;
  estado: EstadoPMS;
}

export interface AlmacenMultiPropiedad {
  propiedadActivaId: string;
  propiedades: PropiedadAlmacen[];
}
