import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, Clock, Loader2, Save, User, Building2, Tag, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { Skeleton, StatusBadge } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { capitalizar, fmtDuracion, fmtFechaHora, fmtRelativo } from '../../../lib/format';
import { useMarcarAtencion, useRegistrarSolucion, useSoporte } from './api';

const TIPOS_ATENCION = ['Soporte Interno', 'Soporte de Terceros', 'Compra de Repuesto'];

/**
 * Reemplaza soporte_detalle.aspx y soporte_detalle_view.aspx en un solo panel:
 * si la solicitud está procesada solo se ve la bitácora; si no, aparece el formulario.
 */
export default function SoporteDrawer({ id, onClose }) {
  const { data, isLoading } = useSoporte(id);
  const marcar = useMarcarAtencion();
  const marcadas = useRef(new Set());

  // Primera atención: se registra una sola vez, al abrir una solicitud sin atender
  const s = data?.soporte;
  useEffect(() => {
    if (s && !s.fechaAtencion && s.estadoKey !== 'procesado' && !marcadas.current.has(s.id)) {
      marcadas.current.add(s.id);
      marcar.mutate(s.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.id, s?.fechaAtencion]);

  return (
    <Drawer
      open={!!id}
      onClose={onClose}
      title={id ? `Solicitud #${id}` : ''}
      subtitle={s && <span className="flex items-center gap-2"><StatusBadge status={s.estadoKey} /> {fmtRelativo(s.fecha)}</span>}
    >
      {isLoading || !s ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Falla */}
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Falla reportada</p>
            <p className="mt-1 font-medium">{s.descripcion || '(sin descripción)'}</p>
          </div>

          {/* Datos */}
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Dato icon={User} label="Usuario" value={s.usuario || '—'} />
            <Dato icon={Building2} label="Departamento" value={capitalizar(s.departamento) || '—'} />
            <Dato icon={Tag} label="Tipo" value={s.tipo || '—'} />
            <Dato icon={CalendarDays} label="Solicitada" value={fmtFechaHora(s.fecha)} />
          </dl>

          {/* Línea de tiempos */}
          <div className="grid grid-cols-2 gap-3">
            <Metrica
              label="Primera atención"
              valor={fmtDuracion(s.horasAtencion) ?? 'Pendiente'}
              detalle={s.fechaAtencion ? fmtFechaHora(s.fechaAtencion) : null}
            />
            <Metrica
              label="Resolución"
              valor={fmtDuracion(s.horasResolucion) ?? 'Abierta'}
              detalle={s.fechaCierre ? fmtFechaHora(s.fechaCierre) : null}
              destacado={!!s.fechaCierre}
            />
          </div>

          {s.estadoKey !== 'procesado' && <FormSolucion key={s.id} soporte={s} />}

          {/* Bitácora */}
          <div>
            <h3 className="mb-3 text-sm font-semibold">Bitácora de atención</h3>
            {data.soluciones.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
                Aún no hay acciones registradas.
              </p>
            ) : (
              <ol className="relative space-y-4 border-l-2 border-brand-100 pl-5">
                {data.soluciones.map((sol, i) => (
                  <li key={i} className="relative">
                    <span
                      className={clsx(
                        'absolute -left-[27px] top-1 grid size-4 place-items-center rounded-full ring-4 ring-white',
                        sol.estadoKey === 'procesado' ? 'bg-brand-500' : 'bg-sky-400'
                      )}
                    />
                    <p className="text-sm">{sol.solucion}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {sol.tecnico}{sol.tipoAtencion && ` (${sol.tipoAtencion})`} · {fmtFechaHora(sol.fecha)} · <StatusBadge status={sol.estadoKey} />
                    </p>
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

function FormSolucion({ soporte }) {
  const { user } = useAuth();
  const registrar = useRegistrarSolucion(soporte.id);
  const [form, setForm] = useState({
    tipoAtencion: 'Soporte Interno',
    tecnico: soporte.tecnico || user?.nombre || '',
    solucion: '',
    estado: 'procesado',
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));

  const onSubmit = (e) => {
    e.preventDefault();
    registrar.mutate(form, {
      onSuccess: () => {
        toast.success(form.estado === 'procesado' ? `Solicitud #${soporte.id} procesada` : 'Avance registrado');
        setForm((f) => ({ ...f, solucion: '' }));
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
      <h3 className="text-sm font-semibold">Registrar atención</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Tipo de atención</label>
          <select className="input" value={form.tipoAtencion} onChange={set('tipoAtencion')}>
            {TIPOS_ATENCION.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Técnico / empresa</label>
          <input className="input" value={form.tecnico} onChange={set('tecnico')} maxLength={60} required />
        </div>
      </div>

      <div>
        <label className="label">Solución / avance</label>
        <textarea
          className="input min-h-24 resize-y"
          value={form.solucion}
          onChange={set('solucion')}
          maxLength={300}
          placeholder="Describe lo que se hizo…"
          required
        />
        <p className="mt-1 text-right text-xs text-muted">{form.solucion.length}/300</p>
      </div>

      {/* Estado como selector segmentado */}
      <div className="grid grid-cols-2 gap-2">
        {[
          ['en_proceso', 'Sigue en proceso', Clock],
          ['procesado', 'Cerrar solicitud', CheckCircle2],
        ].map(([key, label, Icon]) => (
          <button
            type="button"
            key={key}
            onClick={() => set('estado')(key)}
            className={clsx(
              'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
              form.estado === key ? 'border-brand-500 bg-white text-brand-800 ring-4 ring-brand-100' : 'border-line bg-white text-muted hover:text-ink'
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      <button type="submit" disabled={registrar.isPending} className="btn-primary w-full">
        {registrar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        {form.estado === 'procesado' ? 'Guardar y cerrar' : 'Guardar avance'}
      </button>
      {form.estado === 'procesado' && (
        <p className="text-center text-xs text-muted">Al cerrar se envía la encuesta de satisfacción al usuario.</p>
      )}
    </form>
  );
}

function Dato({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

function Metrica({ label, valor, detalle, destacado }) {
  return (
    <div className={clsx('rounded-xl border p-3', destacado ? 'border-brand-200 bg-brand-50' : 'border-line')}>
      <p className="text-xs text-muted">{label}</p>
      <p className={clsx('mt-0.5 text-lg font-bold', destacado && 'text-brand-700')}>{valor}</p>
      {detalle && <p className="text-xs text-muted">{detalle}</p>}
    </div>
  );
}
