import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import AppLayout from './components/layout/AppLayout';
import { sistemasRoutes } from './modules/sistemas/routes';
import { rrhhRoutes } from './modules/rrhh/routes';

function Protected({ children, modulo }) {
  const { user, loading, canAccess } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (modulo && !canAccess(modulo)) return <Navigate to="/" replace />;
  return children;
}

function FullScreenLoader() {
  return (
    <div className="grid h-full place-items-center">
      <div className="size-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Protected><Home /></Protected>} />

      <Route
        path="/sistemas"
        element={<Protected modulo="sistemas"><AppLayout moduleKey="sistemas" /></Protected>}
      >
        {sistemasRoutes}
      </Route>

      <Route
        path="/rrhh"
        element={<Protected modulo="rrhh"><AppLayout moduleKey="rrhh" /></Protected>}
      >
        {rrhhRoutes}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
