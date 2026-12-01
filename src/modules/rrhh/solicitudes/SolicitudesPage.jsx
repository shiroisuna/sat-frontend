import clsx from 'clsx';
import { ChevronRight, FilterX } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, RangoFechas, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar, fmtFecha, fmtRelativo } from '../../../lib/format';
import { useSolicitudFiltros, useSolicitudes } from './api';
import SolicitudDrawer from './SolicitudDrawer';
import { Estado } from './comunes';

const DEFAULTS = { grupo: '', tipo: '', departamento: '', q: '', desde: '', hasta: '', page: '1', pageSize: '20', sort: 'fecha', dir: 'desc' };
const TABS = [
  { key: '', label: 'Todas', conteo: 'todas' },
  { key: 'pendiente', label: 'Pendientes', conteo: 'pendiente' },
  { key: 'en_proceso', label: 'En proceso', conteo: 'en_proceso' },
  { key: 'cerrado', label: 'Cerradas', conteo: 'cerrado' },
];

/** Reemplaza trabsat_rrhh.aspx: solicitudes de los trabajadores a RRHH, con filtros combinables. */
export default function SolicitudesPage() {
  const { filtros, update, busqueda, setBusqueda, selectedId, abrir, cerrar, ordenar, limpiar, params } = useUrlFilters(DEFAULTS);
  const { data, isLoading, isFetching, isError, error } = useSolicitudes(filtros);
  const { data: opciones } = useSolicitudFiltros();

  const claves = ['tipo', 'departamento', 'q', 'desde', 'hasta'];
  const hayFiltros = claves.some((k) => params.get(k));

  return (
    <>
      <PageHeader title="Solicitudes de trabajadores" subtitle="Consultas, constancias, anticipos, vacaciones y otras solicitudes hechas a RRHH desde Intrapola" />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.grupo} conteos={data?.conteos} onChange={(grupo) => update({ grupo })} alerta="pendiente" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <SearchInput className="lg:col-span-4" value={busqueda} onChange={setBusqueda} placeholder="Buscar por N°, nombre, apellido u observación…" />
          <select className="input lg:col-span-3" value={filtros.tipo} onChange={(e) => update({ tipo: e.target.value })} aria-label="Tipo de solicitud">
            <option value="">Todos los tipos</option>
            {opciones?.tipos.map((t) => <option key={t.nombre} value={t.nombre}>{t.nombre} ({t.total})</option>)}
          </select>
          <select className="input lg:col-span-2" value={filtros.departamento} onChange={(e) => update({ departamento: e.target.value })} aria-label="Departamento">
            <option value="">Todos los deptos.</option>
            {opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre}>{capitalizar(d.nombre)} ({d.total})</option>)}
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
          <ListaVacia titulo="No hay solicitudes" />
        ) : (
          data && (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <SortTh col="numero" filtros={filtros} onSort={ordenar} className="w-20">N°</SortTh>
                      <SortTh col="fecha" filtros={filtros} onSort={ordenar}>Fecha</SortTh>
                      <SortTh col="tipo" filtros={filtros} onSort={ordenar}>Tipo</SortTh>
                      <SortTh col="solicitante" filtros={filtros} onSort={ordenar}>Trabajador</SortTh>
                      <th className="px-4 py-3">Observación</th>
                      <SortTh col="estado" filtros={filtros} onSort={ordenar}>Estado</SortTh>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((s) => (
                      <tr key={s.numero} onClick={() => abrir(s.numero)} className={clsx('cursor-pointer transition hover:bg-brand-50/60', selectedId === s.numero && 'bg-brand-50')}>
                        <td className="px-4 py-3 font-semibold tabular-nums text-brand-700">#{s.numero}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p>{fmtFecha(s.fecha)}</p>
                          <p className="text-xs text-muted">{fmtRelativo(s.fecha)}</p>
                        </td>
                        <td className="max-w-[14rem] px-4 py-3"><p className="line-clamp-2">{s.tipo || '—'}</p></td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{s.solicitante || '—'}</p>
                          <p className="text-xs text-muted">{capitalizar(s.departamento) || 'Sin departamento'}</p>
                        </td>
                        <td className="max-w-xs px-4 py-3 text-muted"><p className="line-clamp-2" title={s.observacion}>{s.observacion || '—'}</p></td>
                        <td className="px-4 py-3"><Estado s={s} /></td>
                        <td className="pr-3 text-muted"><ChevronRight className="size-4" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-line md:hidden">
                {data.items.map((s) => (
                  <li key={s.numero}>
                    <button onClick={() => abrir(s.numero)} className="w-full px-4 py-3 text-left active:bg-brand-50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-brand-700">#{s.numero}</span>
                        <Estado s={s} />
                      </div>
                      <p className="mt-1 text-sm font-medium">{s.tipo || '—'}</p>
                      <p className="mt-0.5 text-sm">{s.solicitante || '—'}</p>
                      {s.observacion && <p className="mt-1 line-clamp-2 text-xs text-muted">{s.observacion}</p>}
                      <p className="mt-1.5 text-xs text-muted">{[capitalizar(s.departamento), fmtRelativo(s.fecha)].filter(Boolean).join(' · ')}</p>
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

      <SolicitudDrawer numero={selectedId} onClose={cerrar} />
    </>
  );
}
