import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="grid h-full place-items-center px-6 text-center">
      <div>
        <p className="text-6xl font-extrabold text-brand-200">404</p>
        <p className="mt-2 font-semibold">Página no encontrada</p>
        <Link to="/" className="btn-primary mt-6">Volver al inicio</Link>
      </div>
    </div>
  );
}
