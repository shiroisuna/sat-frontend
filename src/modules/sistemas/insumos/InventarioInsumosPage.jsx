import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Boxes, PackagePlus, PackageX } from 'lucide-react';
import { PageHeader, Skeleton } from '../../../components/ui';
import { SearchInput } from '../../../components/ui/ListParts';
import { fmtFecha, fmtFechaHora } from '../../../lib/format';
import { useEntradasInsumos, useInventarioInsumos } from './api';
import EntradaInsumosDrawer from './EntradaInsumosDrawer';

/** Nivel de alerta según los días que alcanza el stock con el consumo de los últimos 90 días */
function nivel(t) {
  if (t.stock === 0) return 'agotado';
  if (t.diasCobertura !== null && t.diasCobertura < 15) return 'critico';
  if (t.diasCobertura !== null && t.diasCobertura < 30) return 'bajo';
  return 'ok';
}
const NIVEL = {
  agotado: { label: 'Agotado', cls: 'bg-red-50 text-red-700 ring-red-200' },
  critico: { label: 'Crítico', cls: 'bg-red-50 text-red-700 ring-red-200' },
  bajo: { label: 'Bajo', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  ok: { label: 'Suficiente', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
};

/** Inventario de consumibles (insumos_sist) con cobertura estimada por tipo. */
export default function InventarioInsumosPage() {
  const { data, isLoading, isError, error } = useInventarioInsumos();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');
  const [entrada, setEntrada] = useState(false);
  const { data: historial } = useEntradasInsumos();

  const productos = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.productos || []).filter(
      (p) => (!tipo || p.tipo === tipo) && (!t || [p.tipo, p.modelo, p.equipo].some((v) => v?.toLowerCase().includes(t)))
    );
  }, [data, q, tipo]);

  const alertas = (data?.tipos || []).filter((t) => nivel(t) !== 'ok');

  return (
    <>
      <PageHeader
        title="Insumos / consumibles"
        subtitle="Stock disponible y cuánto alcanza según el consumo de los últimos 90 días"
        actions={
          <button onClick={() => setEntrada(true)} className="btn-primary">
            <PackagePlus className="size-4" /> Registrar entrada
          </button>
        }
      />

      {isError && <div className="card mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error.message}</div>}

      {alertas.length > 0 && (
        <div className="card mb-6 flex items-start gap-3 border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold text-amber-900">Reponer pronto</p>
            <p className="text-amber-800">
              {alertas.map((t) => `${t.tipo} (${t.stock === 0 ? 'agotado' : `${t.diasCobertura} días`})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Resumen por tipo */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
          : data?.tipos.map((t) => {
              const n = nivel(t);
              return (
                <button
                  key={t.tipo}
                  onClick={() => setTipo(tipo === t.tipo ? '' : t.tipo)}
                  className={clsx('card p-4 text-left transition hover:border-brand-300', tipo === t.tipo && 'border-brand-500 ring-4 ring-brand-100')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{t.tipo}</p>
                    <span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', NIVEL[n].cls)}>{NIVEL[n].label}</span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums">{t.stock}</p>
                  <p className="text-xs text-muted">
                    {t.consumo90} usados en 90 días
                    {t.diasCobertura !== null && t.stock > 0 && ` · alcanza ~${t.diasCobertura} días`}
                  </p>
                </button>
              );
            })}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput className="min-w-60 flex-1" value={q} onChange={setQ} placeholder="Buscar por tipo, modelo o equipo compatible…" />
          {tipo && (
            <button onClick={() => setTipo('')} className="btn-ghost px-3 py-1.5 text-xs">
              Quitar filtro: {tipo}
            </button>
          )}
        </div>
        {isLoading ? (
          <div className="p-4"><Skeleton className="h-40" /></div>
        ) : productos.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <Boxes className="size-10 text-brand-300" />
            <p className="mt-3 font-semibold">Sin productos</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Modelo</th>
                <th className="hidden px-4 py-3 sm:table-cell">Equipo compatible</th>
                <th className="px-4 py-3 text-right">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {productos.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-muted">{p.tipo}</td>
                  <td className="px-4 py-3 font-medium">{p.modelo}</td>
                  <td className="hidden px-4 py-3 text-muted sm:table-cell">{p.equipo || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={clsx(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums',
                        p.stock === 0 ? 'bg-red-50 text-red-700' : p.stock <= 2 ? 'bg-amber-50 text-amber-700' : 'bg-brand-50 text-brand-800'
                      )}
                    >
                      {p.stock === 0 && <PackageX className="size-3.5" />}
                      {p.stock}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {historial?.length > 0 && (
        <section className="card mt-6 overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Últimas entradas</h2>
          <ul className="divide-y divide-line">
            {historial.slice(0, 10).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{e.tipo} · {e.modelo}</span>
                  {e.nuevo && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Nuevo</span>}
                  <span className="block text-xs text-muted">
                    {[fmtFechaHora(e.fecha), e.usuario, e.proveedor, e.pedido && `Pedido ${e.pedido}`, e.fechaFactura && `Factura ${fmtFecha(e.fechaFactura)}`].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="font-semibold tabular-nums text-brand-800">+{e.cantidad}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <EntradaInsumosDrawer open={entrada} productos={data?.productos || []} onClose={() => setEntrada(false)} />
    </>
  );
}
