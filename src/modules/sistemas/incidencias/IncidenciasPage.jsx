import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, Clock, FilterX, Pencil, Plus } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, RangoFechas, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { fmtFecha } from '../../../lib/format';
import { useIncidencias } from './api';
import IncidenciaDrawer from './IncidenciaDrawer';

const DEFAULTS = { estado: 'pendiente', desde: '', hasta: '', q: '', page: '1', pageSize: '20', sort: 'fecha', dir: 'desc' };
const NUMERICOS = ['page', 'pageSize'];
// "todas" evita que la pestaña vuelva sola a la de por defecto cuando la URL no lleva el parámetro
const TABS = [
  { key: 'pendiente', label: 'Pendientes', conteo: 'pendiente' },
  { key: 'concluido', label: 'Concluidas', conteo: 'concluido' },
  { key: 'todas', label: 'Todas', conteo: 'todas' },
];

function Estado({ i }) {
  const ok = i.estadoKey === 'concluido';
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', ok ? 'bg-brand-100 text-brand-800' : 'bg-amber-50 text-amber-700')}>
      {ok ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />} {ok ? 'Concluida' : 'Pendiente'}
    </span>
  );
}

const Equipo = ({ i }) => (
  <div className="min-w-0">
    <p className="truncate font-medium">{i.equipoNombre || '—'}</p>
    {i.equipoSerial && <p className="font-mono text-xs text-muted">{i.equipoSerial}</p>}
  </div>
);

/** Incidencias de Sistemas: registro, seguimiento y cierre con el tiempo de solución. */
export default function IncidenciasPage() {
  const { filtros, update, busqueda, setBusqueda, ordenar, limpiar, params } = useUrlFilters(DEFAULTS, { numericos: NUMERICOS });
  const consulta = useMemo(
    () => ({ estado: filtros.estado === 'todas' ? '' : filtros.estado, desde: filtros.desde, hasta: filtros.hasta, q: filtros.q, page: filtros.page, pageSize: filtros.pageSize, sort: filtros.sort, dir: filtros.dir }),
    [filtros.estado, filtros.desde, filtros.hasta, filtros.q, filtros.page, filtros.pageSize, filtros.sort, filtros.dir]
  );
  const { data, isLoading, isFetching, isError, error } = useIncidencias(consulta);
  const [drawer, setDrawer] = useState({ open: false, inc: null });
  const abrir = (inc = null) => setDrawer({ open: true, inc });
  const hayFiltros = ['desde', 'hasta', 'q'].some((k) => params.get(k));

  return (
    <>
      <PageHeader
        title="Incidencias"
        subtitle="Registro y seguimiento de incidencias de equipos e infraestructura"
        actions={<button onClick={() => abrir()} className="btn-primary"><Plus className="size-4" /> Registrar incidencia</button>}
      />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.estado} conteos={data?.conteos} onChange={(estado) => update({ estado })} alerta="pendiente" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <SearchInput className="sm:col-span-2 lg:col-span-7" value={busqueda} onChange={setBusqueda} placeholder="Buscar por equipo, descripción, observaciones o responsable…" />
          <RangoFechas className="sm:col-span-2 lg:col-span-5" desde={filtros.desde} hasta={filtros.hasta} onChange={update} />
          {hayFiltros && (
            <div className="flex justify-end sm:col-span-2 lg:col-span-12">
              <button onClick={() => limpiar(['desde', 'hasta', 'q'])} className="btn-ghost px-3 py-1.5 text-xs"><FilterX className="size-3.5" /> Limpiar filtros</button>
            </div>
          )}
        </div>

        <BarraCarga activa={isFetching && !isLoading} />
        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading || !data ? (
          <ListaCargando />
        ) : data.items.length === 0 ? (
          <ListaVacia titulo="Sin incidencias" texto={filtros.estado === 'pendiente' && !hayFiltros ? 'No hay incidencias pendientes.' : 'No hay incidencias con estos filtros.'} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <SortTh col="fecha" filtros={filtros} onSort={ordenar}>Fecha</SortTh>
                    <SortTh col="equipo" filtros={filtros} onSort={ordenar}>Equipo</SortTh>
                    <th className="px-4 py-3">Descripción</th>
                    <SortTh col="realizado" filtros={filtros} onSort={ordenar}>Realizado por</SortTh>
                    <SortTh col="estado" filtros={filtros} onSort={ordenar}>Estado</SortTh>
                    <th className="px-4 py-3">Tiempo</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((i, n) => (
                    <tr key={`${i.fechaDia}|${i.equipo}|${i.descripcion}|${i.realizado}|${n}`} onClick={() => abrir(i)} className="cursor-pointer border-t border-line transition hover:bg-brand-50/60">
                      <td className="whitespace-nowrap px-4 py-3">{fmtFecha(i.fecha)}</td>
                      <td className="px-4 py-3"><Equipo i={i} /></td>
                      <td className="max-w-sm px-4 py-3">
                        <p className="line-clamp-2" title={i.descripcion}>{i.descripcion}</p>
                        {i.aviso && <p className="line-clamp-1 text-xs text-muted" title={i.aviso}>{i.aviso}</p>}
                      </td>
                      <td className="px-4 py-3">{i.realizado || <span className="text-muted">—</span>}</td>
                      <td className="px-4 py-3"><Estado i={i} /></td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">{i.estadoKey === 'concluido' ? (i.tiempoHoras ? `${i.tiempoHoras} h` : i.tiempo || '—') : <span className="text-muted">—</span>}</td>
                      <td className="pr-3 text-right"><Pencil className="size-4 text-muted" aria-hidden /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {data.items.map((i, n) => (
                <li key={`${i.fechaDia}|${i.equipo}|${i.descripcion}|${i.realizado}|${n}`}>
                  <button onClick={() => abrir(i)} className="block w-full space-y-1 px-4 py-3 text-left active:bg-brand-50">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{i.equipoNombre || '—'}</span>
                      <Estado i={i} />
                    </span>
                    <span className="line-clamp-2 block text-sm">{i.descripcion}</span>
                    <span className="block truncate text-xs text-muted">{[fmtFecha(i.fecha), i.equipoSerial, i.realizado, i.tiempoHoras && `${i.tiempoHoras} h`].filter(Boolean).join(' · ')}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
          </>
        )}
      </section>

      <IncidenciaDrawer open={drawer.open} inc={drawer.inc} onClose={() => setDrawer((d) => ({ ...d, open: false }))} />
    </>
  );
}
