import { useState } from 'react';
import clsx from 'clsx';
import { Pencil, Plus, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { BarraCarga, ListaCargando, ListaVacia, SearchInput, TabsConteo } from '../../../components/ui/ListParts';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { useUsuarios } from './api';
import UsuarioDrawer from './UsuarioDrawer';

const DEFAULTS = { acceso: 'con', q: '', page: '1', pageSize: '20' };
const TABS = [
  { key: 'con', label: 'Con acceso', conteo: 'con' },
  { key: 'sin', label: 'Sin acceso', conteo: 'sin' },
  { key: 'inactivos', label: 'Inactivos', conteo: 'inactivos' },
  { key: 'todos', label: 'Todos', conteo: 'todos' },
];

function Accesos({ u, catalogo }) {
  if (!u.activo) return <span className="text-xs font-semibold text-red-700">Inactivo</span>;
  const nombre = (k) => catalogo?.find((m) => m.key === k)?.nombre || k;
  if (u.admin) {
    return <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800"><ShieldCheck className="size-3" /> Administrador</span>;
  }
  if (!u.modulos.length) {
    return <span className={clsx('text-xs', u.esSat ? 'font-semibold text-amber-700' : 'text-muted')}>{u.esSat ? 'Entra, pero sin módulos' : 'Sin acceso'}</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {u.modulos.map((k) => <span key={k} className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold">{nombre(k)}</span>)}
    </span>
  );
}

/** Usuarios y accesos: quién entra al SAT y a qué módulos (solo administradores) */
export default function UsuariosPage() {
  const { filtros, update, busqueda, setBusqueda } = useUrlFilters(DEFAULTS, { numericos: ['page', 'pageSize'] });
  const { data, isLoading, isFetching, isError, error } = useUsuarios({ acceso: filtros.acceso, q: filtros.q, page: filtros.page, pageSize: filtros.pageSize });
  const [editando, setEditando] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const cerrar = () => {
    setEditando(null);
    setNuevo(false);
  };

  return (
    <>
      <PageHeader
        title="Usuarios y accesos"
        subtitle="Quién entra al SAT y a qué módulos. Crea usuarios, cambia claves o desactívalos."
        actions={<button onClick={() => setNuevo(true)} className="btn-primary"><Plus className="size-4" /> Nuevo usuario</button>}
      />

      <section className="card overflow-hidden">
        <TabsConteo tabs={TABS} activo={filtros.acceso} conteos={data?.conteos} onChange={(acceso) => update({ acceso })} />
        <div className="border-b border-line p-4">
          <SearchInput value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o usuario…" />
        </div>

        <BarraCarga activa={isFetching && !isLoading} />
        {isError && <p className="p-6 text-sm text-red-600">{error.message}</p>}

        {isLoading || !data ? (
          isError ? null : <ListaCargando />
        ) : data.items.length === 0 ? (
          <ListaVacia titulo="Sin usuarios" texto={filtros.acceso === 'sin' ? 'Todos los usuarios activos ya tienen acceso.' : filtros.acceso === 'inactivos' ? 'No hay usuarios desactivados.' : 'No hay usuarios con estos filtros.'} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Acceso al SAT</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u.login} onClick={() => setEditando(u)} className="cursor-pointer border-t border-line transition hover:bg-brand-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium">{u.nombre}</p>
                        <p className="font-mono text-xs text-muted">{u.login}</p>
                      </td>
                      <td className="px-4 py-3"><Accesos u={u} catalogo={data.catalogo} /></td>
                      <td className="pr-3 text-right"><Pencil className="size-4 text-muted" aria-hidden /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((u) => (
                <li key={u.login}>
                  <button onClick={() => setEditando(u)} className="block w-full space-y-1.5 px-4 py-3 text-left active:bg-brand-50">
                    <span className="block text-sm font-medium">{u.nombre}</span>
                    <span className="block font-mono text-xs text-muted">{u.login}</span>
                    <Accesos u={u} catalogo={data.catalogo} />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={data.pageSize} onPage={(page) => update({ page }, false)} onPageSize={(pageSize) => update({ pageSize })} />
          </>
        )}
      </section>

      <UsuarioDrawer abierto={nuevo || !!editando} u={editando} catalogo={data?.catalogo ?? []} onClose={cerrar} />
    </>
  );
}
