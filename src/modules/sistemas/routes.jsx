import { lazy } from 'react';
import { Route } from 'react-router-dom';
import { ComingSoon } from '../../components/ui';
import { getModule } from '../../config/modules';

// Carga diferida: cada página se descarga solo cuando se visita
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SoportesPage = lazy(() => import('./soportes/SoportesPage'));
const DesarrollosPage = lazy(() => import('./desarrollos/DesarrollosPage'));
const SolicitudesInsumosPage = lazy(() => import('./insumos/SolicitudesInsumosPage'));
const InventarioInsumosPage = lazy(() => import('./insumos/InventarioInsumosPage'));
const EquiposPage = lazy(() => import('./equipos/EquiposPage'));

/** Opciones ya migradas: path -> componente. El resto muestra <ComingSoon/>. */
const MIGRADAS = {
  soportes: SoportesPage,
  desarrollos: DesarrollosPage,
  'insumos/solicitudes': SolicitudesInsumosPage,
  insumos: InventarioInsumosPage,
  equipos: EquiposPage,
};

const opciones = getModule('sistemas')
  .nav.flatMap((g) => g.items)
  .filter((i) => i.to);

export const sistemasRoutes = [
  <Route key="index" index element={<Dashboard />} />,
  ...opciones.map((i) => {
    const Page = MIGRADAS[i.to];
    return <Route key={i.to} path={i.to} element={Page ? <Page /> : <ComingSoon title={i.label} />} />;
  }),
];
