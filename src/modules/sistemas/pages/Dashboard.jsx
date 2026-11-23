import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Code2, Laptop, LifeBuoy, PackagePlus, RefreshCw } from 'lucide-react';
import { PageHeader, ProgressBar, Skeleton, StatusBadge } from '../../../components/ui';
import { useResumenSistemas } from '../api';
import { capitalizar } from '../../../lib/format';

const TIPOS = {
  soporte: { label: 'Soporte', icon: LifeBuoy },
  insumo: { label: 'Insumo', icon: PackagePlus },
  desarrollo: { label: 'Desarrollo', icon: Code2 },
};

function KpiCard({ title, icon: Icon, total, completadas, pendientes, cumplimiento, to }) {
  return (
    <Link to={to} className="card group p-5 transition hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
          <Icon className="size-5" />
        </div>
        <ArrowUpRight className="size-4 text-muted opacity-0 transition group-hover:opacity-100" />
      </div>
      <p className="mt-4 text-sm text-muted">{title}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{total}</p>
      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="text-muted">
          <b className="text-ink">{completadas}</b> completadas · <b className="text-amber-600">{pendientes}</b> pendientes
        </span>
        <span className="font-semibold text-brand-700">{cumplimiento}%</span>
      </div>
      <ProgressBar value={cumplimiento} className="mt-2" />
    </Link>
  );
}

function EquiposCard({ total, asignados, enReparacion, disponibles }) {
  const rows = [
    ['Asignados', asignados, 'bg-brand-500'],
    ['Disponibles', disponibles, 'bg-brand-300'],
    ['En reparación', enReparacion, 'bg-amber-400'],
  ];
  return (
    <Link to="/sistemas/equipos" className="card group p-5 transition hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
          <Laptop className="size-5" />
        </div>
        <ArrowUpRight className="size-4 text-muted opacity-0 transition group-hover:opacity-100" />
      </div>
      <p className="mt-4 text-sm text-muted">Equipos inventariados</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{total}</p>
      <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-brand-50">
        {rows.map(([l, v, c]) => (
          <div key={l} className={c} style={{ width: `${(v / total) * 100}%` }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {rows.map(([l, v, c]) => (
          <span key={l} className="flex items-center gap-1.5">
            <i className={`size-2 rounded-full ${c}`} /> {l} <b className="text-ink">{v}</b>
          </span>
        ))}
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { data, isLoading, isError, error, refetch, isFetching } = useResumenSistemas();

  return (
    <>
      <PageHeader
        title="Dashboard de Sistemas"
        subtitle="Resumen de solicitudes e inventario del departamento"
        actions={
          <button onClick={() => refetch()} className="btn-ghost border border-line bg-white">
            <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} /> Actualizar
          </button>
        }
      />

      {isError && (
        <div className="card mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-700">{error.message}</div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !data ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)
        ) : (
          <>
            <KpiCard title="Solicitudes de soporte" icon={LifeBuoy} to="/sistemas/soportes" {...data.kpis.soportes} />
            <KpiCard title="Solicitudes de insumos" icon={PackagePlus} to="/sistemas/insumos/solicitudes" {...data.kpis.insumos} />
            <KpiCard title="Desarrollos de software" icon={Code2} to="/sistemas/desarrollos" {...data.kpis.desarrollos} />
            <EquiposCard {...data.kpis.equipos} />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        {/* Tendencia */}
        <section className="card p-5 xl:col-span-3">
          <h2 className="font-semibold">Solicitudes por mes</h2>
          <p className="text-xs text-muted">Últimos 6 meses</p>
          <div className="mt-4 h-72">
            {isLoading || !data ? (
              <Skeleton className="h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.tendencia} barGap={2}>
                  <CartesianGrid vertical={false} stroke="#e3e9e4" />
                  <XAxis dataKey="mes" tickLine={false} axisLine={false} fontSize={12} tick={{ fill: '#64736a' }} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={32} tick={{ fill: '#64736a' }} />
                  <Tooltip
                    cursor={{ fill: '#f3f9f4' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e3e9e4', fontSize: 12 }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="soportes" name="Soportes" fill="#3a7248" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="insumos" name="Insumos" fill="#93c49d" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="desarrollos" name="Desarrollos" fill="#d4a24c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Recientes */}
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-semibold">Actividad reciente</h2>
          <p className="text-xs text-muted">Últimas solicitudes registradas</p>
          <ul className="mt-4 divide-y divide-line">
            {isLoading || !data
              ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="my-2 h-12" />)
              : data.recientes.map((r) => {
                  const { icon: Icon, label } = TIPOS[r.tipo];
                  return (
                    <li key={`${r.tipo}-${r.id}`} className="flex items-center gap-3 py-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{r.titulo}</p>
                        <p className="text-xs text-muted">
                          {[`${label} #${r.id}`, capitalizar(r.solicitante), new Date(r.fecha).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <StatusBadge status={r.estatus} />
                    </li>
                  );
                })}
          </ul>
        </section>
      </div>
    </>
  );
}
