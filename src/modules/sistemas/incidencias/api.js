import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/sistemas/incidencias';
export const incKeys = { all: ['sistemas', 'incidencias'], lista: (f) => ['sistemas', 'incidencias', 'lista', f] };

export function useIncidencias(filtros) {
  return useQuery({
    queryKey: incKeys.lista(filtros),
    queryFn: async () => (await api.get(base, { params: filtros })).data.data,
    placeholderData: keepPreviousData,
  });
}

function useMutacion(fn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: incKeys.all });
      qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
    },
  });
}

export const useCrearIncidencia = () => useMutacion(async (body) => (await api.post(base, body)).data.data);
/** Edita, cierra (estado concluido + tiempo) o reabre: la fila se identifica por sus valores originales */
export const useEditarIncidencia = () => useMutacion(async (body) => (await api.put(base, body)).data.data);
