import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ usuario: '', clave: '' });
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(form.usuario.trim(), form.clave);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="relative hidden overflow-hidden bg-brand-800 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-32 -top-32 size-96 rounded-full bg-brand-600/40" />
        <div className="absolute -bottom-40 -left-20 size-[28rem] rounded-full bg-brand-200/10" />
        <div className="relative flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-brand-200 text-sm font-extrabold text-brand-800">SAT</div>
          <span className="text-sm font-semibold text-brand-200">Industrias Amapola</span>
        </div>
        <div className="relative mt-auto">
          <h1 className="text-4xl font-extrabold leading-tight">
            Sistema de Atención
            <br />
            al Trabajador
          </h1>
          <p className="mt-4 max-w-md text-brand-100/80">
            Solicitudes, inventario y seguimiento de cada departamento en un solo lugar.
          </p>
        </div>
        <p className="relative mt-12 text-xs text-brand-200/60">Departamento de Sistemas · ISO 9001</p>
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="grid size-11 place-items-center rounded-xl bg-brand-700 text-sm font-extrabold text-brand-200">SAT</div>
          </div>
          <h2 className="text-2xl font-bold">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-muted">Ingresa con tu usuario del SAT.</p>

          <div className="mt-8 space-y-4">
            <div>
              <label className="label" htmlFor="usuario">Usuario</label>
              <input
                id="usuario"
                className="input"
                autoComplete="username"
                autoFocus
                value={form.usuario}
                onChange={(e) => setForm({ ...form, usuario: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="clave">Clave</label>
              <div className="relative">
                <input
                  id="clave"
                  type={showPass ? 'text' : 'password'}
                  className="input pr-11"
                  autoComplete="current-password"
                  value={form.clave}
                  onChange={(e) => setForm({ ...form, clave: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
                  aria-label={showPass ? 'Ocultar clave' : 'Mostrar clave'}
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full py-3">
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
            Entrar
          </button>

          <p className="mt-10 text-center text-xs text-muted">© {new Date().getFullYear()} Departamento de Sistemas</p>
        </form>
      </div>
    </div>
  );
}
