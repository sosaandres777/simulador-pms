import React, { useMemo } from 'react';
import { ArrowRight, ConciergeBell, Sparkles, Wallet, Wrench } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { ModuloActivo } from '../types/pms';
import { formatearMoneda } from '../utils/dates';

interface DepartmentsViewProps {
  onNavegarModulo: (modulo: ModuloActivo) => void;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({ onNavegarModulo }) => {
  const { estado } = usePms();
  const hoyOp = estado.config.fechaOperativa;

  const { llegadasHoy, salidasHoy } = useMemo(() => {
    let llegadas = 0;
    let salidas = 0;
    for (const r of estado.reservas) {
      if (r.estado === 'Reservada' && r.fechaIngreso <= hoyOp) llegadas++;
      else if ((r.estado === 'Alojado' || r.estado === 'Egreso del día') && r.fechaSalida <= hoyOp) {
        salidas++;
      }
    }
    return { llegadasHoy: llegadas, salidasHoy: salidas };
  }, [estado.reservas, hoyOp]);

  const { despertadoresPendientes, avisosMantenimiento } = useMemo(() => {
    let despertadores = 0;
    let mant = 0;
    for (const n of estado.novedades) {
      if (n.resuelta) continue;
      if (n.categoria === 'Despertador') despertadores++;
      else if (n.categoria === 'Mantenimiento') mant++;
    }
    return { despertadoresPendientes: despertadores, avisosMantenimiento: mant };
  }, [estado.novedades]);

  const quejasPendientes = useMemo(
    () => estado.quejas.filter((q) => !q.seguimientoCompletado).length,
    [estado.quejas]
  );

  const { habSucias, habEnLimpieza, habLimpias, cantidadMantenimiento } = useMemo(() => {
    let sucias = 0;
    let limpieza = 0;
    let limpias = 0;
    let mant = 0;
    for (const h of estado.habitaciones) {
      if (h.estado === 'Libre y sucia') sucias++;
      else if (h.estado === 'En limpieza') limpieza++;
      else if (h.estado === 'Libre y limpia') limpias++;
      else if (h.estado === 'Fuera de servicio') mant++;
    }
    return {
      habSucias: sucias,
      habEnLimpieza: limpieza,
      habLimpias: limpias,
      cantidadMantenimiento: mant,
    };
  }, [estado.habitaciones]);

  const cajaAbierta = useMemo(
    () => estado.turnosCaja.find((t) => t.abierta) || null,
    [estado.turnosCaja]
  );
  const saldoPendiente = useMemo(() => {
    const totalCargos = estado.cargos.reduce((a, b) => a + b.total, 0);
    const totalPagos = estado.pagos.reduce((a, b) => a + b.monto, 0);
    return Math.max(0, totalCargos - totalPagos);
  }, [estado.cargos, estado.pagos]);

  const departamentos: {
    id: string;
    nombre: string;
    responsable: string;
    cobertura: string;
    icono: React.ReactNode;
    funciones: string[];
    indicadores: { etiqueta: string; valor: string }[];
    accionEtiqueta: string;
    moduloDestino: ModuloActivo;
  }[] = [
    {
      id: 'dep-recepcion',
      nombre: 'Recepción y reservas',
      responsable: 'Jefatura de Recepción · Turnos Mañana, Tarde y Noche',
      cobertura: estado.config.serviciosIncluidos.atencion_24hs
        ? 'Atención y reservas las 24 hs'
        : 'Horario diurno extendido',
      icono: <ConciergeBell className="h-4 w-4 text-amber-700 dark:text-amber-400" />,
      funciones: [
        'Atención de llegadas con reserva, ingresos sin reserva y asignación de habitaciones.',
        'Control de llaves, tarjetas de garantía, recordatorios, despertadores y pase de novedades.',
        'Gestión de reclamos con protocolo de disculpas, reubicación y seguimiento.',
      ],
      indicadores: [
        { etiqueta: 'Ingresos pendientes hoy', valor: String(llegadasHoy) },
        { etiqueta: 'Egresos del día', valor: String(salidasHoy) },
        { etiqueta: 'Despertadores activos', valor: String(despertadoresPendientes) },
        { etiqueta: 'Quejas en seguimiento', valor: String(quejasPendientes) },
      ],
      accionEtiqueta: 'Ir a Ingresos y egresos',
      moduloDestino: 'movimientos',
    },
    {
      id: 'dep-gobernanta',
      nombre: 'Gobernanta y limpieza',
      responsable: 'Supervisión de Pisos y Mucamas',
      cobertura: 'Cobertura diaria de habitaciones y áreas comunes',
      icono: <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" />,
      funciones: [
        'Limpieza y repaso diario de habitaciones ocupadas y salidas liberadas por recepción.',
        'Recambio diario de toallones, shampoo y acondicionador según estándar del hotel.',
        'Confirmación de estado "Libre y limpia" en tiempo real para habilitar nuevos ingresos.',
      ],
      indicadores: [
        { etiqueta: 'Libres y limpias', valor: String(habLimpias) },
        { etiqueta: 'Libres y sucias', valor: String(habSucias) },
        { etiqueta: 'En limpieza ahora', valor: String(habEnLimpieza) },
      ],
      accionEtiqueta: 'Abrir Tablero de limpieza',
      moduloDestino: 'limpieza',
    },
    {
      id: 'dep-mantenimiento',
      nombre: 'Mantenimiento técnico',
      responsable: 'Área Técnica y Servicios Generales',
      cobertura: 'Mantenimiento preventivo y correctivo',
      icono: <Wrench className="h-4 w-4 text-rose-700 dark:text-rose-400" />,
      funciones: [
        'Atención de fallas eléctricas, sanitarias, calefacción central, ventiladores y cerraduras.',
        'Bloqueo preventivo "Fuera de servicio" y alta técnica coordinada con Recepción.',
        'Control de salones para eventos, iluminación y equipamiento audiovisual.',
      ],
      indicadores: [
        { etiqueta: 'Habitaciones fuera de servicio', valor: String(cantidadMantenimiento) },
        { etiqueta: 'Novedades técnicas abiertas', valor: String(avisosMantenimiento) },
      ],
      accionEtiqueta: 'Ver estados y bloqueos',
      moduloDestino: 'limpieza',
    },
    {
      id: 'dep-admin',
      nombre: 'Administración y caja',
      responsable: 'Tesorería, Facturación y Auditoría',
      cobertura: 'Control de cuentas corrientes, caja por turno y cierre diario',
      icono: <Wallet className="h-4 w-4 text-slate-800 dark:text-slate-200" />,
      funciones: [
        'Control de cuentas corrientes, cobros por medios de pago y emisión de Factura A, B y C.',
        'Apertura, arqueo y cierre de caja en cada cambio de turno de recepción.',
        'Auditoría nocturna, presupuestos de eventos y análisis de ADR, RevPAR y captación.',
      ],
      indicadores: [
        {
          etiqueta: 'Caja actual',
          valor: cajaAbierta ? `Abierta (${cajaAbierta.turno})` : 'Cerrada',
        },
        { etiqueta: 'Saldo pendiente en cuentas', valor: formatearMoneda(saldoPendiente) },
        { etiqueta: 'Facturas emitidas', valor: String(estado.comprobantes.length) },
        { etiqueta: 'Presupuestos de salones', valor: String(estado.presupuestosEventos.length) },
      ],
      accionEtiqueta: 'Ir a Cuentas y caja',
      moduloDestino: 'cuentas',
    },
  ];

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Organización por departamentos del establecimiento
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Estructura operativa de {estado.config.nombre} con métricas en tiempo real sincronizadas entre áreas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {departamentos.map((dep) => (
          <div
            key={dep.id}
            className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2.5 border-b border-slate-200 pb-2.5 dark:border-slate-800">
                <div className="flex items-start gap-2.5">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
                    {dep.icono}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {dep.nombre}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {dep.responsable} · {dep.cobertura}
                    </p>
                  </div>
                </div>
              </div>

              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {dep.funciones.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>

              <div className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                {dep.indicadores.map((ind) => (
                  <div key={ind.etiqueta}>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {ind.etiqueta}
                    </span>
                    <strong className="font-mono-tabular text-sm text-slate-900 dark:text-slate-100">
                      {ind.valor}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onNavegarModulo(dep.moduloDestino)}
                className="inline-flex min-h-[40px] sm:min-h-[34px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <span>{dep.accionEtiqueta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
