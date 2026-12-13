import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BarChart3, MoonStar, Play, TrendingUp } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import {
  diferenciaDias,
  formatearFechaCorta,
  formatearFechaLarga,
  formatearMoneda,
  generarRangoFechas,
  sumarDias,
} from '../utils/dates';

export const NightAuditAndReports: React.FC = () => {
  const { estado, ejecutarAuditoriaNocturna } = usePms();
  const [marcarNoPresentados, setMarcarNoPresentados] = useState(true);
  const [obsAuditoria, setObsAuditoria] = useState('');
  const [diasProyeccion, setDiasProyeccion] = useState<7 | 14>(7);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const timerMensajeRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    };
  }, []);

  const hoyOp = estado.config.fechaOperativa;
  const totalHabitaciones = estado.habitaciones.length;

  const habsDisponiblesOperativas = useMemo(
    () => estado.habitaciones.filter((h) => h.estado !== 'Fuera de servicio').length,
    [estado.habitaciones]
  );

  const metricas = useMemo(() => {
    const estadiasActivasHoy = estado.reservas.filter(
      (r) =>
        (r.estado === 'Alojado' || r.estado === 'Egreso del día') && r.fechaSalida > hoyOp
    );
    const ocupacionHoyPorc =
      habsDisponiblesOperativas > 0
        ? Math.round((estadiasActivasHoy.length / habsDisponiblesOperativas) * 100)
        : 0;
    const ingresoAlojamientoHoy = estadiasActivasHoy.reduce((acc, r) => acc + r.tarifaNoche, 0);
    const adrHoy =
      estadiasActivasHoy.length > 0
        ? Math.round(ingresoAlojamientoHoy / estadiasActivasHoy.length)
        : 0;
    const revparHoy =
      habsDisponiblesOperativas > 0
        ? Math.round(ingresoAlojamientoHoy / habsDisponiblesOperativas)
        : 0;

    const reservasCaptadasHoy = estado.reservas.filter(
      (r) => r.estado !== 'Cancelada' && r.fechaCreacion === hoyOp
    );
    const nochesCaptadasHoy = reservasCaptadasHoy.reduce(
      (acc, r) => acc + Math.max(1, diferenciaDias(r.fechaIngreso, r.fechaSalida)),
      0
    );
    const montoCaptadoHoy = reservasCaptadasHoy.reduce(
      (acc, r) => acc + Math.max(1, diferenciaDias(r.fechaIngreso, r.fechaSalida)) * r.tarifaNoche,
      0
    );

    const llegadasPendientesHoy = estado.reservas.filter(
      (r) => r.estado === 'Reservada' && r.fechaIngreso <= hoyOp
    );
    const egresosPendientesHoy = estado.reservas.filter(
      (r) => (r.estado === 'Alojado' || r.estado === 'Egreso del día') && r.fechaSalida <= hoyOp
    );

    return {
      estadiasActivasHoy,
      ocupacionHoyPorc,
      adrHoy,
      revparHoy,
      reservasCaptadasHoy,
      nochesCaptadasHoy,
      montoCaptadoHoy,
      llegadasPendientesHoy,
      egresosPendientesHoy,
    };
  }, [estado.reservas, hoyOp, habsDisponiblesOperativas]);

  const { ingresoTotalCargado, cuentasPendientes } = useMemo(() => {
    const devengado = estado.cargos.reduce((a, b) => a + b.total, 0);
    const cobrado = estado.pagos.reduce((a, b) => a + b.monto, 0);
    return {
      ingresoTotalCargado: devengado,
      cuentasPendientes: Math.max(0, devengado - cobrado),
    };
  }, [estado.cargos, estado.pagos]);

  const cajaAbierta = useMemo(
    () => estado.turnosCaja.find((t) => t.abierta) || null,
    [estado.turnosCaja]
  );

  const proyeccionDias = useMemo(() => {
    const reservasActivas = estado.reservas.filter(
      (r) =>
        r.estado !== 'Cancelada' &&
        r.estado !== 'No presentado' &&
        r.estado !== 'Egresado'
    );
    return generarRangoFechas(hoyOp, diasProyeccion).map((fecha) => {
      let ocupadas = 0;
      let ingresoEstimado = 0;
      for (const r of reservasActivas) {
        if (r.fechaIngreso <= fecha && r.fechaSalida > fecha) {
          ocupadas++;
          ingresoEstimado += r.tarifaNoche;
        }
      }
      const adrDia = ocupadas > 0 ? Math.round(ingresoEstimado / ocupadas) : 0;
      const porc =
        habsDisponiblesOperativas > 0
          ? Math.round((ocupadas / habsDisponiblesOperativas) * 100)
          : 0;
      return {
        fecha,
        ocupadas,
        porcentaje: porc,
        adrDia,
        ingresoEstimado,
      };
    });
  }, [estado.reservas, hoyOp, diasProyeccion, habsDisponiblesOperativas]);

  const correrAuditoria = () => {
    const res = ejecutarAuditoriaNocturna(marcarNoPresentados, obsAuditoria);
    setObsAuditoria('');
    if (timerMensajeRef.current) window.clearTimeout(timerMensajeRef.current);
    setMensaje(res.mensaje);
    timerMensajeRef.current = window.setTimeout(() => {
      setMensaje(null);
      timerMensajeRef.current = null;
    }, 6000);
  };

  const {
    estadiasActivasHoy,
    ocupacionHoyPorc,
    adrHoy,
    revparHoy,
    reservasCaptadasHoy,
    nochesCaptadasHoy,
    montoCaptadoHoy,
    llegadasPendientesHoy,
    egresosPendientesHoy,
  } = metricas;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#0F172A]">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Auditoría nocturna y reportes comerciales
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Fecha operativa: <strong>{formatearFechaLarga(hoyOp)}</strong> · ADR, RevPAR, ocupación, captación (pickup) y proyección.
        </p>
      </div>

      {mensaje && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          {mensaje}
        </div>
      )}

      {/* Franja compacta de indicadores comerciales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800">
        <div className="bg-white p-3.5 dark:bg-[#0F172A]">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Ocupación actual
          </span>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-50">
            {ocupacionHoyPorc}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {estadiasActivasHoy.length} / {habsDisponiblesOperativas} operativas ({totalHabitaciones} tot.)
          </p>
        </div>

        <div className="bg-white p-3.5 dark:bg-[#0F172A]">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Tarifa promedio diaria (ADR)
          </span>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-50">
            {formatearMoneda(adrHoy)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Promedio por habitación ocupada
          </p>
        </div>

        <div className="bg-white p-3.5 dark:bg-[#0F172A]">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Ingreso por hab. disp. (RevPAR)
          </span>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-teal-700 dark:text-teal-400">
            {formatearMoneda(revparHoy)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Rendimiento sobre inventario útil
          </p>
        </div>

        <div className="bg-white p-3.5 dark:bg-[#0F172A]">
          <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
            <span>Captación del día (Pickup)</span>
          </span>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-50">
            +{nochesCaptadasHoy} noches
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {reservasCaptadasHoy.length} reservas · {formatearMoneda(montoCaptadoHoy)}
          </p>
        </div>

        <div className="bg-white p-3.5 dark:bg-[#0F172A]">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Cuentas por cobrar
          </span>
          <p className="mt-1 font-mono-tabular text-xl font-bold text-amber-700 dark:text-amber-400">
            {formatearMoneda(cuentasPendientes)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Devengado: {formatearMoneda(ingresoTotalCargado)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3.5 h-fit dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
            <MoonStar className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Ejecución de auditoría nocturna
            </h3>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Controles previos al cierre del día {hoyOp}:
            </p>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex justify-between">
                <span>Reservas sin ingresar hasta hoy:</span>
                <strong className="font-mono-tabular">{llegadasPendientesHoy.length}</strong>
              </div>
              <div className="flex justify-between">
                <span>Egresos del día sin finalizar:</span>
                <strong className="font-mono-tabular">{egresosPendientesHoy.length}</strong>
              </div>
              <div className="flex justify-between">
                <span>Caja de recepción:</span>
                <strong>{cajaAbierta ? `Abierta (${cajaAbierta.turno})` : 'Cerrada'}</strong>
              </div>
            </div>

            {(llegadasPendientesHoy.length > 0 || egresosPendientesHoy.length > 0) && (
              <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Hay movimientos pendientes en la jornada actual. Podés resolverlos o marcar las llegadas no concretadas como "No presentado".
                </span>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={marcarNoPresentados}
              onChange={(e) => setMarcarNoPresentados(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Marcar llegadas vencidas sin ingreso como "No presentado"</span>
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Observaciones de auditoría
            </label>
            <input
              type="text"
              value={obsAuditoria}
              onChange={(e) => setObsAuditoria(e.target.value)}
              placeholder="Ej.: Cierre conforme, imputación de tarifas nocturnas sin novedades."
              className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Avanzará al: <strong className="font-mono-tabular">{sumarDias(hoyOp, 1)}</strong>
            </span>
            <button
              type="button"
              onClick={correrAuditoria}
              className="inline-flex min-h-[42px] sm:min-h-[34px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Ejecutar auditoría nocturna</span>
            </button>
          </div>
        </div>

        {/* Proyección a 7 o 14 días */}
        <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Proyección de ocupación, ADR e ingresos
              </h3>
            </div>
            <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDiasProyeccion(7)}
                className={`min-h-[34px] sm:min-h-[26px] rounded px-2.5 font-medium ${
                  diasProyeccion === 7
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                7 días
              </button>
              <button
                type="button"
                onClick={() => setDiasProyeccion(14)}
                className={`min-h-[34px] sm:min-h-[26px] rounded px-2.5 font-medium ${
                  diasProyeccion === 14
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                14 días
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[380px] scroll-tactil pr-1">
            {proyeccionDias.map((d) => (
              <div key={d.fecha} className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {formatearFechaCorta(d.fecha)}
                  </span>
                  <div className="flex items-center gap-2.5 font-mono-tabular">
                    <span className="text-slate-500 dark:text-slate-400">
                      {d.ocupadas} hab. ({d.porcentaje}%)
                    </span>
                    <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                      ADR {formatearMoneda(d.adrDia)}
                    </span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatearMoneda(d.ingresoEstimado)}
                    </strong>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden dark:bg-slate-800">
                  <div
                    className="h-full bg-slate-800 dark:bg-blue-500 transition-all"
                    style={{ width: `${Math.min(100, d.porcentaje)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Historial de auditorías */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="rounded-t-lg border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
          Historial de cierres nocturnos ({estado.auditorias.length})
        </div>

        {/* Vista móvil */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {estado.auditorias.map((aud) => (
            <div key={aud.id} className="p-3.5 space-y-1">
              <div className="flex justify-between font-semibold">
                <span className="font-mono-tabular">
                  {aud.fechaAuditada} → {aud.nuevaFechaOperativa}
                </span>
                <span className="font-mono-tabular">{formatearMoneda(aud.montoTotalCargado)}</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                {aud.cargosAlojamientoGenerados} cargos noche · {aud.noPresentadosMarcados} no presentados
              </p>
              {aud.observaciones && (
                <p className="text-slate-700 dark:text-slate-300">{aud.observaciones}</p>
              )}
            </div>
          ))}
        </div>

        {/* Tabla escritorio */}
        <table className="hidden md:table w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2 font-medium">Fecha auditada</th>
              <th className="px-4 py-2 font-medium">Nueva fecha</th>
              <th className="px-4 py-2 font-medium">Ejecutada</th>
              <th className="px-4 py-2 text-right font-medium">Cargos noche</th>
              <th className="px-4 py-2 text-right font-medium">No presentados</th>
              <th className="px-4 py-2 text-right font-medium">Monto imputado</th>
              <th className="px-4 py-2 font-medium">Observaciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {estado.auditorias.map((aud) => (
              <tr key={aud.id}>
                <td className="px-4 py-2 font-mono-tabular font-semibold">{aud.fechaAuditada}</td>
                <td className="px-4 py-2 font-mono-tabular">{aud.nuevaFechaOperativa}</td>
                <td className="px-4 py-2 font-mono-tabular text-slate-500 dark:text-slate-400">
                  {aud.ejecutadaEn}
                </td>
                <td className="px-4 py-2 text-right font-mono-tabular">
                  {aud.cargosAlojamientoGenerados}
                </td>
                <td className="px-4 py-2 text-right font-mono-tabular">
                  {aud.noPresentadosMarcados}
                </td>
                <td className="px-4 py-2 text-right font-mono-tabular font-semibold">
                  {formatearMoneda(aud.montoTotalCargado)}
                </td>
                <td className="px-4 py-2 text-slate-600 dark:text-slate-300">
                  {aud.observaciones}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
