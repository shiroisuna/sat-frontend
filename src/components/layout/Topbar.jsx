import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LayoutGrid, LogOut, Menu, PanelLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ mod, onToggleSidebar, onOpenMobile }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const initials = (user?.nombre || user?.usuario || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const f = new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' });
  const fecha = f.charAt(0).toUpperCase() + f.slice(1);

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white/80 px-4 backdrop-blur sm:px-6">
      <button onClick={onOpenMobile} className="btn-ghost p-2 lg:hidden" aria-label="Abrir menú">
        <Menu className="size-5" />
      </button>
      <button onClick={onToggleSidebar} className="btn-ghost hidden p-2 lg:inline-flex" aria-label="Contraer menú">
        <PanelLeft className="size-5" />
      </button>

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">Sistema de Atención al Trabajador</p>
        <p className="hidden text-xs text-muted sm:block">{fecha}</p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Link to="/" className="btn-ghost hidden px-3 sm:inline-flex" title="Cambiar de módulo">
          <LayoutGrid className="size-4" /> Módulos
        </Link>

        <div className="relative" ref={ref}>
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl p-1.5 pr-2 hover:bg-brand-50">
            <span className="grid size-8 place-items-center rounded-full bg-brand-200 text-xs font-bold text-brand-800">
              {initials}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-semibold">{user?.nombre}</span>
              <span className="block text-xs text-muted">{user?.departamento || mod?.name}</span>
            </span>
            <ChevronDown className="size-4 text-muted" />
          </button>

          {open && (
            <div className="card absolute right-0 top-12 z-20 w-56 p-1.5 shadow-lg">
              <div className="border-b border-line px-3 py-2">
                <p className="text-sm font-semibold">{user?.usuario}</p>
                <p className="text-xs capitalize text-muted">{user?.rol}</p>
              </div>
              <Link to="/" className="btn-ghost mt-1 w-full justify-start px-3 sm:hidden">
                <LayoutGrid className="size-4" /> Módulos
              </Link>
              <button onClick={logout} className="btn-ghost mt-1 w-full justify-start px-3 text-red-600 hover:bg-red-50">
                <LogOut className="size-4" /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
