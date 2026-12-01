import clsx from 'clsx';
import { Construction } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const STATUS = {
  pendiente: { label: 'Pendiente', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  en_proceso: { label: 'En proceso', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
  completada: { label: 'Completada', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  procesado: { label: 'Procesado', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  procesada: { label: 'Procesada', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  por_iniciar: { label: 'Por iniciar', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  en_curso: { label: 'En curso', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
  produccion: { label: 'En productivo', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  cerrado: { label: 'Cerrado', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  rechazada: { label: 'Rechazada', cls: 'bg-red-50 text-red-700 ring-red-200' },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, cls: 'bg-gray-50 text-gray-700 ring-gray-200' };
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', s.cls)}>
      {s.label}
    </span>
  );
}

export function ProgressBar({ value, className }) {
  return (
    <div className={clsx('h-2 w-full overflow-hidden rounded-full bg-brand-50', className)}>
      <div
        className="h-full rounded-full bg-brand-500 transition-[width] duration-700"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={clsx('animate-pulse rounded-xl bg-brand-50', className)} />;
}

export function ComingSoon({ title }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card grid place-items-center px-6 py-20 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-brand-100 text-brand-700">
          <Construction className="size-7" />
        </div>
        <p className="mt-4 font-semibold">En construcción</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Esta opción se migrará del SAT anterior en los próximos pasos.
        </p>
      </div>
    </>
  );
}
