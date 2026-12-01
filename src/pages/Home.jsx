import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowRight, Lock, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MODULES } from '../config/modules';

/** Reemplaza principal_sat.aspx: selector de módulos según permisos del usuario. */
export default function Home() {
  const { user, logout, canAccess } = useAuth();
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="min-h-full">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <div className="grid size-10 place-items-center rounded-xl bg-brand-700 text-[13px] font-extrabold text-brand-200">SAT</div>
          <div className="leading-tight">
            <p className="text-sm font-bold">Sistema de Atención al Trabajador</p>
            <p className="text-xs text-muted">Industrias Amapola</p>
          </div>
          <button onClick={logout} className="btn-ghost ml-auto">
            <LogOut className="size-4" /> <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-brand-600">{saludo},</p>
        <h1 className="text-3xl font-bold tracking-tight">{user?.nombre}</h1>
        <p className="mt-2 text-muted">Selecciona el módulo con el que vas a trabajar.</p>

        {user?.rol !== 'admin' && !user?.modulos?.length && (
          <div className="card mt-6 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Todavía no tienes módulos asignados en el SAT. Pídele acceso al departamento de Sistemas.
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map(({ key, name, description, icon: Icon, enabled }) => {
            const allowed = enabled && canAccess(key);
            const Card = allowed ? Link : 'div';
            return (
              <Card
                key={key}
                to={allowed ? `/${key}` : undefined}
                className={clsx(
                  'card group relative flex flex-col p-5 transition',
                  allowed ? 'hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md' : 'opacity-60'
                )}
              >
                <div
                  className={clsx(
                    'grid size-11 place-items-center rounded-xl',
                    allowed ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-500'
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <p className="mt-4 font-semibold">{name}</p>
                <p className="mt-1 text-sm text-muted">{description}</p>
                <div className="mt-4 flex items-center text-xs font-semibold">
                  {allowed ? (
                    <span className="flex items-center gap-1 text-brand-600">
                      Entrar <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted">
                      <Lock className="size-3.5" /> {enabled ? 'Sin acceso' : 'Próximamente'}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
