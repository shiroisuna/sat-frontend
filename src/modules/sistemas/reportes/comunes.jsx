import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { Skeleton } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia } from '../../../components/ui/ListParts';
import { descargarExcel } from '../../../lib/exportar';

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const ANIO_ACTUAL = new Date().getFullYear();
export const MES_ACTUAL = new Date().getMonth() + 1;

/** 'YYYY-MM-DD' -> 'DD/MM/YYYY' sin pasar por Date (evita que la zona horaria corra el día) */
export const fmtDia = (s) => (s ? s.split('-').reverse().join('/') : '—');
export const fmtHoras = (h) => (h === null || h === undefined ? '—' : `${Number(h).toLocaleString('es-VE', { maximumFractionDigits: 1 })} h`);
export const fmtNum = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('es-VE'));

export const periodoTexto = (anio, mes) => (mes ? `${MESES[mes - 1]} ${anio}` : `Año ${anio}`);
export const periodoArchivo = (anio, mes) => (mes ? `${anio}-${String(mes).padStart(2, '0')}` : `${anio}`);

/** Año + mes (0 = todo el año). `update` es el de useUrlFilters. */
export function FiltroPeriodo({ anio, mes, update, className }) {
  return (
    <div className={clsx('flex flex-wrap items-end gap-3', className)}>
      <div className="w-24">
        <label className="label">Año</label>
        <input
          type="number"
          className="input"
          min={2000}
          max={2100}
          value={anio}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (n >= 2000 && n <= 2100) update({ anio: n });
          }}
        />
      </div>
      <div className="min-w-40">
        <label className="label">Mes</label>
        <select className="input" value={mes} onChange={(e) => update({ mes: Number(e.target.value) })}>
          <option value={0}>Todo el año</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </div>
    </div>
  );
}

export function Select({ label, value, onChange, opciones, todos = 'Todos', className }) {
  return (
    <div className={clsx('min-w-44', className)}>
      <label className="label">{label}</label>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{todos}</option>
        {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

export function Tarjetas({ items, cargando }) {
  if (cargando) return <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>;
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((t) => (
        <div key={t.label} className="card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t.label}</p>
          <p className={clsx('mt-1 text-2xl font-bold tabular-nums', t.tono === 'amber' && 'text-amber-700')}>{t.valor}</p>
          {t.nota && <p className="mt-0.5 text-xs text-muted">{t.nota}</p>}
        </div>
      ))}
    </div>
  );
}

/**
 * Tabla de un reporte con paginación en pantalla y descarga de TODAS las filas a Excel.
 * columnas: [{ key, label, valor: (fila) => texto|número (para pantalla y Excel), render?: (fila) => JSX, className? }]
 */
export function ReporteTabla({ query, columnas, nombreArchivo, vacio, filaKey }) {
  const { data, isLoading, isFetching, isError, error } = query;
  const filas = useMemo(() => data?.items ?? [], [data]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  useEffect(() => setPage(1), [data]);

  const totalPages = Math.max(1, Math.ceil(filas.length / pageSize));
  const visibles = filas.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <p className="text-sm text-muted">
          {data ? (
            <>
              <b className="text-ink tabular-nums">{fmtNum(filas.length)}</b> registro{filas.length === 1 ? '' : 's'}
            </>
          ) : (
            'Cargando…'
          )}
        </p>
        <button onClick={() => descargarExcel(nombreArchivo, columnas, filas)} disabled={!filas.length} className="btn-primary px-3 py-1.5 text-xs">
          <FileSpreadsheet className="size-4" /> Descargar a Excel
        </button>
      </div>
      {data?.truncado && (
        <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          <AlertTriangle className="size-4 shrink-0" /> Hay más registros de los que se muestran. Acota el período o los filtros para ver todo.
        </p>
      )}
      <BarraCarga activa={isFetching && !isLoading} />
      {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}
      {isLoading || !data ? (
        isError ? null : <ListaCargando />
      ) : filas.length === 0 ? (
        <ListaVacia titulo="Sin información" texto={vacio || 'No hay registros con estos filtros.'} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <tr>{columnas.map((c) => <th key={c.label} className="whitespace-nowrap px-4 py-3">{c.label}</th>)}</tr>
              </thead>
              <tbody>
                {visibles.map((f, i) => (
                  <tr key={filaKey ? filaKey(f) : i} className="border-t border-line align-top">
                    {columnas.map((c) => (
                      <td key={c.label} className={clsx('px-4 py-2.5', c.className)}>
                        {c.render ? c.render(f) : c.valor(f) || <span className="text-muted">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={filas.length} pageSize={pageSize} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
        </>
      )}
    </section>
  );
}
