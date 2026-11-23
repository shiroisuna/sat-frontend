import clsx from 'clsx';
import { ArrowDown, ArrowUp, Inbox, Search } from 'lucide-react';
import { Skeleton } from './index';

/** Pestañas con conteo (respetan el resto de filtros) */
export function TabsConteo({ tabs, activo, conteos, onChange, alerta }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
      {tabs.map((t) => {
        const active = activo === t.key;
        const n = conteos ? conteos[t.conteo] : null;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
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
                alerta === t.key && n > 0 && !active && 'bg-amber-50 text-amber-700'
              )}
            >
              {n ?? '·'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className }) {
  return (
    <div className={clsx('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input className="input pl-9" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function RangoFechas({ desde, hasta, onChange, className }) {
  return (
    <div className={clsx('flex items-center gap-2', className)}>
      <input type="date" className="input min-w-0" value={desde} max={hasta || undefined} onChange={(e) => onChange({ desde: e.target.value })} aria-label="Desde" />
      <span className="text-muted">–</span>
      <input type="date" className="input min-w-0" value={hasta} min={desde || undefined} onChange={(e) => onChange({ hasta: e.target.value })} aria-label="Hasta" />
    </div>
  );
}

export function SortTh({ col, filtros, onSort, children, className }) {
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

export function BarraCarga({ activa }) {
  return <div className={clsx('h-0.5 bg-brand-400 transition-opacity', activa ? 'animate-pulse opacity-100' : 'opacity-0')} />;
}

export function ListaCargando() {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
    </div>
  );
}

export function ListaVacia({ titulo = 'No hay resultados', texto = 'Prueba con otros filtros.' }) {
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <Inbox className="size-10 text-brand-300" />
      <p className="mt-3 font-semibold">{titulo}</p>
      <p className="mt-1 text-sm text-muted">{texto}</p>
    </div>
  );
}
