import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Loader2, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useGuardarAcceso } from './api';

/** Edita a qué módulos del SAT accede un usuario. `u` es la fila del listado; `catalogo` los módulos disponibles. */
export default function AccesoDrawer({ u, catalogo, onClose }) {
  const guardar = useGuardarAcceso();
  const [admin, setAdmin] = useState(false);
  const [modulos, setModulos] = useState([]);

  useEffect(() => {
    if (!u) return;
    setAdmin(u.admin);
    setModulos(u.modulos);
    guardar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [u]);

  const alternar = (k) => setModulos((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const sinCambios = !!u && admin === u.admin && modulos.length === u.modulos.length && modulos.every((m) => u.modulos.includes(m));

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (sinCambios || guardar.isPending) return;
    guardar.mutate(
      { login: u.login, admin, modulos: admin ? [] : modulos },
      {
        onSuccess: () => {
          toast.success('Acceso actualizado. Lo verá al recargar el SAT.');
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <Drawer
      open={!!u}
      onClose={onClose}
      title="Acceso al SAT"
      subtitle={u && `${u.nombre} · ${u.login}`}
      footer={
        <button type="submit" form="form-acceso" disabled={sinCambios || guardar.isPending} className="btn-primary w-full py-3">
          {guardar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar acceso
        </button>
      }
    >
      <form id="form-acceso" onSubmit={onSubmit} className="space-y-5">
        <label className={clsx('flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition', admin ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line hover:border-brand-300')}>
          <input type="checkbox" className="mt-1 size-4 accent-brand-600" checked={admin} onChange={(e) => setAdmin(e.target.checked)} />
          <span>
            <span className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4" /> Administrador</span>
            <span className="mt-1 block text-xs text-muted">Ve todos los módulos y puede gestionar usuarios y accesos.</span>
          </span>
        </label>
        {u?.adminEnv && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            Es administrador por la configuración del servidor (<code>SAT_ADMINS</code>): seguirá siéndolo aunque lo quites aquí. Para quitárselo hay que editar el archivo <code>.env</code> del backend.
          </p>
        )}

        <fieldset disabled={admin} className={clsx('space-y-2', admin && 'opacity-50')}>
          <legend className="mb-2 text-sm font-semibold">Módulos</legend>
          {catalogo.map((m) => (
            <label key={m.key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm transition hover:border-brand-300">
              <input type="checkbox" className="size-4 accent-brand-600" checked={admin || modulos.includes(m.key)} onChange={() => alternar(m.key)} />
              <span className="font-medium">{m.nombre}</span>
            </label>
          ))}
        </fieldset>
        <p className="text-xs text-muted">
          Los módulos que aún no están construidos aparecerán en el menú cuando se publiquen. Si no marcas ninguno, la persona puede abrir el SAT pero no ve módulos.
        </p>
      </form>
    </Drawer>
  );
}
