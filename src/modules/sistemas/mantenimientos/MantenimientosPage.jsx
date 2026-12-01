import { useCallback, useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, CalendarClock, FilterX, Pencil, Plus, ShieldCheck, Wrench } from 'lucide-react';
import { PageHeader, ProgressBar, Skeleton } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, RangoFechas, SearchInput, SortTh, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar, fmtFecha } from '../../../lib/format';
import { useEquiposFiltros } from '../equipos/api';
import { IconoTipo, nombreEquipo, serialVisible } from '../equipos/comunes';
import EquipoDrawer from '../equipos/EquipoDrawer';
import { useHistorial, usePendientes, useResumenMant } from './api';
import EditarMantenimientoDrawer from './EditarMantenimientoDrawer';
import RegistrarMantenimientoDrawer from './RegistrarMantenimientoDrawer';

const DEFAULTS = {
  vista: 'historial', tipo: '', tequipo: '', departamento: '', desde: '', hasta: '', q: '',
  dias: '180', page: '1', pageSize: '20', sort: 'fecha', dir: 'desc',
};
const NUMERICOS = ['page', 'pageSize', 'dias'];
const VISTAS = [
  { key: 'historial', label: 'Historial', conteo: 'historial' },
  { key: 'pendientes', label: 'Pendientes', conteo: 'pendientes' },
];
const TIPOS_MANT = [
  { key: '', label: 'Todos', conteo: 'todos' },
  { key: 'PREVENTIVO', label: 'Preventivos', conteo: 'preventivo' },
  { key: 'CORRECTIVO', label: 'Correctivos', conteo: 'correctivo' },
];
const PERIODOS = [90, 180, 365];

const BADGE_TIPO = {
  PREVENTIVO: 'bg-brand-100 text-brand-800',
  CORRECTIVO: 'bg-amber-50 text-amber-700',
  OTRO: 'bg-surface text-muted',
};
const etiquetaTipo = (t) => (t === 'PREVENTIVO' ? 'Preventivo' : t === 'CORRECTIVO' ? 'Correctivo' : 'Otro');

function TipoBadge({ tipo }) {
  return <span className={clsx('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', BADGE_TIPO[tipo] || BADGE_TIPO.OTRO)}>{etiquetaTipo(tipo)}</span>;
}

function Kpi({ icon: Icon, titulo, valor, texto, tono = 'brand', onClick, children }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={clsx('card p-5 text-left', onClick && 'transition hover:border-brand-300 hover:shadow-md')}>
      <div className={clsx('grid size-10 place-items-center rounded-xl', tono === 'amber' ? 'bg-amber-50 text-amber-700' : 'bg-brand-100 text-brand-700')}>
        <Icon className="size-5" />
      </div>
      <p className="mt-4 text-sm text-muted">{titulo}</p>
      <p className={clsx('mt-1 text-3xl font-bold tabular-nums', tono === 'amber' && 'text-amber-700')}>{valor}</p>
      {children}
      <p className="mt-2 text-xs text-muted">{texto}</p>
    </Tag>
  );
}

function Equipo({ e, grande }) {
  return (
    <div className="flex items-center gap-3">
      <span className={clsx('grid shrink-0 place-items-center rounded-lg bg-surface text-brand-700', grande ? 'size-10' : 'size-9')}><IconoTipo tipo={e.tipoEquipo || e.tipo} className={grande ? 'size-5' : 'size-4'} /></span>
      <div className="min-w-0">
        <p className="truncate font-medium">{nombreEquipo(e) || '—'}</p>
        <p className="text-xs text-muted">{e.tipoEquipo || e.tipo}</p>
      </div>
    </div>
  );
}

/**
 * Mantenimientos de equipos: historial, equipos pendientes y carga (uno o varios equipos a la vez).
 * Cada mantenimiento queda en la bitácora del equipo y actualiza su fecha de último mantenimiento.
 */
