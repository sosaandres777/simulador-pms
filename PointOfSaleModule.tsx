import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Coffee,
  Minus,
  PackagePlus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  UtensilsCrossed,
  Wine,
  X,
} from 'lucide-react';
import { usePms } from '../context/PmsContext';
import { AreaPuntoVenta, MedioPago, ProductoPuntoVenta } from '../types/pms';
import { formatearMoneda } from '../utils/dates';

const AREAS_PUNTO_VENTA: AreaPuntoVenta[] = ['Bar', 'Restaurante', 'Cafetería', 'Frigobar'];

interface ItemCarrito {
  productoId: string;
  cantidad: number;
}

export const PointOfSaleModule: React.FC = () => {
  const {
    estado,
    registrarVentaPuntoVenta,
    guardarProductoPuntoVenta,
    reponerInsumoPuntoVenta,
  } = usePms();

  const [subVista, setSubVista] = useState<'mostrador' | 'costos' | 'historial'>('mostrador');
  const [filtroArea, setFiltroArea] = useState<AreaPuntoVenta | 'Todas'>('Todas');
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);

  const [destino, setDestino] = useState<'Cargo a habitación' | 'Venta directa en mostrador'>(
    'Cargo a habitación'
  );
  const [medioPago, setMedioPago] = useState<MedioPago>('Efectivo');
  const [operador, setOperador] = useState('Mostrador y Bar');
  const [observacion, setObservacion] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const timerAvisoRef = useRef<number | null>(null);

  // Formulario nuevo artículo en Costos e insumos
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaArea, setNuevaArea] = useState<AreaPuntoVenta>('Bar');
  const [nuevoPrecio, setNuevoPrecio] = useState(8500);
  const [nuevoCosto, setNuevoCosto] = useState(3000);
  const [nuevoInsumo, setNuevoInsumo] = useState('');
  const [nuevaExistencia, setNuevaExistencia] = useState(20);
  const [nuevaUnidad, setNuevaUnidad] = useState('porción');

  const mostrarAviso = (ok: boolean, texto: string) => {
    if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    setAviso({ ok, texto });
    timerAvisoRef.current = window.setTimeout(() => {
      setAviso(null);
      timerAvisoRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) window.clearTimeout(timerAvisoRef.current);
    };
  }, []);

  const estadiasAlojadas = useMemo(
    () =>
      estado.reservas.filter(
        (r) => r.estado === 'Alojado' || r.estado === 'Egreso del día'
      ),
    [estado.reservas]
  );

  const [reservaSelId, setReservaSelId] = useState<string>(estadiasAlojadas[0]?.id || '');

  useEffect(() => {
    if (estadiasAlojadas.length === 0) {
      if (reservaSelId !== '') setReservaSelId('');
      return;
    }
    if (!estadiasAlojadas.some((r) => r.id === reservaSelId)) {
      setReservaSelId(estadiasAlojadas[0].id);
    }
  }, [estadiasAlojadas, reservaSelId]);

  const mapaHuespedes = useMemo(
    () => new Map(estado.huespedes.map((h) => [h.id, h])),
    [estado.huespedes]
  );
  const mapaHabitaciones = useMemo(
    () => new Map(estado.habitaciones.map((h) => [h.id, h])),
    [estado.habitaciones]
  );
  const mapaProductos = useMemo(
    () => new Map(estado.productosPuntoVenta.map((p) => [p.id, p])),
    [estado.productosPuntoVenta]
  );

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return estado.productosPuntoVenta.filter((p) => {
      if (filtroArea !== 'Todas' && p.area !== filtroArea) return false;
      if (!q) return true;
      return `${p.nombre} ${p.area} ${p.insumoPrincipal}`.toLowerCase().includes(q);
    });
  }, [estado.productosPuntoVenta, filtroArea, busqueda]);

  const { totalCarritoVenta, totalCarritoCosto, margenCarrito } = useMemo(() => {
    let venta = 0;
    let costo = 0;
    for (const item of carrito) {
      const prod = mapaProductos.get(item.productoId);
      if (!prod) continue;
      venta += prod.precioVenta * item.cantidad;
      costo += prod.costoUnitario * item.cantidad;
    }
    return {
      totalCarritoVenta: venta,
      totalCarritoCosto: costo,
      margenCarrito: venta - costo,
    };
  }, [carrito, mapaProductos]);

  const resumenEconomico = useMemo(() => {
    let totalVentas = 0;
    let totalCostos = 0;
    let ventasHoy = 0;
    for (const v of estado.ventasPuntoVenta) {
      totalVentas += v.totalVenta;
      totalCostos += v.costoTotal;
      if (v.fechaOperativa === estado.config.fechaOperativa) {
        ventasHoy += v.totalVenta;
      }
    }
    const margenTotal = totalVentas - totalCostos;
    const margenPorc = totalVentas > 0 ? Math.round((margenTotal / totalVentas) * 100) : 0;
    const stockBajo = estado.productosPuntoVenta.filter((p) => p.existenciaActual <= 10).length;
    return { totalVentas, totalCostos, margenTotal, margenPorc, ventasHoy, stockBajo };
  }, [estado.ventasPuntoVenta, estado.productosPuntoVenta, estado.config.fechaOperativa]);

  const agregarAlCarrito = (prod: ProductoPuntoVenta) => {
    if (prod.existenciaActual <= 0) {
      mostrarAviso(false, `Sin existencias disponibles para "${prod.nombre}".`);
      return;
    }
    setCarrito((prev) => {
      const existente = prev.find((i) => i.productoId === prod.id);
      if (existente) {
        if (existente.cantidad >= prod.existenciaActual) return prev;
        return prev.map((i) =>
          i.productoId === prod.id ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [...prev, { productoId: prod.id, cantidad: 1 }];
    });
  };

  const cambiarCantidadCarrito = (productoId: string, delta: number) => {
    const prod = mapaProductos.get(productoId);
    setCarrito((prev) =>
      prev
        .map((i) => {
          if (i.productoId !== productoId) return i;
          const nueva = i.cantidad + delta;
          if (nueva <= 0) return null;
          if (prod && nueva > prod.existenciaActual) return i;
          return { ...i, cantidad: nueva };
        })
        .filter((x): x is ItemCarrito => x !== null)
    );
  };

  const confirmarPedido = () => {
    const res = registrarVentaPuntoVenta({
      destino,
      reservaId: destino === 'Cargo a habitación' ? reservaSelId : undefined,
      medioPago: destino === 'Venta directa en mostrador' ? medioPago : undefined,
      items: carrito,
      operador,
      observacion,
    });
    mostrarAviso(res.ok, res.mensaje);
    if (res.ok) {
      setCarrito([]);
      setObservacion('');
    }
  };

  const manejarCrearProducto = (e: React.FormEvent) => {
    e.preventDefault();
    const res = guardarProductoPuntoVenta({
      nombre: nuevoNombre,
      area: nuevaArea,
      precioVenta: nuevoPrecio,
      costoUnitario: nuevoCosto,
      insumoPrincipal: nuevoInsumo,
      existenciaActual: nuevaExistencia,
      unidad: nuevaUnidad,
      activo: true,
    });
    mostrarAviso(res.ok, res.mensaje);
    if (res.ok) {
      setNuevoNombre('');
      setNuevoInsumo('');
    }
  };

  const iconoArea = (area: AreaPuntoVenta) => {
    switch (area) {
      case 'Bar':
        return <Wine className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />;
      case 'Restaurante':
        return <UtensilsCrossed className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />;
      case 'Cafetería':
        return <Coffee className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />;
      case 'Frigobar':
        return <ShoppingBag className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />;
    }
  };

  return (
    <div className="space-y-3">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-50">
            <Store className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            <span>Punto de venta, consumos y control de costos</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Cargá consumos rápidos de Bar, Restaurante, Cafetería y Frigobar a la habitación o como venta directa en mostrador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
          {(
            [
              { id: 'mostrador', label: 'Mostrador rápido' },
              { id: 'costos', label: 'Costos e insumos' },
              { id: 'historial', label: `Historial (${estado.ventasPuntoVenta.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubVista(t.id)}
              className={`min-h-[34px] rounded px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                subVista === t.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resumen económico compacto */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Ventas del día</span>
          <strong className="font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-50">
            {formatearMoneda(resumenEconomico.ventasHoy)}
          </strong>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Facturación acumulada</span>
          <strong className="font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-50">
            {formatearMoneda(resumenEconomico.totalVentas)}
          </strong>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Margen bruto ({resumenEconomico.margenPorc}%)
          </span>
          <strong className="font-mono-tabular text-base font-bold text-emerald-700 dark:text-emerald-400">
            {formatearMoneda(resumenEconomico.margenTotal)}
          </strong>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Insumos con baja existencia
          </span>
          <strong
            className={`font-mono-tabular text-base font-bold ${
              resumenEconomico.stockBajo > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {resumenEconomico.stockBajo} artículos
          </strong>
        </div>
      </div>

      {aviso && (
        <div
          className={`flex items-center justify-between rounded-md border px-3.5 py-2 text-xs font-medium ${
            aviso.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} className="p-1">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* SUB-VISTA 1: MOSTRADOR RÁPIDO */}
      {subVista === 'mostrador' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Catálogo de productos */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-3.5 space-y-3 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFiltroArea('Todas')}
                  className={`min-h-[34px] rounded-md border px-2.5 text-xs font-medium transition-colors ${
                    filtroArea === 'Todas'
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Todas
                </button>
                {AREAS_PUNTO_VENTA.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setFiltroArea(area)}
                    className={`min-h-[34px] rounded-md border px-2.5 text-xs font-medium transition-colors ${
                      filtroArea === area
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-blue-600 dark:bg-blue-600'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar artículo..."
                  className="h-9 sm:h-8 w-full rounded-md border border-slate-300 bg-slate-50 pl-8 pr-2.5 text-xs focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {productosFiltrados.map((prod) => {
                const sinStock = prod.existenciaActual <= 0;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    disabled={sinStock}
                    onClick={() => agregarAlCarrito(prod)}
                    className={`flex flex-col justify-between rounded-md border p-3 text-left transition-colors min-h-[78px] ${
                      sinStock
                        ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900'
                        : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {iconoArea(prod.area)}
                          <span>{prod.area}</span>
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {prod.nombre}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-slate-900 dark:text-slate-50 shrink-0">
                        {formatearMoneda(prod.precioVenta)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Existencia:{' '}
                        <strong className="font-mono-tabular text-slate-700 dark:text-slate-300">
                          {prod.existenciaActual}
                        </strong>{' '}
                        {prod.unidad}
                      </span>
                      <span className="text-blue-700 dark:text-blue-400 font-medium">+ Sumar</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ticket / Pedido actual */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Receipt className="h-4 w-4 text-slate-500" />
                <span>Comanda / Pedido actual</span>
              </h3>
              {carrito.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCarrito([])}
                  className="text-xs text-rose-700 hover:underline dark:text-rose-400"
                >
                  Vaciar
                </button>
              )}
            </div>

            {/* Selector de destino */}
            <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDestino('Cargo a habitación')}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  destino === 'Cargo a habitación'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Cargo a habitación
              </button>
              <button
                type="button"
                onClick={() => setDestino('Venta directa en mostrador')}
                className={`min-h-[36px] rounded text-xs font-medium transition-colors ${
                  destino === 'Venta directa en mostrador'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Venta directa mostrador
              </button>
            </div>

            {destino === 'Cargo a habitación' ? (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Habitación / huésped alojado
                </label>
                {estadiasAlojadas.length === 0 ? (
                  <p className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    No hay huéspedes alojados en este momento. Podés registrar una venta directa en mostrador.
                  </p>
                ) : (
                  <select
                    value={reservaSelId}
                    onChange={(e) => setReservaSelId(e.target.value)}
                    className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {estadiasAlojadas.map((r) => {
                      const h = mapaHuespedes.get(r.huespedId);
                      const hab = mapaHabitaciones.get(r.habitacionId);
                      return (
                        <option key={r.id} value={r.id}>
                          Hab. {hab?.numero} · {h ? `${h.apellido}, ${h.nombre}` : r.codigo}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Medio de pago (se registra en caja si está abierta)
                </label>
                <select
                  value={medioPago}
                  onChange={(e) => setMedioPago(e.target.value as MedioPago)}
                  className="h-10 sm:h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta de débito">Tarjeta de débito</option>
                  <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                  <option value="Transferencia bancaria">Transferencia bancaria</option>
                  <option value="Billetera virtual">Billetera virtual</option>
                </select>
              </div>
            )}

            {/* Lista de ítems en carrito */}
            {carrito.length === 0 ? (
              <p className="rounded-md border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Tocá los artículos del catálogo para armar el consumo.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {carrito.map((item) => {
                  const prod = mapaProductos.get(item.productoId);
                  if (!prod) return null;
                  return (
                    <div
                      key={item.productoId}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {prod.nombre}
                        </p>
                        <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          {formatearMoneda(prod.precioVenta)} c/u
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => cambiarCantidadCarrito(item.productoId, -1)}
                          aria-label="Restar unidad"
                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono-tabular font-semibold">
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => cambiarCantidadCarrito(item.productoId, 1)}
                          aria-label="Sumar unidad"
                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => cambiarCantidadCarrito(item.productoId, -item.cantidad)}
                          aria-label="Quitar artículo"
                          className="ml-1 flex h-7 w-7 items-center justify-center rounded text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Responsable / mozo
                </label>
                <input
                  type="text"
                  value={operador}
                  onChange={(e) => setOperador(e.target.value)}
                  className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nota opcional
                </label>
                <input
                  type="text"
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder="Ej.: Mesa 4 / sin hielo"
                  className="h-9 sm:h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Costo estimado de insumos</span>
                <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                  {formatearMoneda(totalCarritoCosto)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Margen bruto del pedido</span>
                <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatearMoneda(margenCarrito)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-slate-900 dark:border-slate-700 dark:text-slate-50">
                <span>Total a cobrar</span>
                <span className="font-mono-tabular">{formatearMoneda(totalCarritoVenta)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={carrito.length === 0 || (destino === 'Cargo a habitación' && !reservaSelId)}
              onClick={confirmarPedido}
              className="flex min-h-[42px] sm:min-h-[38px] w-full items-center justify-center rounded-md bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {destino === 'Cargo a habitación'
                ? 'Confirmar y cargar a cuenta de la habitación'
                : 'Confirmar venta directa'}
            </button>
          </div>
        </div>
      )}

      {/* SUB-VISTA 2: COSTOS E INSUMOS */}
      {subVista === 'costos' && (
        <div className="space-y-3">
          <form
            onSubmit={manejarCrearProducto}
            className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#111827]"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <PackagePlus className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <span>Agregar artículo al catálogo y control de costos</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nombre del artículo *
                </label>
                <input
                  type="text"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  placeholder="Ej.: Licuado frutal"
                  required
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Área
                </label>
                <select
                  value={nuevaArea}
                  onChange={(e) => setNuevaArea(e.target.value as AreaPuntoVenta)}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {AREAS_PUNTO_VENTA.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Precio venta (ARS)
                </label>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={nuevoPrecio}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setNuevoPrecio(Number.isFinite(v) ? Math.max(0, v) : 0);
                  }}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2 font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Costo insumo (ARS)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={nuevoCosto}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setNuevoCosto(Number.isFinite(v) ? Math.max(0, v) : 0);
                  }}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2 font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Existencia inicial
                </label>
                <input
                  type="number"
                  min={0}
                  value={nuevaExistencia}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setNuevaExistencia(Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : 0);
                  }}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2 font-mono-tabular dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Insumo principal asociado
                </label>
                <input
                  type="text"
                  value={nuevoInsumo}
                  onChange={(e) => setNuevoInsumo(e.target.value)}
                  placeholder="Ej.: Fruta fresca de estación + leche"
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Unidad
                </label>
                <input
                  type="text"
                  value={nuevaUnidad}
                  onChange={(e) => setNuevaUnidad(e.target.value)}
                  placeholder="porción / botella"
                  className="h-9 w-full rounded border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="h-9 w-full rounded-md bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  Agregar al catálogo
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#111827]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <tr>
                  <th className="px-3.5 py-2.5">Artículo e insumo</th>
                  <th className="px-3.5 py-2.5">Área</th>
                  <th className="px-3.5 py-2.5 text-right">Precio venta</th>
                  <th className="px-3.5 py-2.5 text-right">Costo unit.</th>
                  <th className="px-3.5 py-2.5 text-right">Margen</th>
                  <th className="px-3.5 py-2.5 text-right">Existencia</th>
                  <th className="px-3.5 py-2.5 text-right">Reposición</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {estado.productosPuntoVenta.map((p) => {
                  const margenU = p.precioVenta - p.costoUnitario;
                  const margenPorc =
                    p.precioVenta > 0 ? Math.round((margenU / p.precioVenta) * 100) : 0;
                  const bajo = p.existenciaActual <= 10;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-3.5 py-2.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{p.nombre}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.insumoPrincipal}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300">{p.area}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold">
                        {formatearMoneda(p.precioVenta)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-600 dark:text-slate-400">
                        {formatearMoneda(p.costoUnitario)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-tabular text-emerald-700 dark:text-emerald-400">
                        {formatearMoneda(margenU)} ({margenPorc}%)
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-tabular">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            bajo
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {bajo && <AlertTriangle className="h-3 w-3" />}
                          {p.existenciaActual} {p.unidad}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => reponerInsumoPuntoVenta(p.id, 10)}
                          className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          +10 {p.unidad}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-VISTA 3: HISTORIAL */}
      {subVista === 'historial' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#111827]">
          {estado.ventasPuntoVenta.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Todavía no se registraron ventas en Punto de venta para esta propiedad.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                <tr>
                  <th className="px-3.5 py-2.5">Comanda / Fecha</th>
                  <th className="px-3.5 py-2.5">Destino</th>
                  <th className="px-3.5 py-2.5">Detalle de consumos</th>
                  <th className="px-3.5 py-2.5 text-right">Venta</th>
                  <th className="px-3.5 py-2.5 text-right">Costo</th>
                  <th className="px-3.5 py-2.5 text-right">Margen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {estado.ventasPuntoVenta.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-3.5 py-2.5">
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                        {v.codigo}
                      </span>
                      <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                        {v.fechaHora}
                      </p>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {v.destino === 'Cargo a habitación'
                          ? `Hab. ${v.habitacionNumero || '-'}`
                          : 'Venta directa'}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {v.medioPago || 'A cuenta corriente'} · {v.operador}
                      </p>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300">
                      {v.items.map((it) => `${it.cantidad}x ${it.nombre}`).join(' · ')}
                      {v.observacion && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Nota: {v.observacion}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold">
                      {formatearMoneda(v.totalVenta)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono-tabular text-slate-600 dark:text-slate-400">
                      {formatearMoneda(v.costoTotal)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatearMoneda(v.margenBruto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
