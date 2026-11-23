import { Suspense, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../ErrorBoundary';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { getModule } from '../../config/modules';

export default function AppLayout({ moduleKey }) {
  const mod = getModule(moduleKey);
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sat_sidebar') === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('sat_sidebar', c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  return (
    <div className="flex h-full">
      <Sidebar
        mod={mod}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar mod={mod} onToggleSidebar={toggleCollapsed} onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Suspense
              fallback={<div className="h-64 animate-pulse rounded-2xl bg-brand-50" />}
            >
              {/* key: al cambiar de opción se limpia cualquier error anterior */}
              <ErrorBoundary key={pathname}>
                <Outlet />
              </ErrorBoundary>
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
