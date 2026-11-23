import { useState } from 'react';
import clsx from 'clsx';
import { Building2, CalendarCheck, CalendarDays, Check, Loader2, Plus, Rocket, User } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { ProgressBar, Skeleton, StatusBadge } from '../../../components/ui';
import { capitalizar, fmtFecha } from '../../../lib/format';
import { useDesarrollo, useRegistrarAvance } from './api';

const CORTO = { implementacion: 'Implantar', produccion: 'Productivo' };

const hoyISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/**
 * Reemplaza soporte_desarollo_det.aspx: datos del desarrollo, fases (stepper),
 * registro de avance y bitácora, en un solo panel.
 */
export default function DesarrolloDrawer({ id, onClose, fases = [] }) {
  const { data, isLoading } = useDesarrollo(id);
  const d = data?.desarrollo;

  return (
    <Drawer
      open={!!id}
      onClose={onClose}
      title={id ? `Desarrollo #${id}` : ''}
      subtitle={d && <span className="flex items-center gap-2"><StatusBadge status={d.grupo} /> {d.faseLabel}</span>}
    >
      {isLoading || !d ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Desarrollo solicitado</p>
            <p className="mt-1 font-medium">{d.descripcion || '(sin descripción)'}</p>
            {d.detalle && <p className="mt-2 text-sm text-muted">{d.detalle}</p>}
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Dato icon={User} label="Solicitante" value={d.solicitante || '—'} />
            <Dato icon={Building2} label="Departamento" value={capitalizar(d.departamento) || '—'} />
            <Dato icon={CalendarDays} label="Solicitado" value={fmtFecha(d.fechaSolicitud)} />
            <Dato icon={CalendarCheck} label="Aprobado" value={fmtFecha(d.fechaAprobado)} />
            <Dato icon={CalendarDays} label="Entrega" value={fmtFecha(d.fechaEntrega)} />
            <Dato icon={Rocket} label="En productivo" value={fmtFecha(d.fechaProduccion)} />
          </dl>

          {/* Avance por fases */}
          <div className="rounded-2xl border border-line p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-semibold">Avance</p>
              <p className="text-2xl font-bold tabular-nums text-brand-700">{d.avance}%</p>
            </div>
            <ProgressBar value={d.avance} className="mt-2 h-2.5" />
            <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {fases.map((f) => {
                const hecha = data.fasesRegistradas.includes(f.key);
                const actual = d.faseKey === f.key;
                return (
                  <li key={f.key} className="text-center">
                    <span
                      className={clsx(
                        'mx-auto grid size-8 place-items-center rounded-full text-xs font-bold',
                        hecha ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
                        actual && 'ring-4 ring-brand-100'
                      )}
                    >
                      {hecha ? <Check className="size-4" /> : f.peso ? `${f.peso}` : '★'}
                    </span>
                    <p className={clsx('mt-1 text-[11px] leading-tight', hecha ? 'font-semibold text-ink' : 'text-muted')} title={f.label}>{CORTO[f.key] || f.label}</p>
                  </li>
                );
              })}
            </ol>
          </div>

          {d.grupo !== 'produccion' && <FormAvance key={d.id} id={d.id} fases={fases} registradas={data.fasesRegistradas} />}

          <div>
            <h3 className="mb-3 text-sm font-semibold">Bitácora</h3>
            {data.bitacora.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Aún no hay avances registrados.</p>
            ) : (
              <ol className="relative space-y-4 border-l-2 border-brand-100 pl-5">
                {[...data.bitacora].reverse().map((b, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[27px] top-1 size-4 rounded-full bg-brand-500 ring-4 ring-white" />
                    <p className="text-sm">
                      <span className="font-semibold">{b.faseLabel}</span>
                      {b.avance > 0 && <span className="ml-1.5 text-xs text-brand-700">+{b.avance}%</span>}
                    </p>
                    {b.detalle && <p className="mt-0.5 text-sm text-muted">{b.detalle}</p>}
                    <p className="mt-0.5 text-xs text-muted">{fmtFecha(b.fecha)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}

function FormAvance({ id, fases, registradas }) {
  const registrar = useRegistrarAvance(id);
  // Sugiere la primera fase que aún no tiene registro
  const sugerida = fases.find((f) => !registradas.includes(f.key))?.key || fases[0]?.key || '';
  const [form, setForm] = useState({ fase: sugerida, fecha: hoyISO(), observacion: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const faseSel = fases.find((f) => f.key === form.fase);
  const repetida = registradas.includes(form.fase);

  const onSubmit = (e) => {
    e.preventDefault();
    registrar.mutate(form, {
      onSuccess: (data) => {
        toast.success(`Avance registrado · ${data.desarrollo.avance}%`);
        setForm((f) => ({ ...f, observacion: '' }));
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
      <h3 className="text-sm font-semibold">Registrar avance</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Fase</label>
          <select className="input" value={form.fase} onChange={set('fase')}>
            {fases.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}{registradas.includes(f.key) ? ' ✓' : f.peso ? ` (+${f.peso}%)` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Fecha</label>
          <input type="date" className="input" value={form.fecha} max={hoyISO()} onChange={set('fecha')} required />
        </div>
      </div>
      <div>
        <label className="label">Observación</label>
        <textarea className="input min-h-20 resize-y" value={form.observacion} onChange={set('observacion')} maxLength={300} placeholder="¿Qué se hizo en esta fase?" required />
        <p className="mt-1 flex justify-between text-xs text-muted">
          <span>{repetida ? 'Fase ya registrada: se agrega la observación sin sumar avance.' : faseSel?.peso ? `Suma ${faseSel.peso}% al avance.` : 'Marca el desarrollo como en productivo (100%).'}</span>
          <span>{form.observacion.length}/300</span>
        </p>
      </div>
      <button type="submit" disabled={registrar.isPending} className="btn-primary w-full">
        {registrar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
        Agregar avance
      </button>
    </form>
  );
}

function Dato({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" /> {label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
