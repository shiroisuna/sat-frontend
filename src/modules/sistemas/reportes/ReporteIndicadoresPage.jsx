import { useMemo } from 'react';
import clsx from 'clsx';
import { CalendarDays, Clock } from 'lucide-react';
import { PageHeader, ProgressBar, Skeleton } from '../../../components/ui';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { useReporte } from './api';
import { ANIO_ACTUAL, FiltroPeriodo, MES_ACTUAL, ReporteTabla, fmtNum, periodoArchivo, periodoTexto } from './comunes';

const DEFAULTS = { anio: ANIO_ACTUAL, mes: MES_ACTUAL, meta: 5, i: 'incidentes' };
const fmtPct = (p) => (p === null || p === undefined ? '—' : `${p.toLocaleString('es-VE', { maximumFractionDigits: 1 })}%`);

function Tarjeta({ ind, activo, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={activo}
      className={clsx('card p-5 text-left transition hover:border-brand-300 hover:shadow-md', activo && 'border-brand-500 ring-2 ring-brand-100')}
    >
      <p className="min-h-10 text-sm font-semibold leading-snug">{ind.titulo}</p>
      {ind.disponible ? (
        <>
          <p className="mt-3 text-4xl font-bold tabular-nums">{fmtPct(ind.porcentaje)}</p>
          <ProgressBar value={ind.porcentaje ?? 0} className="mt-3" />
          <p className="mt-2 text-xs text-muted">
            {fmtNum(ind.cumplen)} de {fmtNum(ind.total)} · {ind.etiquetaCumplen.toLowerCase()}
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">Sin datos</p>
      )}
      <p className="mt-3 inline-flex items-center gap-1 text-xs text-muted">
        {ind.alcance === 'hoy' ? <Clock className="size-3" /> : <CalendarDays className="size-3" />}
        {ind.alcance === 'hoy' ? 'Situación de hoy' : 'Del período'}
      </p>
    </button>
  );
}

/** Índices de calidad de Sistemas (reemplaza csoporte.aspx): los cuatro indicadores y su desglose */
export default function ReporteIndicadoresPage() {
  const { filtros, update } = useUrlFilters(DEFAULTS, { numericos: ['anio', 'mes', 'meta'] });
  const params = useMemo(() => ({ anio: filtros.anio, mes: filtros.mes, horasMeta: filtros.meta }), [filtros.anio, filtros.mes, filtros.meta]);
  const query = useReporte('indicadores', params);
  const lista = query.data?.indicadores ?? [];
  const sel = lista.find((i) => i.clave === filtros.i) ?? lista[0];

  const columnas = useMemo(
    () => [
      { label: sel?.clave === 'satisfaccion' ? 'Pregunta' : sel?.clave === 'incidentes' ? 'Departamento' : 'Tipo de equipo', valor: (f) => f.nombre },
      { label: sel?.etiquetaTotal ?? 'Total', valor: (f) => f.total, render: (f) => fmtNum(f.total), className: 'tabular-nums' },
      { label: sel?.etiquetaCumplen ?? 'Cumplen', valor: (f) => f.cumplen, render: (f) => fmtNum(f.cumplen), className: 'tabular-nums' },
      {
        label: '%',
        valor: (f) => f.porcentaje,
        render: (f) => (
          <div className="flex min-w-40 items-center gap-3">
            <span className="w-14 font-semibold tabular-nums">{fmtPct(f.porcentaje)}</span>
            <ProgressBar value={f.porcentaje ?? 0} className="flex-1" />
          </div>
        ),
      },
    ],
    [sel?.clave, sel?.etiquetaTotal, sel?.etiquetaCumplen]
  );

  return (
    <>
      <PageHeader title="Índices de calidad" subtitle="Indicadores de gestión de Sistemas: atención, operatividad, satisfacción y mantenimiento" />

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <FiltroPeriodo anio={filtros.anio} mes={filtros.mes} update={update} />
        <div className="w-44">
          <label className="label">Meta de atención (horas)</label>
          <input
            type="number"
            className="input"
            min={1}
            max={72}
            value={filtros.meta}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1 && n <= 72) update({ meta: n });
            }}
          />
        </div>
        <p className="max-w-sm text-xs text-muted">La meta aplica a «Atención de incidentes». Operatividad y mantenimiento muestran la situación de hoy, no del período.</p>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {query.isLoading || !query.data
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)
          : lista.map((ind) => <Tarjeta key={ind.clave} ind={ind} activo={sel?.clave === ind.clave} onClick={() => update({ i: ind.clave }, false)} />)}
      </div>
      {query.isError && <p className="mb-4 text-sm text-red-600">{query.error.message}</p>}

      {sel && (
        <>
          <div className="mb-3">
            <h2 className="text-lg font-semibold">{sel.titulo}</h2>
            <p className="mt-0.5 text-sm text-muted">{sel.descripcion}</p>
            {sel.alcance === 'periodo' && sel.disponible && <p className="mt-0.5 text-xs text-muted">{periodoTexto(filtros.anio, filtros.mes)}{sel.encuestas !== undefined && ` · ${fmtNum(sel.encuestas)} encuesta${sel.encuestas === 1 ? '' : 's'}`}</p>}
          </div>
          {sel.disponible ? (
            <ReporteTabla
              query={{ ...query, data: { items: sel.filas, truncado: false } }}
              columnas={columnas}
              nombreArchivo={`indice_${sel.clave}_${periodoArchivo(filtros.anio, filtros.mes)}`}
              filaKey={(f) => f.nombre}
              vacio="No hay información para este indicador en el período."
            />
          ) : (
            <p className="card p-6 text-sm text-muted">{sel.motivo}</p>
          )}
        </>
      )}
    </>
  );
}
