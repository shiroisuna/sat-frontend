import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/sistemas/reportes';

/** Valores para los filtros (tipos y estados de equipo, departamentos, tipos de soporte) */
export function useOpcionesReportes() {
  return useQuery({ queryKey: ['sistemas', 'reportes', 'opciones'], queryFn: async () => (await api.get(`${base}/opciones`)).data.data, staleTime: 5 * 60_000 });
}

/** nombre: inventario | soportes | mantenimientos | incidencias | tiempos */
export function useReporte(nombre, params, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['sistemas', 'reportes', nombre, params],
    queryFn: async () => (await api.get(`${base}/${nombre}`, { params })).data.data,
    placeholderData: keepPreviousData,
    enabled,
  });
}
