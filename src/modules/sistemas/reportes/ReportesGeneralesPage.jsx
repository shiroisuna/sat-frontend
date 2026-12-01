import { useMemo } from 'react';
import clsx from 'clsx';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar } from '../../../lib/format';
import { useOpcionesReportes, useReporte } from './api';
import { ANIO_ACTUAL, FiltroPeriodo, MES_ACTUAL, ReporteTabla, Select, Tarjetas, fmtDia, fmtHoras, fmtNum, periodoArchivo, periodoTexto } from './comunes';

const DEFAULTS = { r: 'soportes', anio: ANIO_ACTUAL, mes: MES_ACTUAL, departamento: '', tipo: '', tipoEquipo: '', fuente: 'bitacora' };
const REPORTES = [
  { key: 'soportes', label: 'Soportes a usuarios' },
  { key: 'mantenimientos', label: 'Mantenimientos' },
  { key: 'incidencias', label: 'Incidencias' },
];
// Categorías de la tabla de actividades del SAT anterior
const CATEGORIAS_ACTIVIDADES = ['CPU', 'SERVIDORES', 'CCTV', 'Impresoras'];

const COL_SOPORTES = [
  { label: 'ST', valor: (s) => s.id, className: 'tabular-nums' },
  { label: 'Fecha', valor: (s) => fmtDia(s.fecha), className: 'whitespace-nowrap' },
  { label: 'Departamento', valor: (s) => s.departamento },
  { label: 'Usuario', valor: (s) => s.usuario },
  { label: 'Tipo de soporte', valor: (s) => s.tipo },
  { label: 'Falla', valor: (s) => s.descripcion, className: 'min-w-64 max-w-md' },
  { label: 'Estado', valor: (s) => s.estado, render: (s) => <StatusBadge status={s.estadoKey} /> },
  { label: 'Técnico', valor: (s) => s.tecnico },
];

const ETIQUETA_TIPO = { PREVENTIVO: 'Preventivo', CORRECTIVO: 'Correctivo', OTRO: 'Otro' };
const COL_MANT_BITACORA = [
  { label: 'Fecha', valor: (m) => fmtDia(m.fecha), className: 'whitespace-nowrap' },
  { label: 'Serial', valor: (m) => m.serial, className: 'font-mono text-xs whitespace-nowrap' },
  { label: 'Equipo', valor: (m) => [m.marca, m.modelo].filter(Boolean).join(' · ') },
  { label: 'Tipo de equipo', valor: (m) => capitalizar(m.tipoEquipo) },
  { label: 'Departamento', valor: (m) => capitalizar(m.departamento) },
  { label: 'Usuario', valor: (m) => m.usuario },
  { label: 'Mantenimiento', valor: (m) => ETIQUETA_TIPO[m.tipo] },
  { label: 'Responsable', valor: (m) => m.responsable },
  { label: 'Detalle', valor: (m) => m.detalle, className: 'min-w-64 max-w-md text-xs' },
];
// x1..x6 = x1_mequi..x6_mequi de sat_sist_mant_equipos, en el mismo orden que el reporte anterior
const COL_MANT_ACTIVIDADES = [
  { label: 'Fecha', valor: (m) => fmtDia(m.fecha), className: 'whitespace-nowrap' },
  { label: 'Serial', valor: (m) => m.serial, className: 'font-mono text-xs whitespace-nowrap' },
  { label: 'Departamento', valor: (m) => capitalizar(m.departamento) },
  { label: 'Observación', valor: (m) => m.observacion, className: 'min-w-48 text-xs' },
  { label: 'Limpieza externa', valor: (m) => m.x1 },
  { label: 'Limpieza interna', valor: (m) => m.x2 },
  { label: 'Cambio de pasta', valor: (m) => m.x3 },
  { label: 'Cambio de pila', valor: (m) => m.x4 },
  { label: 'Actualización de BIOS', valor: (m) => m.x5 },
  { label: 'Defragmentado de disco', valor: (m) => m.x6 },
];

