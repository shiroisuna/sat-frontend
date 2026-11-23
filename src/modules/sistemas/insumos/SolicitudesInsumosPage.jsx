import { useState } from 'react';
import clsx from 'clsx';
import { toast } from 'sonner';
import { Building2, CalendarDays, CheckCircle2, ChevronRight, Clock, FilterX, Loader2, Package, PackageCheck, User } from 'lucide-react';
import { PageHeader, Skeleton, StatusBadge } from '../../../components/ui';
import Drawer from '../../../components/ui/Drawer';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, RangoFechas, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar, fmtDuracion, fmtFecha, fmtFechaHora, fmtHora, fmtRelativo } from '../../../lib/format';
import { useInsumosFiltros, useProcesarSolicitud, useProductosParaSolicitud, useSolicitudInsumo, useSolicitudesInsumos } from './api';

const DEFAULTS = { estado: '', departamento: '', insumo: '', q: '', desde: '', hasta: '', page: '1', pageSize: '20', sort: 'fecha', dir: 'desc' };
const TABS = [
  { key: '', label: 'Todas', conteo: 'todas' },
  { key: 'pendiente', label: 'Pendientes', conteo: 'pendiente' },
  { key: 'procesada', label: 'Procesadas', conteo: 'procesada' },
];

const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function rangoMes(offset) {
  const h = new Date();
  return { desde: iso(new Date(h.getFullYear(), h.getMonth() + offset, 1)), hasta: iso(new Date(h.getFullYear(), h.getMonth() + offset + 1, 0)) };
}
const PRESETS = [
  { label: 'Este mes', rango: () => rangoMes(0) },
  { label: 'Mes anterior', rango: () => rangoMes(-1) },
  { label: 'Últimos 3 meses', rango: () => ({ desde: rangoMes(-2).desde, hasta: rangoMes(0).hasta }) },
];

