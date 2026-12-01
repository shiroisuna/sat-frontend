import { StatusBadge } from '../../../components/ui';

/** Estado conocido -> insignia; texto desconocido de la BD se muestra tal cual */
export function Estado({ s }) {
  return s.estadoKey ? (
    <StatusBadge status={s.estadoKey} />
  ) : (
    <span className="inline-flex rounded-full bg-gray-50 px-2.5 py-0.5 text-xs font-semibold text-gray-700 ring-1 ring-inset ring-gray-200">{s.estadoLabel}</span>
  );
}
