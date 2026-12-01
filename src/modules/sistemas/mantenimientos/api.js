import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/sistemas/mantenimientos';

export const mantKeys = {
  all: ['sistemas', 'mantenimientos'],
  historial: (f) => ['sistemas', 'mantenimientos', 'historial', f],
  pendientes: (f) => ['sistemas', 'mantenimientos', 'pendientes', f],
  resumen: (dias) => ['sistemas', 'mantenimientos', 'resumen', dias],
  catalogo: ['sistemas', 'mantenimientos', 'catalogo'],
  buscar: (q) => ['sistemas', 'mantenimientos', 'buscar', q],
};

export function useHistorial(filtros, { enabled = true } = {}) {
  return useQuery({
    queryKey: mantKeys.historial(filtros),
    queryFn: async () => (await api.get(base, { params: filtros })).data.data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function usePendientes(filtros, { enabled = true } = {}) {
  return useQuery({
    queryKey: mantKeys.pendientes(filtros),
    queryFn: async () => (await api.get(`${base}/pendientes`, { params: filtros })).data.data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useResumenMant(dias) {
  return useQuery({
    queryKey: mantKeys.resumen(dias),
    queryFn: async () => (await api.get(`${base}/resumen`, { params: { dias } })).data.data,
    placeholderData: keepPreviousData,
  });
}

/** Tipos, actividades sugeridas y límite de texto (viven en el backend para tener una sola fuente) */
export function useCatalogoMant() {
  return useQuery({ queryKey: mantKeys.catalogo, queryFn: async () => (await api.get(`${base}/catalogo`)).data.data, staleTime: Infinity });
}

/** Buscador de equipos del formulario de carga: reutiliza el listado de equipos */
export function useBuscarEquipos(q) {
  return useQuery({
    queryKey: mantKeys.buscar(q),
    queryFn: async () => (await api.get('/sistemas/equipos', { params: { q, page: 1, pageSize: 8, sort: 'serial', dir: 'asc' } })).data.data.items,
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

/** Tras registrar: refresca mantenimientos, equipos (fecha del último mantenimiento y bitácora) y el dashboard */
export function useRegistrarMantenimiento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(base, body)).data.data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: mantKeys.all });
      qc.invalidateQueries({ queryKey: ['sistemas', 'equipos'] });
      qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
    },
  });
}

/** Edita un mantenimiento ya registrado (se identifica por sus valores originales) */
export function useEditarMantenimiento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.put(base, body)).data.data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: mantKeys.all });
      qc.invalidateQueries({ queryKey: ['sistemas', 'equipos'] });
      qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
    },
  });
}
