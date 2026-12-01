import { useMemo } from 'react';
import { PageHeader } from '../../../components/ui';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { capitalizar } from '../../../lib/format';
import { EstadoEquipo } from '../equipos/comunes';
import { useOpcionesReportes, useReporte } from './api';
import { ReporteTabla, Select, Tarjetas, fmtNum } from './comunes';

// "TODOS" evita que el estado vuelva solo al valor por defecto cuando la URL no lleva el parámetro
const DEFAULTS = { tipo: '', estado: 'ACTIVO' };

const COLUMNAS = [
  { label: 'Serial', valor: (e) => e.serial, className: 'font-mono text-xs whitespace-nowrap' },
  { label: 'Tipo', valor: (e) => capitalizar(e.tipo) },
  { label: 'Marca / nombre', valor: (e) => e.marca },
  { label: 'Modelo', valor: (e) => e.modelo },
  { label: 'Estado', valor: (e) => e.estado, render: (e) => <EstadoEquipo estado={e.estado} /> },
  { label: 'Departamento', valor: (e) => capitalizar(e.departamento) },
  { label: 'Usuario', valor: (e) => e.usuario },
  { label: 'IP', valor: (e) => e.ip, className: 'font-mono text-xs whitespace-nowrap' },
  { label: 'Procesador', valor: (e) => e.procesador },
  { label: 'Memoria', valor: (e) => e.memoria },
  { label: 'Sistema operativo', valor: (e) => e.so },
  { label: 'Observación', valor: (e) => e.observacion, className: 'min-w-48 text-xs text-muted' },
];

/** Inventario de equipos por tipo y estado (reemplaza Rinvequipos.aspx) */
export default function ReporteInventarioPage() {
  const { filtros, update } = useUrlFilters(DEFAULTS, { numericos: [] });
  const { data: opciones } = useOpcionesReportes();
  const params = useMemo(() => ({ tipo: filtros.tipo, estado: filtros.estado === 'TODOS' ? '' : filtros.estado }), [filtros.tipo, filtros.estado]);
  const query = useReporte('inventario', params);
  const r = query.data?.resumen;
  const estados = [...new Set(['ACTIVO', ...(opciones?.estadosEquipo ?? [])])];

  return (
    <>
      <PageHeader title="Inventario de equipos" subtitle="Equipos con sus características, por tipo y estado" />
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <Select label="Tipo de equipo" value={filtros.tipo} onChange={(tipo) => update({ tipo })} opciones={opciones?.tiposEquipo ?? []} todos="Todos los tipos" />
        <div className="min-w-44">
          <label className="label">Estado</label>
          <select className="input" value={filtros.estado} onChange={(e) => update({ estado: e.target.value })}>
            <option value="TODOS">Todos los estados</option>
            {estados.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <Tarjetas
        cargando={!r}
        items={[
          { label: 'Total equipos', valor: fmtNum(r?.total) },
          ...Object.entries(r?.porEstado ?? {}).slice(0, 3).map(([k, n]) => ({ label: k, valor: fmtNum(n) })),
        ]}
      />
      <ReporteTabla query={query} columnas={COLUMNAS} nombreArchivo="inventario_equipos" filaKey={(e) => e.serial} vacio="No hay equipos con ese tipo y estado." />
    </>
  );
}
