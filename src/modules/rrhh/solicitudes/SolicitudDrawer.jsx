import { useState } from 'react';
import { Building2, CalendarDays, FileText, Loader2, MessageSquareReply, Send, Tag, User } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { Skeleton } from '../../../components/ui';
import { capitalizar, fmtFecha, fmtFechaHora } from '../../../lib/format';
import { useResponderSolicitud, useSolicitud } from './api';
import { Estado } from './comunes';

/**
 * Reemplaza el "Ver" de trabsat_rrhh.aspx (sstrabrh.aspx). Muestra la solicitud, permite
 * responderla (cambia el estado) y lista las respuestas anteriores.
 */
export default function SolicitudDrawer({ numero, onClose }) {
  const { data, isLoading, isError, error } = useSolicitud(numero);
  const s = data?.solicitud;

  return (
    <Drawer
      open={!!numero}
      onClose={onClose}
      title={numero ? `Solicitud #${numero}` : ''}
      subtitle={s && <span className="flex items-center gap-2"><Estado s={s} /> {s.tipo}</span>}
    >
      {isError ? (
        <p className="text-sm text-red-600">{error.message}</p>
      ) : isLoading || !s ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Observación del trabajador</p>
            <p className="mt-1 whitespace-pre-line text-sm">{s.observacion || '(sin observación)'}</p>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <Dato icon={User} label="Trabajador" value={s.solicitante || '—'} />
            <Dato icon={Building2} label="Departamento" value={capitalizar(s.departamento) || '—'} />
            <Dato icon={Tag} label="Tipo de solicitud" value={s.tipo || '—'} />
            <Dato icon={CalendarDays} label="Fecha" value={fmtFecha(s.fecha)} />
          </dl>

          <FormRespuesta key={numero} numero={numero} actual={s.estadoKey} />

          {data.respuestas.length > 0 && (
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold"><MessageSquareReply className="size-4 text-muted" /> Respuestas anteriores</p>
              <ol className="mt-3 space-y-3 border-l-2 border-line pl-4">
                {data.respuestas.map((r, i) => (
                  <li key={i} className="text-sm">
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span>{fmtFechaHora(r.fecha)}</span>
                      {r.usuario && <span>· {r.usuario}</span>}
                      <Estado s={r} />
                    </p>
                    <p className="mt-1 whitespace-pre-line">{r.respuesta || '—'}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {data.otros.length > 0 && (
            <div className="rounded-2xl border border-line p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><FileText className="size-4 text-muted" /> Otros datos del registro</p>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {data.otros.map((o) => (
                  <div key={o.campo} className="min-w-0">
                    <dt className="truncate text-xs text-muted" title={o.campo}>{o.campo}</dt>
                    <dd className="break-words font-medium">{o.esFecha ? fmtFechaHora(o.valor) : String(o.valor)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      )}
    </Drawer>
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

/** Reemplaza "Respuesta a Solicitud" de sstrabrh.aspx: respuesta obligatoria + nuevo estado. */
function FormRespuesta({ numero, actual }) {
  const responder = useResponderSolicitud(numero);
  const [form, setForm] = useState({ respuesta: '', estado: actual === 'cerrado' ? 'cerrado' : 'en_proceso' });

  const onSubmit = (e) => {
    e.preventDefault();
    responder.mutate(form, {
      onSuccess: (d) => {
        toast.success(`Solicitud #${numero} · ${d.solicitud.estadoLabel}`);
        setForm((f) => ({ ...f, respuesta: '', estado: d.solicitud.estadoKey === 'cerrado' ? 'cerrado' : 'en_proceso' }));
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
      <h3 className="text-sm font-semibold">Responder solicitud</h3>
      <div>
        <label className="label">Respuesta</label>
        <textarea
          className="input min-h-20 resize-y"
          value={form.respuesta}
          onChange={(e) => setForm((f) => ({ ...f, respuesta: e.target.value }))}
          maxLength={250}
          placeholder="Respuesta para el trabajador…"
          required
        />
        <p className="mt-1 text-right text-xs text-muted">{form.respuesta.length}/250</p>
      </div>
      <div>
        <label className="label">Nuevo estado</label>
        <select className="input" value={form.estado} onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))}>
          <option value="en_proceso">En proceso</option>
          <option value="cerrado">Cerrado</option>
        </select>
        {actual === 'cerrado' && <p className="mt-1 text-xs text-muted">Esta solicitud ya está cerrada; responder de nuevo agrega otra respuesta.</p>}
      </div>
      <button type="submit" disabled={responder.isPending || !form.respuesta.trim()} className="btn-primary w-full">
        {responder.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        Guardar respuesta
      </button>
    </form>
  );
}
