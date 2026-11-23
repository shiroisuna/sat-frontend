import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from './useDebounce';

/**
 * Filtros de listado guardados en la URL (compartibles y con "atrás" del navegador).
 *  - defaults: valores por defecto (no se escriben en la URL)
 *  - numericos: claves que se devuelven como número (page, pageSize)
 * Devuelve filtros memorizados, update(), búsqueda con debounce, id seleccionado y helpers.
 */
export function useUrlFilters(defaults, { numericos = ['page', 'pageSize'] } = {}) {
  const [params, setParams] = useSearchParams();
  const get = useCallback((k) => params.get(k) ?? defaults[k] ?? '', [params, defaults]);

  const update = useCallback(
    (changes, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) =>
            v === '' || v === null || v === undefined || String(v) === String(defaults[k] ?? '') ? next.delete(k) : next.set(k, String(v))
          );
          if (resetPage && !('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setParams, defaults]
  );

  // Búsqueda libre: el input responde al instante, la URL/consulta tras 350 ms
  const [busqueda, setBusqueda] = useState(params.get('q') ?? '');
  const q = useDebounce(busqueda.trim(), 350);
  useEffect(() => {
    if (q !== (params.get('q') ?? '')) update({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const key = params.toString();
  const filtros = useMemo(() => {
    const f = {};
    Object.keys(defaults).forEach((k) => {
      f[k] = numericos.includes(k) ? Number(get(k)) : get(k);
    });
    return f;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const selectedId = params.get('id') ? Number(params.get('id')) : null;
  const abrir = useCallback((id) => update({ id }, false), [update]);
  const cerrar = useCallback(() => update({ id: '' }, false), [update]);

  const ordenar = useCallback(
    (col) => update({ sort: col, dir: filtros.sort === col && filtros.dir === 'desc' ? 'asc' : 'desc' }, false),
    [update, filtros.sort, filtros.dir]
  );

  /** Limpia las claves indicadas (y la búsqueda) */
  const limpiar = useCallback(
    (claves) => {
      setBusqueda('');
      update(Object.fromEntries(claves.map((k) => [k, ''])));
    },
    [update]
  );

  return { filtros, update, busqueda, setBusqueda, selectedId, abrir, cerrar, ordenar, limpiar, params };
}