/** Reemplaza soporte_insumos.aspx */
export default function SolicitudesInsumosPage() {
  const { filtros, update, busqueda, setBusqueda, selectedId, abrir, cerrar, ordenar, limpiar, params } = useUrlFilters(DEFAULTS);
  const { data, isLoading, isFetching, isError, error } = useSolicitudesInsumos(filtros);
  const { data: opciones } = useInsumosFiltros();

  const claves = ['departamento', 'insumo', 'q', 'desde', 'hasta'];
  const hayFiltros = claves.some((k) => params.get(k));

  return (
    <>
      <PageHeader title="Solicitudes de insumos" subtitle="Pedidos de consumibles y accesorios de los departamentos" />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.estado} conteos={data?.conteos} onChange={(estado) => update({ estado })} alerta="pendiente" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <SearchInput className="lg:col-span-4" value={busqueda} onChange={setBusqueda} placeholder="Buscar por N°, insumo, solicitante u observación…" />
          <select className="input lg:col-span-3" value={filtros.departamento} onChange={(e) => update({ departamento: e.target.value })} aria-label="Departamento">
            <option value="">Todos los departamentos</option>
            {opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre}>{capitalizar(d.nombre)} ({d.total})</option>)}
          </select>
          <select className="input lg:col-span-2" value={filtros.insumo} onChange={(e) => update({ insumo: e.target.value })} aria-label="Insumo">
            <option value="">Todos los insumos</option>
            {opciones?.insumos.map((i) => <option key={i.nombre} value={i.nombre}>{i.nombre} ({i.total})</option>)}
          </select>
          <RangoFechas className="sm:col-span-2 lg:col-span-3" desde={filtros.desde} hasta={filtros.hasta} onChange={update} />

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-12">
            {PRESETS.map((p) => {
              const r = p.rango();
              const activo = filtros.desde === r.desde && filtros.hasta === r.hasta;
              return (
                <button
                  key={p.label}
                  onClick={() => update(activo ? { desde: '', hasta: '' } : r)}
                  className={clsx('rounded-full border px-3 py-1 text-xs font-medium transition', activo ? 'border-brand-500 bg-brand-100 text-brand-800' : 'border-line text-muted hover:text-ink')}
                >
                  {p.label}
                </button>
              );
            })}
            {hayFiltros && (
              <button onClick={() => limpiar(claves)} className="btn-ghost ml-auto px-3 py-1.5 text-xs">
                <FilterX className="size-3.5" /> Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {/* Resumen de unidades del filtro actual (antes era el pie "Total Insumos") */}
        {data && (
          <div className="flex items-center gap-2 border-b border-line bg-surface/60 px-4 py-2.5 text-sm">
            <Package className="size-4 text-brand-600" />
            <span>
              <b className="tabular-nums">{data.unidades}</b> unidades en <b className="tabular-nums">{data.total}</b> solicitudes
            </span>
          </div>
        )}

        <BarraCarga activa={isFetching && !isLoading} />
        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading ? (
          <ListaCargando />
        ) : data?.items.length === 0 ? (
          <ListaVacia titulo="No hay solicitudes" />
        ) : (
          data && (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <SortTh col="id" filtros={filtros} onSort={ordenar} className="w-20">N°</SortTh>
                      <SortTh col="fecha" filtros={filtros} onSort={ordenar}>Fecha</SortTh>
                      <SortTh col="departamento" filtros={filtros} onSort={ordenar}>Solicitante</SortTh>
                      <SortTh col="insumo" filtros={filtros} onSort={ordenar}>Insumo</SortTh>
                      <SortTh col="cantidad" filtros={filtros} onSort={ordenar} className="w-24 text-right">Cant.</SortTh>
                      <th className="px-4 py-3">Estado</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((r) => (
                      <tr key={r.id} onClick={() => abrir(r.id)} className={clsx('cursor-pointer transition hover:bg-brand-50/60', selectedId === r.id && 'bg-brand-50')}>
                        <td className="px-4 py-3 font-semibold tabular-nums text-brand-700">#{r.id}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p>{fmtFecha(r.fecha)}</p>
                          <p className="text-xs text-muted">{fmtHora(r.fecha)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{r.solicitante || '—'}</p>
                          <p className="text-xs text-muted">{capitalizar(r.departamento) || 'Sin departamento'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{r.insumo || '—'}</p>
                          {r.observacion && <p className="max-w-xs truncate text-xs text-muted" title={r.observacion}>{r.observacion}</p>}
                        </td>
                        <td className="px-4 py-3 text-right text-base font-semibold tabular-nums">{r.cantidad ?? '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={r.estadoKey} />
                          <p className="mt-1 text-xs text-muted">
                            {r.fechaProcesado ? fmtFecha(r.fechaProcesado) : `Solicitada ${fmtRelativo(r.fecha)}`}
                          </p>
                        </td>
                        <td className="pr-3 text-muted"><ChevronRight className="size-4" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-line md:hidden">
                {data.items.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => abrir(r.id)} className="w-full px-4 py-3 text-left active:bg-brand-50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-brand-700">#{r.id}</span>
                        <StatusBadge status={r.estadoKey} />
                      </div>
                      <p className="mt-1 text-sm font-medium">{r.cantidad} × {r.insumo || '—'}</p>
                      <p className="mt-0.5 text-xs text-muted">{[r.solicitante, capitalizar(r.departamento), fmtRelativo(r.fecha)].filter(Boolean).join(' · ')}</p>
                    </button>
                  </li>
                ))}
              </ul>

              <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
            </>
          )
        )}
      </section>

      <SolicitudDrawer id={selectedId} onClose={cerrar} />
    </>
  );
}

function SolicitudDrawer({ id, onClose }) {
  const { data: r, isLoading } = useSolicitudInsumo(id);
  const horas = r?.fechaProcesado ? (new Date(r.fechaProcesado) - new Date(r.fecha)) / 36e5 : null;

  return (
    <Drawer open={!!id} onClose={onClose} title={id ? `Solicitud de insumo #${id}` : ''} subtitle={r && <span className="flex items-center gap-2"><StatusBadge status={r.estadoKey} /> {fmtRelativo(r.fecha)}</span>}>
      {isLoading || !r ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-100 text-2xl font-bold text-brand-800">{r.cantidad ?? '—'}</div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Insumo solicitado</p>
              <p className="mt-0.5 font-semibold">{r.insumo || '—'}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Dato icon={User} label="Solicitante" value={r.solicitante || '—'} />
            <Dato icon={Building2} label="Departamento" value={capitalizar(r.departamento) || '—'} />
            <Dato icon={CalendarDays} label="Solicitada" value={fmtFechaHora(r.fecha)} />
            <Dato icon={r.fechaProcesado ? CheckCircle2 : Clock} label="Procesada" value={r.fechaProcesado ? fmtFechaHora(r.fechaProcesado) : 'Pendiente'} />
          </dl>

          {horas !== null && (
            <div className="rounded-xl border border-brand-200 bg-brand-50 p-3">
              <p className="text-xs text-muted">Tiempo de atención</p>
              <p className="text-lg font-bold text-brand-700">{fmtDuracion(horas)}</p>
            </div>
          )}

          {r.observacion && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Observación</p>
              <p className="mt-1 text-sm">{r.observacion}</p>
            </div>
          )}

          {r.estadoKey === 'pendiente' && <FormDespacho key={r.id} solicitud={r} />}
        </div>
      )}
    </Drawer>
  );
}