function EstadoIncidencia({ concluida }) {
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', concluida ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-amber-50 text-amber-700 ring-amber-200')}>
      {concluida ? 'Concluida' : 'Pendiente'}
    </span>
  );
}

const COL_INCIDENCIAS = [
  { label: 'Fecha', valor: (i) => fmtDia(i.fecha), className: 'whitespace-nowrap' },
  { label: 'Equipo', valor: (i) => i.equipo },
  { label: 'Motivo', valor: (i) => i.descripcion, className: 'min-w-64 max-w-md' },
  { label: 'Observación', valor: (i) => i.aviso, className: 'text-xs' },
  { label: 'Realizado por', valor: (i) => i.realizado },
  { label: 'Estado', valor: (i) => (i.estadoKey === 'concluido' ? 'Concluida' : 'Pendiente'), render: (i) => <EstadoIncidencia concluida={i.estadoKey === 'concluido'} /> },
  { label: 'Tiempo (h)', valor: (i) => i.tiempoHoras, render: (i) => fmtHoras(i.tiempoHoras), className: 'tabular-nums' },
];

function Soportes({ filtros, update, opciones }) {
  const params = useMemo(() => ({ anio: filtros.anio, mes: filtros.mes, departamento: filtros.departamento, tipo: filtros.tipo }), [filtros.anio, filtros.mes, filtros.departamento, filtros.tipo]);
  const query = useReporte('soportes', params);
  const r = query.data?.resumen;
  return (
    <>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <FiltroPeriodo anio={filtros.anio} mes={filtros.mes} update={update} />
        <Select label="Departamento" value={filtros.departamento} onChange={(departamento) => update({ departamento })} opciones={opciones?.departamentosSoporte ?? []} todos="Todos los departamentos" />
        <Select label="Tipo de soporte" value={filtros.tipo} onChange={(tipo) => update({ tipo })} opciones={opciones?.tiposSoporte ?? []} />
      </div>
      <Tarjetas
        cargando={!r}
        items={[
          { label: 'Solicitudes', valor: fmtNum(r?.total), nota: periodoTexto(filtros.anio, filtros.mes) },
          { label: 'Pendientes', valor: fmtNum(r?.pendiente), tono: r?.pendiente ? 'amber' : undefined },
          { label: 'En proceso', valor: fmtNum(r?.en_proceso) },
          { label: 'Procesadas', valor: fmtNum(r?.procesado) },
        ]}
      />
      <ReporteTabla query={query} columnas={COL_SOPORTES} nombreArchivo={`soportes_${periodoArchivo(filtros.anio, filtros.mes)}`} filaKey={(s) => s.id} vacio="No hubo solicitudes con estos filtros." />
    </>
  );
}

function Mantenimientos({ filtros, update, opciones }) {
  const actividades = filtros.fuente === 'actividades';
  const params = useMemo(
    () => ({ anio: filtros.anio, mes: filtros.mes, fuente: filtros.fuente, tipoEquipo: filtros.tipoEquipo, departamento: filtros.departamento }),
    [filtros.anio, filtros.mes, filtros.fuente, filtros.tipoEquipo, filtros.departamento]
  );
  const query = useReporte('mantenimientos', params);
  // Mientras llegan los datos de la otra fuente se conserva la tabla anterior: no mezclar columnas
  const coincide = !query.data || query.data.fuente === filtros.fuente;
  const r = coincide ? query.data?.resumen : undefined;
  return (
    <>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <FiltroPeriodo anio={filtros.anio} mes={filtros.mes} update={update} />
        <div className="min-w-56">
          <label className="label">Fuente</label>
          <select className="input" value={filtros.fuente} onChange={(e) => update({ fuente: e.target.value, tipoEquipo: '' })}>
            <option value="bitacora">Bitácora de equipos (actual)</option>
            <option value="actividades">Registro por actividad (SAT anterior)</option>
          </select>
        </div>
        <Select
          label={actividades ? 'Categoría' : 'Tipo de equipo'}
          value={filtros.tipoEquipo}
          onChange={(tipoEquipo) => update({ tipoEquipo })}
          opciones={actividades ? CATEGORIAS_ACTIVIDADES : opciones?.tiposEquipo ?? []}
        />
        <Select label="Departamento" value={filtros.departamento} onChange={(departamento) => update({ departamento })} opciones={opciones?.departamentosEquipo ?? []} todos="Todos los departamentos" />
      </div>
      <Tarjetas
        cargando={!r}
        items={
          actividades
            ? [
                { label: 'Registros', valor: fmtNum(r?.total), nota: periodoTexto(filtros.anio, filtros.mes) },
                { label: 'Equipos atendidos', valor: fmtNum(r?.equipos) },
              ]
            : [
                { label: 'Mantenimientos', valor: fmtNum(r?.total), nota: periodoTexto(filtros.anio, filtros.mes) },
                { label: 'Preventivos', valor: fmtNum(r?.preventivo) },
                { label: 'Correctivos', valor: fmtNum(r?.correctivo) },
                { label: 'Equipos atendidos', valor: fmtNum(r?.equipos) },
              ]
        }
      />
      <ReporteTabla
        query={coincide ? query : { ...query, data: undefined }}
        columnas={actividades ? COL_MANT_ACTIVIDADES : COL_MANT_BITACORA}
        nombreArchivo={`mantenimientos_${actividades ? 'actividades_' : ''}${periodoArchivo(filtros.anio, filtros.mes)}`}
        vacio={actividades ? 'No hay registros por actividad en este período.' : 'No hubo mantenimientos con estos filtros.'}
      />
    </>
  );
}

