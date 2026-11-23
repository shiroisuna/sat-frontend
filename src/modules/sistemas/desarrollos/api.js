import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { sistemasKeys } from '../api';

export const desarrollosKeys = {
  all: ['sistemas', 'desarrollos'],
  list: (f) => ['sistemas', 'desarrollos', 'list', f],
  filtros: ['sistemas', 'desarrollos', 'filtros'],
  detail: (id) => ['sistemas', 'desarrollos', 'detail', id],
};

const fetchList = async (f) => (await api.get('/sistemas/desarrollos', { params: f })).data.data;

export function useDesarrollos(filtros) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: desarrollosKeys.list(filtros),
    queryFn: () => fetchList(filtros),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  const totalPages = query.data?.totalPages;
  useEffect(() => {
    if (!totalPages || filtros.page >= totalPages) return;
    const next = { ...filtros, page: filtros.page + 1 };
    qc.prefetchQuery({ queryKey: desarrollosKeys.list(next), queryFn: () => fetchList(next), staleTime: 30_000 });
  }, [qc, filtros, totalPages]);
  return query;
}

export function useDesarrolloFiltros() {
  return useQuery({
    queryKey: desarrollosKeys.filtros,
    queryFn: async () => (await api.get('/sistemas/desarrollos/filtros')).data.data,
    staleTime: 5 * 60_000,
  });
}

export function useDesarrollo(id) {
  return useQuery({
    queryKey: desarrollosKeys.detail(id),
    queryFn: async () => (await api.get(`/sistemas/desarrollos/${id}`)).data.data,
    enabled: !!id,
  });
}

export function useRegistrarAvance(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`/sistemas/desarrollos/${id}/avances`, body)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(desarrollosKeys.detail(id), data);
      qc.invalidateQueries({ queryKey: [...desarrollosKeys.all, 'list'] });
      qc.invalidateQueries({ queryKey: sistemasKeys.resumen });
    },
  });
}
