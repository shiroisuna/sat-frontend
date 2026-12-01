import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ComingSoon } from '../../components/ui';
import { getModule } from '../../config/modules';

const SolicitudesPage = lazy(() => import('./solicitudes/SolicitudesPage'));
const NominaPage = lazy(() => import('./nomina/NominaPage'));
const VariacionSemanalPage = lazy(() => import('./variaciones/VariacionSemanalPage'));
const VariacionQuincenalPage = lazy(() => import('./variaciones/VariacionQuincenalPage'));

/** Opciones ya migradas: path -> componente. El resto muestra <ComingSoon/>. */
const MIGRADAS = {
  solicitudes: SolicitudesPage,
  'variaciones/semanal': VariacionSemanalPage,
  'variaciones/quincenal': VariacionQuincenalPage,
  nomina: NominaPage,
};

const opciones = getModule('rrhh')
  .nav.flatMap((g) => g.items)
  .filter((i) => i.to);

export const rrhhRoutes = [
  // Sin pantalla de inicio propia (el menú viejo solo tenía un banner): entra directo a solicitudes
  <Route key="index" index element={<Navigate to="solicitudes" replace />} />,
  ...opciones.map((i) => {
    const Page = MIGRADAS[i.to];
    return <Route key={i.to} path={i.to} element={Page ? <Page /> : <ComingSoon title={i.label} />} />;
  }),
];