function Incidencias({ filtros, update }) {
  const params = useMemo(() => ({ anio: filtros.anio, mes: filtros.mes }), [filtros.anio, filtros.mes]);
  const query = useReporte('incidencias', params);
  const r = query.data?.resumen;
  return (
    <>
      <div className="card mb-4 p-4"><FiltroPeriodo anio={filtros.anio} mes={filtros.mes} update={update} /></div>
      <Tarjetas
        cargando={!r}
        items={[
          { label: 'Incidencias', valor: fmtNum(r?.total), nota: periodoTexto(filtros.anio, filtros.mes) },
          { label: 'Pendientes', valor: fmtNum(r?.pendientes), tono: r?.pendientes ? 'amber' : undefined },
          { label: 'Concluidas', valor: fmtNum(r?.concluidas) },
          { label: 'Horas de solución', valor: fmtHoras(r?.horasTotales), nota: 'Suma de las concluidas' },
        ]}
      />
      <ReporteTabla query={query} columnas={COL_INCIDENCIAS} nombreArchivo={`incidencias_${periodoArchivo(filtros.anio, filtros.mes)}`} vacio="No hubo incidencias en este período." />
    </>
  );
}

/** Reportes de soportes, mantenimientos e incidencias por período (reemplaza restados, Rmantenimientos y rincidencias) */
export default function ReportesGeneralesPage() {
  const { filtros, update } = useUrlFilters(DEFAULTS, { numericos: ['anio', 'mes'] });
  const { data: opciones } = useOpcionesReportes();
  const cambiar = (r) => update({ r, departamento: '', tipo: '', tipoEquipo: '', fuente: '' });

  return (
    <>
      <PageHeader title="Reportes generales" subtitle="Soportes, mantenimientos e incidencias por período, descargables a Excel" />
      <div className="mb-4 flex w-fit max-w-full flex-wrap rounded-xl border border-line bg-white p-1" role="tablist" aria-label="Reporte">
        {REPORTES.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={filtros.r === t.key}
            onClick={() => cambiar(t.key)}
            className={clsx('rounded-lg px-4 py-2 text-sm font-semibold transition', filtros.r === t.key ? 'bg-brand-100 text-brand-800' : 'text-muted hover:text-ink')}
          >
            {t.label}
          </button>
        ))}
      </div>
      {filtros.r === 'soportes' && <Soportes filtros={filtros} update={update} opciones={opciones} />}
      {filtros.r === 'mantenimientos' && <Mantenimientos filtros={filtros} update={update} opciones={opciones} />}
      {filtros.r === 'incidencias' && <Incidencias filtros={filtros} update={update} />}
    </>
  );
}
