import { useMemo } from 'react';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { useReporte } from './api';
import { ANIO_ACTUAL, FiltroPeriodo, MES_ACTUAL, ReporteTabla, Tarjetas, fmtDia, fmtHoras, fmtNum, periodoArchivo, periodoTexto } from './comunes';

const DEFAULTS = { anio: ANIO_ACTUAL, mes: MES_ACTUAL };

const COLUMNAS = [
  { label: 'ST', valor: (s) => s.id, className: 'tabular-nums' },
  { label: 'Fecha solicitud', valor: (s) => fmtDia(s.fecha), className: 'whitespace-nowrap' },
  { label: 'Departamento', valor: (s) => s.departamento },
  { label: 'Tipo de soporte', valor: (s) => s.tipo },
  { label: 'Horas hasta atención', valor: (s) => s.horasAtencion, render: (s) => fmtHoras(s.horasAtencion), className: 'tabular-nums' },
  { label: 'Horas hasta cierre', valor: (s) => s.horasCierre, render: (s) => fmtHoras(s.horasCierre), className: 'tabular-nums' },
  { label: 'Estatus', valor: (s) => s.estado, render: (s) => <StatusBadge status={s.estadoKey} /> },
];

/** Tiempos de atención y de cierre de las solicitudes de soporte (reemplaza rsoluciontiempo.aspx) */
export default function ReporteTiemposPage() {
  const { filtros, update } = useUrlFilters(DEFAULTS, { numericos: ['anio', 'mes'] });
  const params = useMemo(() => ({ anio: filtros.anio, mes: filtros.mes }), [filtros.anio, filtros.mes]);
  const query = useReporte('tiempos', params);
  const r = query.data?.resumen;

  return (
    <>
      <PageHeader title="Tiempos de atención" subtitle="Cuánto tardan las solicitudes de soporte en ser atendidas y cerradas" />
      <div className="card mb-4 p-4"><FiltroPeriodo anio={filtros.anio} mes={filtros.mes} update={update} /></div>
      <Tarjetas
        cargando={!r}
        items={[
          { label: 'Solicitudes', valor: fmtNum(r?.total), nota: periodoTexto(filtros.anio, filtros.mes) },
          { label: 'Atención promedio', valor: fmtHoras(r?.promedioAtencion), nota: `${fmtNum(r?.atendidas)} atendidas · máx. ${fmtHoras(r?.maxAtencion)}` },
          { label: 'Cierre promedio', valor: fmtHoras(r?.promedioCierre), nota: `${fmtNum(r?.cerradas)} cerradas · máx. ${fmtHoras(r?.maxCierre)}` },
          { label: 'Sin cerrar', valor: fmtNum(r ? r.total - r.cerradas : null), tono: r && r.total - r.cerradas > 0 ? 'amber' : undefined, nota: 'Sin fecha de cierre registrada' },
        ]}
      />
      <ReporteTabla query={query} columnas={COLUMNAS} nombreArchivo={`tiempos_soporte_${periodoArchivo(filtros.anio, filtros.mes)}`} filaKey={(s) => s.id} vacio="No hubo solicitudes de soporte en este período." />
    </>
  );
}