export default function MantenimientosPage() {
  const { filtros, update, busqueda, setBusqueda, ordenar, limpiar, params } = useUrlFilters(DEFAULTS, { numericos: NUMERICOS });
  const { data: opciones } = useEquiposFiltros();
  const { data: resumen, isLoading: cargandoResumen } = useResumenMant(filtros.dias);

  const enHistorial = filtros.vista !== 'pendientes';
  const histFiltros = useMemo(
    () => ({ tipo: filtros.tipo, departamento: filtros.departamento, desde: filtros.desde, hasta: filtros.hasta, q: filtros.q, page: filtros.page, pageSize: filtros.pageSize, sort: filtros.sort, dir: filtros.dir }),
    [filtros.tipo, filtros.departamento, filtros.desde, filtros.hasta, filtros.q, filtros.page, filtros.pageSize, filtros.sort, filtros.dir]
  );
  const pendFiltros = useMemo(
    () => ({ dias: filtros.dias, departamento: filtros.departamento, tipo: filtros.tequipo, q: filtros.q, page: filtros.page, pageSize: filtros.pageSize }),
    [filtros.dias, filtros.departamento, filtros.tequipo, filtros.q, filtros.page, filtros.pageSize]
  );
  const hist = useHistorial(histFiltros, { enabled: enHistorial });
  const pend = usePendientes(pendFiltros, { enabled: !enHistorial });
  const activa = enHistorial ? hist : pend;
  const data = activa.data;

  // Selección de equipos pendientes (se conserva al cambiar de página)
  const [sel, setSel] = useState(() => new Map());
  const [editando, setEditando] = useState(null); // fila del historial en edición
  const [carga, setCarga] = useState(null); // null = cerrado; lista = equipos con que se abre el formulario
  const toggle = (e) =>
    setSel((m) => {
      const n = new Map(m);
      n.has(e.serial) ? n.delete(e.serial) : n.set(e.serial, e);
      return n;
    });
  const todosEnPagina = !!pend.data?.items.length && pend.data.items.every((e) => sel.has(e.serial));
  const togglePagina = () =>
    setSel((m) => {
      const n = new Map(m);
      pend.data.items.forEach((e) => (todosEnPagina ? n.delete(e.serial) : n.set(e.serial, e)));
      return n;
    });

  const serial = params.get('serial');
  const abrirFicha = useCallback((s) => update({ serial: s }, false), [update]);
  const cerrarFicha = useCallback(() => update({ serial: '' }, false), [update]);

  const claves = enHistorial ? ['tipo', 'departamento', 'desde', 'hasta', 'q'] : ['tequipo', 'departamento', 'q'];
  const hayFiltros = claves.some((k) => params.get(k));
  const conteosVista = { historial: hist.data?.conteos.todos, pendientes: resumen?.pendientes };
  const seleccionados = [...sel.values()];

  return (
    <>
      <PageHeader
        title="Mantenimientos"
        subtitle="Historial, equipos pendientes y carga de mantenimientos preventivos y correctivos"
        actions={
          <button onClick={() => setCarga([])} className="btn-primary">
            <Plus className="size-4" /> Registrar mantenimiento
          </button>
        }
      />

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cargandoResumen || !resumen ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)
        ) : (
          <>
            <Kpi icon={Wrench} titulo="Mantenimientos este mes" valor={resumen.mesActual} texto={`${resumen.mesAnterior} el mes pasado`} />
            <Kpi icon={ShieldCheck} titulo="Equipos al día" valor={resumen.cobertura === null ? '—' : `${resumen.cobertura}%`} texto={`${resumen.alDia} de ${resumen.activos} equipos activos con mantenimiento en los últimos ${resumen.dias} días`}>
              <ProgressBar value={resumen.cobertura ?? 0} className="mt-3" />
            </Kpi>
            <Kpi
              icon={CalendarClock}
              tono={resumen.pendientes ? 'amber' : 'brand'}
              titulo="Pendientes"
              valor={resumen.pendientes}
              texto={`Sin mantenimiento hace más de ${resumen.dias} días`}
              onClick={() => update({ vista: 'pendientes' })}
            />
            <Kpi
              icon={AlertTriangle}
              tono={resumen.nunca ? 'amber' : 'brand'}
              titulo="Nunca atendidos"
              valor={resumen.nunca}
              texto="Equipos activos sin ningún mantenimiento registrado"
              onClick={() => update({ vista: 'pendientes' })}
            />
          </>
        )}
      </div>

      <section className="card overflow-hidden">
        <TabsConteo tabs={VISTAS} activo={filtros.vista} conteos={conteosVista} onChange={(vista) => update({ vista })} alerta="pendientes" />

        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          {enHistorial ? (
            <div className="flex w-fit flex-wrap rounded-xl border border-line p-1 sm:col-span-2 lg:col-span-12" role="group" aria-label="Tipo de mantenimiento">
              {TIPOS_MANT.map((t) => (
                <button
                  key={t.key}
                  onClick={() => update({ tipo: t.key })}
                  className={clsx('rounded-lg px-3 py-1.5 text-xs font-semibold transition', filtros.tipo === t.key ? 'bg-brand-100 text-brand-800' : 'text-muted hover:text-ink')}
                >
                  {t.label} <span className="tabular-nums opacity-70">{hist.data?.conteos[t.conteo] ?? ''}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex w-fit flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-12">
              <span className="text-xs font-semibold text-muted">Sin mantenimiento hace más de</span>
              <div className="flex rounded-xl border border-line p-1" role="group" aria-label="Período">
                {PERIODOS.map((d) => (
                  <button
                    key={d}
                    onClick={() => update({ dias: d })}
                    className={clsx('rounded-lg px-3 py-1.5 text-xs font-semibold transition', filtros.dias === d ? 'bg-brand-100 text-brand-800' : 'text-muted hover:text-ink')}
                  >
                    {d} días
                  </button>
                ))}
              </div>
            </div>
          )}

          <SearchInput className="sm:col-span-2 lg:col-span-5" value={busqueda} onChange={setBusqueda} placeholder={enHistorial ? 'Buscar por serial, modelo, usuario, responsable o detalle…' : 'Buscar por serial, modelo, usuario o departamento…'} />
          <select className="input lg:col-span-3" value={filtros.departamento} onChange={(e) => update({ departamento: e.target.value })} aria-label="Departamento">
            <option value="">Todos los departamentos</option>
            {opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre}>{capitalizar(d.nombre)}</option>)}
          </select>
          {enHistorial ? (
            <RangoFechas className="sm:col-span-2 lg:col-span-4" desde={filtros.desde} hasta={filtros.hasta} onChange={update} />
          ) : (
            <select className="input lg:col-span-2" value={filtros.tequipo} onChange={(e) => update({ tequipo: e.target.value })} aria-label="Tipo de equipo">
              <option value="">Todos los tipos</option>
              {['CPU', 'LAPTOP', 'SERVIDORES'].map((t) => <option key={t} value={t}>{capitalizar(t)}</option>)}
            </select>
          )}
          {hayFiltros && (
            <div className="flex justify-end sm:col-span-2 lg:col-span-12">
              <button onClick={() => limpiar(claves)} className="btn-ghost px-3 py-1.5 text-xs"><FilterX className="size-3.5" /> Limpiar filtros</button>
            </div>
          )}
        </div>

        {!enHistorial && sel.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-200 bg-brand-50 px-4 py-3 text-sm">
            <span><b>{sel.size}</b> equipo{sel.size === 1 ? '' : 's'} seleccionado{sel.size === 1 ? '' : 's'}</span>
            <span className="flex items-center gap-2">
              <button onClick={() => setSel(new Map())} className="btn-ghost px-3 py-1.5 text-xs">Quitar selección</button>
              <button onClick={() => setCarga(seleccionados)} className="btn-primary px-3 py-1.5 text-xs"><Wrench className="size-3.5" /> Registrar mantenimiento</button>
            </span>
          </div>
        )}

        <BarraCarga activa={activa.isFetching && !activa.isLoading} />
        {activa.isError && <p className="p-6 text-sm text-red-600">{activa.error.message}</p>}

        {activa.isLoading || !data ? (
          <ListaCargando />
        ) : data.items.length === 0 ? (
          enHistorial ? (
            <ListaVacia titulo="Sin mantenimientos" texto="No hay mantenimientos con estos filtros." />
          ) : (
            <ListaVacia titulo="Todo al día" texto={`No hay equipos activos con más de ${filtros.dias} días sin mantenimiento.`} />
          )
        ) : enHistorial ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <SortTh col="fecha" filtros={filtros} onSort={ordenar}>Fecha</SortTh>
                    <th className="px-4 py-3">Equipo</th>
                    <SortTh col="serial" filtros={filtros} onSort={ordenar}>Serial</SortTh>
                    <SortTh col="departamento" filtros={filtros} onSort={ordenar}>Departamento / usuario</SortTh>
                    <th className="px-4 py-3">Tipo</th>
                    <SortTh col="responsable" filtros={filtros} onSort={ordenar}>Responsable</SortTh>
                    <th className="px-4 py-3">Realizado</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((m, i) => (
                    <tr key={`${m.serial}|${m.fecha}|${i}`} onClick={() => abrirFicha(m.serial)} className={clsx('cursor-pointer border-t border-line transition hover:bg-brand-50/60', serial === m.serial && 'bg-brand-50')}>
                      <td className="whitespace-nowrap px-4 py-3">{fmtFecha(m.fecha)}</td>
                      <td className="px-4 py-3"><Equipo e={m} /></td>
                      <td className="px-4 py-3 font-mono text-xs">{m.sinSerial ? <span className="font-sans text-muted">Sin serial</span> : m.serial}</td>
                      <td className="px-4 py-3">
                        <p>{capitalizar(m.departamento) || <span className="text-muted">—</span>}</p>
                        <p className="text-xs text-muted">{m.usuario || '—'}</p>
                      </td>
                      <td className="px-4 py-3"><TipoBadge tipo={m.tipo} /></td>
                      <td className="px-4 py-3">{m.responsable || <span className="text-muted">—</span>}</td>
                      <td className="max-w-xs px-4 py-3"><p className="line-clamp-2 text-xs text-muted" title={m.descripcion}>{m.descripcion || '—'}</p></td>
                      <td className="pr-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                        <button onClick={() => setEditando(m)} className="btn-ghost p-2" aria-label="Editar mantenimiento" title="Editar"><Pencil className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {data.items.map((m, i) => (
                <li key={`${m.serial}|${m.fecha}|${i}`}>
                  <button onClick={() => abrirFicha(m.serial)} className="block w-full space-y-1 px-4 py-3 text-left active:bg-brand-50">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{nombreEquipo(m) || m.tipoEquipo}</span>
                      <TipoBadge tipo={m.tipo} />
                    </span>
                    <span className="block truncate text-xs text-muted">{[fmtFecha(m.fecha), serialVisible(m), m.usuario, m.responsable].filter(Boolean).join(' · ')}</span>
                    {m.descripcion && <span className="line-clamp-2 block text-xs text-muted">{m.descripcion}</span>}
                  </button>
                  <button onClick={() => setEditando(m)} className="btn-ghost -mt-1 mb-2 ml-3 px-3 py-1.5 text-xs"><Pencil className="size-3.5" /> Editar</button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
          </>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input type="checkbox" className="size-4 accent-brand-600" checked={todosEnPagina} onChange={togglePagina} aria-label="Seleccionar todos los de esta página" />
                    </th>
                    <th className="px-4 py-3">Equipo</th>
                    <th className="px-4 py-3">Serial</th>
                    <th className="px-4 py-3">Departamento / usuario</th>
                    <th className="px-4 py-3">Último mantenimiento</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((e) => (
                    <tr key={e.serial} onClick={() => abrirFicha(e.serial)} className={clsx('cursor-pointer border-t border-line transition hover:bg-brand-50/60', sel.has(e.serial) && 'bg-brand-50/70')}>
                      <td className="px-4 py-3" onClick={(ev) => ev.stopPropagation()}>
                        <input type="checkbox" className="size-4 accent-brand-600" checked={sel.has(e.serial)} onChange={() => toggle(e)} aria-label={`Seleccionar ${e.serial}`} />
                      </td>
                      <td className="px-4 py-3"><Equipo e={e} /></td>
                      <td className="px-4 py-3 font-mono text-xs">{e.sinSerial ? <span className="font-sans text-muted">Sin serial</span> : e.serial}</td>
                      <td className="px-4 py-3">
                        <p>{capitalizar(e.departamento) || <span className="text-muted">—</span>}</p>
                        <p className="text-xs text-muted">{e.usuario || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        {e.nunca ? (
                          <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">Nunca</span>
                        ) : (
                          <>
                            <p>{fmtFecha(e.fechaUltimoMantenimiento)}</p>
                            <p className="text-xs font-semibold text-amber-700">hace {e.diasSinMantenimiento} días</p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                        <button onClick={() => setCarga([e])} className="btn-ghost px-3 py-1.5 text-xs"><Wrench className="size-3.5" /> Registrar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {data.items.map((e) => (
                <li key={e.serial} className="flex items-center gap-3 px-4 py-3">
                  <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={sel.has(e.serial)} onChange={() => toggle(e)} aria-label={`Seleccionar ${e.serial}`} />
                  <button onClick={() => abrirFicha(e.serial)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium">{nombreEquipo(e) || e.tipo}</span>
                    <span className="block truncate text-xs text-muted">{[serialVisible(e), e.usuario, capitalizar(e.departamento)].filter(Boolean).join(' · ')}</span>
                    <span className="block text-xs font-semibold text-amber-700">{e.nunca ? 'Nunca ha tenido mantenimiento' : `Último: ${fmtFecha(e.fechaUltimoMantenimiento)} (hace ${e.diasSinMantenimiento} días)`}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
          </>
        )}
      </section>

      <EquipoDrawer serial={serial} onClose={cerrarFicha} />
      <EditarMantenimientoDrawer m={editando} onClose={() => setEditando(null)} />
      <RegistrarMantenimientoDrawer open={carga !== null} inicial={carga || []} onClose={() => setCarga(null)} onRegistrado={() => setSel(new Map())} />
    </>
  );
}
