import clsx from 'clsx';
import { ChevronRight, FilterX } from 'lucide-react';
import { PageHeader, ProgressBar, StatusBadge } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, RangoFechas, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar, fmtFecha, fmtRelativo } from '../../../lib/format';
import { useDesarrolloFiltros, useDesarrollos } from './api';
import DesarrolloDrawer from './DesarrolloDrawer';

const DEFAULTS = { grupo: '', fase: '', departamento: '', q: '', desde: '', hasta: '', page: '1', pageSize: '20', sort: 'fecha', dir: 'desc' };
const TABS = [
  { key: '', label: 'Todos', conteo: 'todas' },
  { key: 'por_iniciar', label: 'Por iniciar', conteo: 'por_iniciar' },
  { key: 'en_curso', label: 'En curso', conteo: 'en_curso' },
  { key: 'produccion', label: 'En productivo', conteo: 'produccion' },
];

/** Reemplaza soporte_desarollos.aspx: listado con filtros combinables y avance visual. */
export default function DesarrollosPage() {
  const { filtros, update, busqueda, setBusqueda, selectedId, abrir, cerrar, ordenar, limpiar, params } = useUrlFilters(DEFAULTS);
  const { data, isLoading, isFetching, isError, error } = useDesarrollos(filtros);
  const { data: opciones } = useDesarrolloFiltros();

  const claves = ['fase', 'departamento', 'q', 'desde', 'hasta'];
  const hayFiltros = claves.some((k) => params.get(k));

  return (
    <>
      <PageHeader title="Desarrollo de aplicaciones" subtitle="Solicitudes de desarrollo de software y su avance por fases" />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.grupo} conteos={data?.conteos} onChange={(grupo) => update({ grupo })} alerta="por_iniciar" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <SearchInput className="lg:col-span-4" value={busqueda} onChange={setBusqueda} placeholder="Buscar por N°, desarrollo o solicitante…" />
          <select className="input lg:col-span-3" value={filtros.departamento} onChange={(e) => update({ departamento: e.target.value })} aria-label="Departamento">
            <option value="">Todos los departamentos</option>
            {opciones?.departamentos.map((d) => (
              <option key={d.nombre} value={d.nombre}>{capitalizar(d.nombre)} ({d.total})</option>
            ))}
          </select>
          <select className="input lg:col-span-2" value={filtros.fase} onChange={(e) => update({ fase: e.target.value })} aria-label="Fase">
            <option value="">Todas las fases</option>
            {opciones?.fases.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
          <RangoFechas className="sm:col-span-2 lg:col-span-3" desde={filtros.desde} hasta={filtros.hasta} onChange={update} />
          {hayFiltros && (
            <div className="flex justify-end sm:col-span-2 lg:col-span-12">
              <button onClick={() => limpiar(claves)} className="btn-ghost px-3 py-1.5 text-xs">
                <FilterX className="size-3.5" /> Limpiar filtros
              </button>
            </div>
          )}
        </div>

        <BarraCarga activa={isFetching && !isLoading} />
        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading ? (
          <ListaCargando />
        ) : data?.items.length === 0 ? (
          <ListaVacia titulo="No hay desarrollos" />
        ) : (
          data && (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <SortTh col="id" filtros={filtros} onSort={ordenar} className="w-20">N°</SortTh>
                      <SortTh col="fecha" filtros={filtros} onSort={ordenar}>Solicitud</SortTh>
                      <SortTh col="departamento" filtros={filtros} onSort={ordenar}>Solicitante</SortTh>
                      <th className="px-4 py-3">Desarrollo</th>
                      <SortTh col="avance" filtros={filtros} onSort={ordenar} className="w-56">Avance</SortTh>
                      <th className="px-4 py-3">Hitos</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((d) => (
                      <tr key={d.id} onClick={() => abrir(d.id)} className={clsx('cursor-pointer transition hover:bg-brand-50/60', selectedId === d.id && 'bg-brand-50')}>
                        <td className="px-4 py-3 font-semibold tabular-nums text-brand-700">#{d.id}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p>{fmtFecha(d.fechaSolicitud)}</p>
                          <p className="text-xs text-muted">{fmtRelativo(d.fechaSolicitud)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{d.solicitante || '—'}</p>
                          <p className="text-xs text-muted">{capitalizar(d.departamento) || 'Sin departamento'}</p>
                        </td>
                        <td className="max-w-xs px-4 py-3">
                          <p className="line-clamp-2" title={d.descripcion || ''}>{d.descripcion || '(sin descripción)'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">{d.faseLabel}</span>
                            <span className="font-semibold tabular-nums text-brand-700">{d.avance}%</span>
                          </div>
                          <ProgressBar value={d.avance} className="mt-1.5" />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                          {d.fechaProduccion ? (
                            <span className="font-medium text-brand-700">En prod. {fmtFecha(d.fechaProduccion)}</span>
                          ) : d.fechaAprobado ? (
                            <span>Aprobado {fmtFecha(d.fechaAprobado)}</span>
                          ) : (
                            <StatusBadge status={d.grupo} />
                          )}
                        </td>
                        <td className="pr-3 text-muted"><ChevronRight className="size-4" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-line md:hidden">
                {data.items.map((d) => (
                  <li key={d.id}>
                    <button onClick={() => abrir(d.id)} className="w-full px-4 py-3 text-left active:bg-brand-50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-brand-700">#{d.id}</span>
                        <span className="text-xs font-semibold text-brand-700">{d.avance}% · {d.faseLabel}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium">{d.descripcion || '(sin descripción)'}</p>
                      <ProgressBar value={d.avance} className="mt-2" />
                      <p className="mt-1.5 text-xs text-muted">
                        {[d.solicitante, capitalizar(d.departamento), fmtRelativo(d.fechaSolicitud)].filter(Boolean).join(' · ')}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>

              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                pageSize={data.pageSize}
                onPage={(page) => update({ page }, false)}
                onPageSize={(pageSize) => update({ pageSize })}
              />
            </>
          )
        )}
      </section>

      <DesarrolloDrawer id={selectedId} onClose={cerrar} fases={opciones?.fases} />
    </>
  );
}
