import { NavLink, Link } from 'react-router-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ mod, collapsed, mobileOpen, onCloseMobile }) {
  const { user } = useAuth();
  const grupos = mod.nav.filter((g) => !g.adminOnly || user?.rol === 'admin');
  return (
    <>
      {/* Fondo en móvil */}
      <div
        onClick={onCloseMobile}
        className={clsx(
          'fixed inset-0 z-30 bg-ink/40 backdrop-blur-sm transition lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-white transition-all duration-200 lg:static',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64',
          'w-72',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Marca */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4">
          <Link to="/" className="flex items-center gap-3" title="Volver al inicio">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-[13px] font-extrabold tracking-wide text-brand-200">
              SAT
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <p className="text-sm font-bold">{mod.name}</p>
                <p className="text-xs text-muted">Industrias Amapola</p>
              </div>
            )}
          </Link>
          <button onClick={onCloseMobile} className="btn-ghost ml-auto p-2 lg:hidden" aria-label="Cerrar menú">
            <X className="size-5" />
          </button>
        </div>

        {/* Navegación */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {grupos.map((group) => (
            <div key={group.section} className="mb-5">
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
                  {group.section}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <li key={label}>
                    <NavLink
                      to={to ? `/${mod.key}/${to}` : `/${mod.key}`}
                      end={end}
                      onClick={onCloseMobile}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) =>
                        clsx(
                          'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                          collapsed && 'lg:justify-center',
                          isActive
                            ? 'bg-brand-100 text-brand-800'
                            : 'text-muted hover:bg-brand-50 hover:text-ink'
                        )
                      }
                    >
                      <Icon className="size-[18px] shrink-0" />
                      <span className={clsx('truncate', collapsed && 'lg:hidden')}>{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