/** Reemplaza insumos_detalle.aspx: elegir el producto del inventario y despachar (descuenta stock). */
function FormDespacho({ solicitud }) {
  const { data: productos, isLoading } = useProductosParaSolicitud(solicitud.id, true);
  const procesar = useProcesarSolicitud(solicitud.id);
  const [idinsumo, setIdinsumo] = useState(null);
  const [observacion, setObservacion] = useState('');
  const seleccion = idinsumo ?? productos?.find((p) => p.alcanza)?.id ?? null;

  const onSubmit = (e) => {
    e.preventDefault();
    procesar.mutate(
      { idinsumo: seleccion, observacion },
      {
        onSuccess: () => toast.success(`Solicitud #${solicitud.id} despachada`),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
      <h3 className="text-sm font-semibold">Despachar del inventario</h3>
      {isLoading ? (
        <Skeleton className="h-24" />
      ) : !productos?.length ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          No hay productos de tipo <b>{solicitud.insumo}</b> en el inventario de consumibles.
        </p>
      ) : (
        <div className="space-y-2" role="radiogroup" aria-label="Producto a despachar">
          {productos.map((p) => (
            <label
              key={p.id}
              className={clsx(
                'flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-sm transition',
                !p.alcanza ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-brand-300',
                seleccion === p.id && 'border-brand-500 ring-4 ring-brand-100'
              )}
            >
              <input type="radio" name="producto" className="accent-brand-600" disabled={!p.alcanza} checked={seleccion === p.id} onChange={() => setIdinsumo(p.id)} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{p.modelo}</span>
                {p.equipo && <span className="block truncate text-xs text-muted">{p.equipo}</span>}
              </span>
              <span className={clsx('rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums', p.alcanza ? 'bg-brand-100 text-brand-800' : 'bg-red-50 text-red-700')}>
                {p.stock} en stock
              </span>
            </label>
          ))}
        </div>
      )}
      <div>
        <label className="label">Observación (opcional)</label>
        <input className="input" value={observacion} onChange={(e) => setObservacion(e.target.value)} maxLength={200} placeholder="Ej. entregado a la usuaria en su puesto" />
        <p className="mt-1 text-xs text-muted">Si la dejas vacía se conserva la observación del solicitante.</p>
      </div>
      <button type="submit" className="btn-primary w-full" disabled={!seleccion || procesar.isPending}>
        {procesar.isPending ? <Loader2 className="size-4 animate-spin" /> : <PackageCheck className="size-4" />}
        Despachar {solicitud.cantidad} {solicitud.cantidad === 1 ? 'unidad' : 'unidades'}
      </button>
    </form>
  );
}

function Dato({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" /> {label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
