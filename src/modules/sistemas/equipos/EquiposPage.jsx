import { Fragment, useCallback } from 'react';
import clsx from 'clsx';
import { Building2, ChevronRight, FilterX, Plus, User } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar } from '../../../lib/format';
import { useEquipos, useEquiposFiltros } from './api';
import { CATEGORIAS, EstadoEquipo, IconoTipo, nombreEquipo, serialVisible } from './comunes';
import EquipoDrawer from './EquipoDrawer';
import NuevoEquipoDrawer from './NuevoEquipoDrawer';

const DEFAULTS = { grupo: '', categoria: '', departamento: '', tipo: '', q: '', page: '1', pageSize: '20', sort: 'departamento', dir: 'asc' };
const TABS = [
  { key: '', label: 'Todos', conteo: 'todos' },
  { key: 'activo', label: 'Activos', conteo: 'activo' },
  { key: 'inactivo', label: 'Disponibles', conteo: 'inactivo' },
  { key: 'reparacion', label: 'Reparación / averiados', conteo: 'reparacion' },
  { key: 'baja', label: 'De baja', conteo: 'baja' },
];

/**
 * Reemplaza busq_equipos.aspx (y reúne Crear / Modificar / Asignar / Cambiar estado).
 * Al ordenar por departamento o usuario, la tabla se agrupa con encabezados.
 */
