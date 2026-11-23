import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowDown, ArrowUp, ChevronRight, FilterX, Inbox, Search, Timer, Wrench } from 'lucide-react';
import { PageHeader, Skeleton, StatusBadge } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { useDebounce } from '../../../lib/useDebounce';
import { capitalizar, fmtDuracion, fmtFecha, fmtHora, fmtRelativo } from '../../../lib/format';
import { useSoporteFiltros, useSoportes } from './api';
import SoporteDrawer from './SoporteDrawer';

const TABS = [
  { key: '', label: 'Todas', conteo: 'todas' },
  { key: 'pendiente', label: 'Pendientes', conteo: 'pendiente' },
  { key: 'en_proceso', label: 'En proceso', conteo: 'en_proceso' },
  { key: 'procesado', label: 'Procesadas', conteo: 'procesado' },
];

const DEFAULTS = { page: '1', pageSize: '20', sort: 'fecha', dir: 'desc' };
const FILTER_KEYS = ['estado', 'departamento', 'tipo', 'q', 'desde', 'hasta'];

/**
 * Reemplaza soporte_usarios.aspx.
 * Los filtros viven en la URL: se pueden combinar, compartir el enlace y usar "atrás" del navegador.
 */
export default function SoportesPage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? DEFAULTS[k] ?? '';

  // Búsqueda libre con debounce (no consulta en cada tecla)
  const [busqueda, setBusqueda] = useState(get('q'));
  const q = useDebounce(busqueda.trim(), 350);

  const update = useCallback(
    (changes, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) =>
            v === '' || v === null || v === undefined || v === DEFAULTS[k] ? next.delete(k) : next.set(k, String(v))
          );
          if (resetPage && !('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  useEffect(() => {
    if (q !== (params.get('q') ?? '')) update({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const paramsKey = params.toString();
  const filtros = useMemo(
    () => ({
      estado: get('estado'),
      departamento: get('departamento'),
      tipo: get('tipo'),
      q: get('q'),
      desde: get('desde'),
      hasta: get('hasta'),
      page: Number(get('page')),
      pageSize: Number(get('pageSize')),
      sort: get('sort'),
      dir: get('dir'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramsKey]
  );

  const { data, isLoading, isFetching, isError, error } = useSoportes(filtros);
  const { data: opciones } = useSoporteFiltros();

  const selectedId = params.get('id') ? Number(params.get('id')) : null;
  const abrir = (id) => update({ id }, false);
  const cerrar = useCallback(() => update({ id: '' }, false), [update]);

  const hayFiltros = FILTER_KEYS.some((k) => k !== 'estado' && params.get(k));
  const limpiar = () => {
    setBusqueda('');
    update(Object.fromEntries(FILTER_KEYS.filter((k) => k !== 'estado').map((k) => [k, ''])));
  };

  const ordenar = (col) =>
    update({ sort: col, dir: filtros.sort === col && filtros.dir === 'desc' ? 'asc' : 'desc' }, false);

  return (
    <>
      <PageHeader title="Soporte a usuarios" subtitle="Solicitudes de soporte técnico de todos los departamentos" />

      <section className="card overflow-hidden">
        {/* Pestañas por estado con conteos (respetan el resto de filtros) */}
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
          {TABS.map((t) => {
            const active = filtros.estado === t.key;
            return (
              <button
                key={t.key}
                onClick={() => update({ estado: t.key })}
                className={clsx(
                  '-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition',
                  active ? 'border-brand-600 text-brand-800' : 'border-transparent text-muted hover:text-ink'
                )}
              >
                {t.label}
                <span
                  className={clsx(
                    'rounded-full px-2 py-0.5 text-xs tabular-nums',
                    active ? 'bg-brand-100 text-brand-800' : 'bg-surface text-muted',
                    t.key === 'pendiente' && data?.conteos.pendiente > 0 && !active && 'bg-amber-50 text-amber-700'
                  )}
                >
                  {data ? data.conteos[t.conteo] : '·'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filtros combinables */}
        <div className="grid grid-cols-1 gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              placeholder="Buscar por N° ST, falla, usuario o técnico…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <select
            className="input lg:col-span-3"
            value={filtros.departamento}
            onChange={(e) => update({ departamento: e.target.value })}
            aria-label="Departamento"
          >
            <option value="">Todos los departamentos</option>
            {opciones?.departamentos.map((d) => (
              <option key={d.nombre} value={d.nombre}>
                {capitalizar(d.nombre)} ({d.total})
              </option>
            ))}
          </select>
          <select
            className="input lg:col-span-2"
            value={filtros.tipo}
            onChange={(e) => update({ tipo: e.target.value })}
            aria-label="Tipo de soporte"
          >
            <option value="">Todos los tipos</option>
            {opciones?.tipos.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
            <input
              type="date"
              className="input min-w-0"
              value={filtros.desde}
              max={filtros.hasta || undefined}
              onChange={(e) => update({ desde: e.target.value })}
              aria-label="Desde"
            />
            <span className="text-muted">–</span>
            <input
              type="date"
              className="input min-w-0"
              value={filtros.hasta}
              min={filtros.desde || undefined}
              onChange={(e) => update({ hasta: e.target.value })}
              aria-label="Hasta"
            />
          </div>
          {hayFiltros && (
            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-12">
              <p className="text-xs text-muted">Filtros activos aplicados</p>
              <button onClick={limpiar} className="btn-ghost px-3 py-1.5 text-xs">
                <FilterX className="size-3.5" /> Limpiar filtros
              </button>
            </div>
          )}
        </div>

        {/* Barra de carga sutil al refrescar */}
        <div className={clsx('h-0.5 bg-brand-400 transition-opacity', isFetching && !isLoading ? 'animate-pulse opacity-100' : 'opacity-0')} />

        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="grid place-items-center px-6 py-16 text-center">
            <Inbox className="size-10 text-brand-300" />
            <p className="mt-3 font-semibold">No hay solicitudes</p>
            <p className="mt-1 text-sm text-muted">Prueba con otros filtros.</p>
          </div>
        ) : (
          data && (
            <>
              {/* Tabla (escritorio) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <tr>
                      <Th col="id" filtros={filtros} onSort={ordenar} className="w-20">N° ST</Th>
                      <Th col="fecha" filtros={filtros} onSort={ordenar}>Fecha</Th>
                      <Th col="departamento" filtros={filtros} onSort={ordenar}>Solicitante</Th>
                      <th className="px-4 py-3">Falla</th>
                      <Th col="estado" filtros={filtros} onSort={ordenar}>Estado</Th>
                      <th className="px-4 py-3">Tiempos</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => abrir(s.id)}
                        className={clsx(
                          'cursor-pointer transition hover:bg-brand-50/60',
                          selectedId === s.id && 'bg-brand-50'
                        )}
                      >
                        <td className="px-4 py-3 font-semibold tabular-nums text-brand-700">#{s.id}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p>{fmtFecha(s.fecha)}</p>
                          <p className="text-xs text-muted">{fmtHora(s.fecha)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{s.usuario || '—'}</p>
                          <p className="text-xs text-muted">{capitalizar(s.departamento) || 'Sin departamento'}</p>
                        </td>
                        <td className="max-w-sm px-4 py-3">
                          <p className="truncate" title={s.descripcion || ''}>{s.descripcion || '(sin descripción)'}</p>
                          {s.tipo && <p className="text-xs text-muted">{s.tipo}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={s.estadoKey} />
                          {s.tecnico && <p className="mt-1 truncate text-xs text-muted">{s.tecnico}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Tiempos s={s} />
                        </td>
                        <td className="pr-3 text-muted">
                          <ChevronRight className="size-4" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Tarjetas (móvil) */}
              <ul className="divide-y divide-line md:hidden">
                {data.items.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => abrir(s.id)} className="w-full px-4 py-3 text-left active:bg-brand-50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-brand-700">#{s.id}</span>
                        <StatusBadge status={s.estadoKey} />
                      </div>
                      <p className="mt-1 text-sm font-medium">{s.descripcion || '(sin descripción)'}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {[s.usuario, capitalizar(s.departamento), fmtRelativo(s.fecha)].filter(Boolean).join(' · ')}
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

      <SoporteDrawer id={selectedId} onClose={cerrar} />
    </>
  );
}

function Th({ col, filtros, onSort, children, className }) {
  const active = filtros.sort === col;
  const Icon = filtros.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={clsx('px-4 py-3', className)}>
      <button onClick={() => onSort(col)} className={clsx('inline-flex items-center gap-1 uppercase', active && 'text-ink')}>
        {children}
        {active && <Icon className="size-3" />}
      </button>
    </th>
  );
}

function Tiempos({ s }) {
  const atencion = fmtDuracion(s.horasAtencion);
  const resolucion = fmtDuracion(s.horasResolucion);
  if (!atencion && !resolucion) {
    return <span className="text-xs text-amber-700">Sin atender · {fmtRelativo(s.fecha)}</span>;
  }
  return (
    <div className="space-y-0.5 text-xs">
      {atencion && (
        <p className="flex items-center gap-1.5 text-muted" title="Tiempo hasta la primera atención">
          <Timer className="size-3.5" /> {atencion}
        </p>
      )}
      {resolucion && (
        <p className="flex items-center gap-1.5 font-medium text-brand-700" title="Tiempo total de resolución">
          <Wrench className="size-3.5" /> {resolucion}
        </p>
      )}
    </div>
  );
}
