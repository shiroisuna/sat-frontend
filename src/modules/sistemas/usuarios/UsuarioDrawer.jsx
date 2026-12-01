import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Eye, EyeOff, Loader2, RotateCcw, Save, ShieldCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useAuth } from '../../../context/AuthContext';
import { Campo } from '../equipos/comunes';
import { useCambiarEstado, useCrearUsuario, useEditarCuenta, useGuardarAcceso } from './api';

const LOGIN_OK = /^[A-Za-z0-9._@-]{1,20}$/;
const claveOk = (c) => c.length >= 4 && c.length <= 10 && c === c.trim();

/**
 * Crear (u = null) o editar un usuario: datos de la cuenta, acceso a módulos y desactivación.
 * Clave, nombre y estado solo se cambian en cuentas propias del SAT; la cuenta de otro sistema solo admite cambiar su acceso.
 */
export default function UsuarioDrawer({ abierto, u: uProp, catalogo, onClose }) {
  const { user } = useAuth();
  // El panel dibuja su contenido aunque esté cerrado: se conserva el último usuario para que no cambie mientras se desliza al cerrar
  const ultimo = useRef(null);
  if (uProp) ultimo.current = uProp;
  const u = abierto ? uProp : ultimo.current;
  const crear = useCrearUsuario();
  const editarCuenta = useEditarCuenta();
  const guardarAcceso = useGuardarAcceso();
  const estado = useCambiarEstado();

  const nuevo = !u;
  const inactivo = !!u && !u.activo;
  const [login, setLogin] = useState('');
  const [nombre, setNombre] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [modulos, setModulos] = useState([]);
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setLogin(uProp?.login || '');
    setNombre(uProp?.nombre || '');
    setClave('');
    setVerClave(false);
    setAdmin(uProp?.admin || false);
    setModulos(uProp?.modulos || []);
    setConfirmando(false);
    setGuardando(false);
  }, [abierto, uProp]);

  const alternar = (k) => setModulos((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const propio = !!u && u.login.toLowerCase() === (user?.usuario || '').toLowerCase();

  const accesoCambia = !!u && (admin !== u.admin || modulos.length !== u.modulos.length || !modulos.every((m) => u.modulos.includes(m)));
  const cuentaCambia = !!u && u.esSat && (nombre.trim() !== u.nombre || clave !== '');
  const valido = nuevo
    ? LOGIN_OK.test(login.trim()) && nombre.trim().length >= 2 && claveOk(clave)
    : (cuentaCambia || accesoCambia) && (clave === '' || claveOk(clave)) && (!u?.esSat || nombre.trim().length >= 2);

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!valido || guardando) return;
    setGuardando(true);
    try {
      if (nuevo) {
        await crear.mutateAsync({ login: login.trim(), nombre: nombre.trim(), clave, admin, modulos: admin ? [] : modulos });
        toast.success('Usuario creado');
      } else {
        if (cuentaCambia) await editarCuenta.mutateAsync({ login: u.login, nombre: nombre.trim() !== u.nombre ? nombre.trim() : undefined, clave: clave || undefined });
        if (accesoCambia) await guardarAcceso.mutateAsync({ login: u.login, admin, modulos: admin ? [] : modulos });
        toast.success(accesoCambia ? 'Guardado. El acceso lo verá al recargar el SAT.' : 'Guardado');
      }
      onClose();
    } catch (err) {
      toast.error(err.message);
      setGuardando(false);
    }
  };

  const cambiarEstado = (activo) =>
    estado.mutate(
      { login: u.login, activo },
      {
        onSuccess: () => {
          toast.success(activo ? 'Usuario reactivado. Asígnale sus módulos.' : 'Usuario desactivado');
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );

  const footer = inactivo ? (
    <button type="button" onClick={() => cambiarEstado(true)} disabled={estado.isPending} className="btn-primary w-full py-3">
      {estado.isPending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} Reactivar usuario
    </button>
  ) : (
    <button type="submit" form="form-usuario" disabled={!valido || guardando} className="btn-primary w-full py-3">
      {guardando ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {nuevo ? 'Crear usuario' : 'Guardar cambios'}
    </button>
  );

  return (
    <Drawer open={abierto} onClose={onClose} title={nuevo ? 'Nuevo usuario' : inactivo ? 'Usuario inactivo' : 'Editar usuario'} subtitle={u && `${u.nombre} · ${u.login}`} footer={footer}>
      {inactivo ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Esta cuenta está desactivada: no puede entrar al SAT. Al reactivarla recupera su cuenta, pero sin módulos; después podrás asignárselos.
        </p>
      ) : (
        <form id="form-usuario" onSubmit={onSubmit} className="space-y-6">
          <section className="space-y-4">
            <h3 className="text-sm font-semibold">Cuenta</h3>
            {nuevo ? (
              <Campo label="Usuario (para iniciar sesión)">
                <input className="input font-mono" value={login} onChange={(e) => setLogin(e.target.value.replace(/\s/g, ''))} maxLength={20} autoComplete="off" required />
                {login && !LOGIN_OK.test(login) && <p className="mt-1 text-xs text-red-600">Solo letras, números, punto, guion y guion bajo.</p>}
              </Campo>
            ) : (
              <p className="text-sm text-muted">Usuario: <span className="font-mono text-ink">{u.login}</span> <span className="text-xs">(no se puede cambiar)</span></p>
            )}

            {!nuevo && !u.esSat ? (
              <p className="rounded-xl bg-surface p-3 text-xs text-muted">
                Su cuenta pertenece a otro sistema: el nombre, la clave y el estado se cambian allá. Aquí solo puedes gestionar su acceso al SAT.
              </p>
            ) : (
              <>
                <Campo label="Nombre completo">
                  <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={200} required />
                </Campo>
                <Campo label={nuevo ? 'Clave' : 'Nueva clave'}>
                  <div className="relative">
                    <input
                      className="input pr-10 font-mono"
                      type={verClave ? 'text' : 'password'}
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      maxLength={10}
                      autoComplete="new-password"
                      placeholder={nuevo ? '4 a 10 caracteres' : 'Déjala vacía para no cambiarla'}
                      required={nuevo}
                    />
                    <button type="button" onClick={() => setVerClave((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink" aria-label={verClave ? 'Ocultar clave' : 'Mostrar clave'}>
                      {verClave ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {clave && !claveOk(clave) && <p className="mt-1 text-xs text-red-600">De 4 a 10 caracteres, sin espacios al inicio ni al final.</p>}
                </Campo>
              </>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Acceso al SAT</h3>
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
              <legend className="mb-2 text-xs font-semibold text-muted">Módulos</legend>
              {catalogo.map((m) => (
                <label key={m.key} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm transition hover:border-brand-300">
                  <input type="checkbox" className="size-4 accent-brand-600" checked={admin || modulos.includes(m.key)} onChange={() => alternar(m.key)} />
                  <span className="font-medium">{m.nombre}</span>
                </label>
              ))}
            </fieldset>
            <p className="text-xs text-muted">Los módulos aún no construidos aparecerán en el menú cuando se publiquen. Sin módulos, la persona entra al SAT pero no ve nada.</p>
          </section>

          {!nuevo && u.esSat && !propio && (
            <section className="rounded-xl border border-red-200 p-4">
              <h3 className="text-sm font-semibold text-red-700">Desactivar usuario</h3>
              <p className="mt-1 text-xs text-muted">No se borra nada: la cuenta queda inactiva (no puede entrar) y pierde sus módulos. Se puede reactivar desde la pestaña Inactivos.</p>
              {confirmando ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => cambiarEstado(false)} disabled={estado.isPending} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60">
                    {estado.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <UserX className="size-3.5" />} Sí, desactivar
                  </button>
                  <button type="button" onClick={() => setConfirmando(false)} className="btn-ghost px-3 py-1.5 text-xs">Cancelar</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmando(true)} className="btn-ghost mt-3 px-3 py-1.5 text-xs text-red-700"><UserX className="size-3.5" /> Desactivar…</button>
              )}
            </section>
          )}
        </form>
      )}
    </Drawer>
  );
}