export default function EquiposPage() {
  const { filtros, update, busqueda, setBusqueda, ordenar, limpiar, params } = useUrlFilters(DEFAULTS);
  const { data, isLoading, isFetching, isError, error } = useEquipos(filtros);
  const { data: opciones } = useEquiposFiltros();

  const serial = params.get('serial');
  const nuevo = params.get('nuevo') === '1';
  const abrir = useCallback((s) => update({ serial: s, nuevo: '' }, false), [update]);
  const cerrar = useCallback(() => update({ serial: '', nuevo: '' }, false), [update]);

  const claves = ['categoria', 'departamento', 'tipo', 'q'];
  const hayFiltros = claves.some((k) => params.get(k));
  const agrupar = filtros.sort === 'departamento' ? 'departamento' : filtros.sort === 'usuario' ? 'usuario' : null;
  const etiquetaGrupo = (e) => (agrupar === 'departamento' ? capitalizar(e.departamento) || 'Sin departamento' : e.usuario || 'Sin usuario');

  return (
    <>
      <PageHeader
        title="Equipos"
        subtitle="Inventario de equipos, componentes y periféricos por departamento y usuario"
        actions={
          <button onClick={() => update({ nuevo: '1', serial: '' }, false)} className="btn-primary">
            <Plus className="size-4" /> Registrar equipo / componente
          </button>
        }
      />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.grupo} conteos={data?.conteos} onChange={(grupo) => update({ grupo })} alerta="reparacion" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="flex w-fit flex-wrap rounded-xl border border-line p-1 sm:col-span-2 lg:col-span-12" role="group" aria-label="Categoría">
            {CATEGORIAS.map((c) => (
              <button
                key={c.key}
                onClick={() => update({ categoria: c.key })}
                className={clsx('rounded-lg px-3 py-1.5 text-xs font-semibold transition', filtros.categoria === c.key ? 'bg-brand-100 text-brand-800' : 'text-muted hover:text-ink')}
              >
                {c.label}
              </button>
            ))}
          </div>
          <SearchInput className="sm:col-span-2 lg:col-span-5" value={busqueda} onChange={setBusqueda} placeholder="Buscar por serial, marca, modelo, usuario, nombre de equipo o IP…" />
          <select className="input lg:col-span-3" value={filtros.departamento} onChange={(e) => update({ departamento: e.target.value })} aria-label="Departamento">
            <option value="">Todos los departamentos</option>
            {opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre}>{capitalizar(d.nombre)} ({d.total})</option>)}
          </select>
          <select className="input lg:col-span-2" value={filtros.tipo} onChange={(e) => update({ tipo: e.target.value })} aria-label="Tipo">
            <option value="">Todos los tipos</option>
            {opciones?.tipos.map((t) => <option key={t.nombre} value={t.nombre}>{t.nombre} ({t.total})</option>)}
          </select>
          <div className="flex rounded-xl border border-line p-1 lg:col-span-2" role="group" aria-label="Agrupar por">
            {[
              ['departamento', Building2, 'Depto.'],
              ['usuario', User, 'Usuario'],
            ].map(([k, Icon, l]) => (
              <button
                key={k}
                onClick={() => update({ sort: k, dir: 'asc' }, false)}
                className={clsx('flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition', filtros.sort === k ? 'bg-brand-100 text-brand-800' : 'text-muted hover:text-ink')}
                title={`Agrupar por ${k}`}
              >
                <Icon className="size-3.5" /> {l}
              </button>
            ))}
          </div>
          {hayFiltros && (
            <div className="flex justify-end sm:col-span-2 lg:col-span-12">
              <button onClick={() => limpiar(claves)} className="btn-ghost px-3 py-1.5 text-xs"><FilterX className="size-3.5" /> Limpiar filtros</button>
            </div>
          )}
        </div>

        <BarraCarga activa={isFetching && !isLoading} />
        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading ? (
          <ListaCargando />
        ) : data?.items.length === 0 ? (
          <ListaVacia titulo="No hay equipos ni componentes" />
        ) : (
          data && (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <SortTh col="tipo" filtros={filtros} onSort={ordenar}>Equipo</SortTh>
                      <SortTh col="serial" filtros={filtros} onSort={ordenar}>Serial</SortTh>
                      <SortTh col="departamento" filtros={filtros} onSort={ordenar}>Departamento</SortTh>
                      <SortTh col="usuario" filtros={filtros} onSort={ordenar}>Usuario</SortTh>
                      <th className="px-4 py-3">Equipo en red</th>
                      <SortTh col="estado" filtros={filtros} onSort={ordenar}>Estado</SortTh>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((e, i) => {
                      const grupo = agrupar && etiquetaGrupo(e);
                      const nuevoGrupo = agrupar && (i === 0 || etiquetaGrupo(data.items[i - 1]) !== grupo);
                      const enGrupo = agrupar ? data.items.filter((x) => etiquetaGrupo(x) === grupo).length : 0;
                      return (
                        <Fragment key={e.serial}>
                          {nuevoGrupo && (
                            <tr className="bg-brand-50/70">
                              <td colSpan={7} className="px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-800">
                                {grupo} <span className="ml-1 font-semibold text-brand-600">· {enGrupo}</span>
                              </td>
                            </tr>
                          )}
                          <tr onClick={() => abrir(e.serial)} className={clsx('cursor-pointer border-t border-line transition hover:bg-brand-50/60', serial === e.serial && 'bg-brand-50')}>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><IconoTipo tipo={e.tipo} /></span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium">{nombreEquipo(e) || '—'}</p>
                                  <p className="text-xs text-muted">{e.tipo}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs" title={e.sinSerial ? `Código interno ${e.serial}` : undefined}>
                              {e.sinSerial ? <span className="font-sans text-muted">Sin serial</span> : e.serial}
                            </td>
                            <td className="px-4 py-3">{capitalizar(e.departamento) || <span className="text-muted">—</span>}</td>
                            <td className="px-4 py-3">{e.usuario || <span className="text-muted">—</span>}</td>
                            <td className="px-4 py-3 font-mono text-xs">{e.ip || <span className="text-muted">—</span>}</td>
                            <td className="px-4 py-3"><EstadoEquipo estado={e.estado} /></td>
                            <td className="pr-3 text-muted"><ChevronRight className="size-4" /></td>
                          </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-line md:hidden">
                {data.items.map((e) => (
                  <li key={e.serial}>
                    <button onClick={() => abrir(e.serial)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-brand-50">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><IconoTipo tipo={e.tipo} className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">{nombreEquipo(e)}</span>
                          <EstadoEquipo estado={e.estado} />
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {[serialVisible(e), capitalizar(e.departamento), e.usuario].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
            </>
          )
        )}
      </section>

      <EquipoDrawer serial={nuevo ? null : serial} onClose={cerrar} />
      <NuevoEquipoDrawer open={nuevo} onClose={cerrar} onCreado={abrir} />
    </>
  );
}
