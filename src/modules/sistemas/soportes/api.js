import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { sistemasKeys } from '../api';

export const soportesKeys = {
  all: ['sistemas', 'soportes'],
  list: (f) => ['sistemas', 'soportes', 'list', f],
  filtros: ['sistemas', 'soportes', 'filtros'],
  detail: (id) => ['sistemas', 'soportes', 'detail', id],
};

const fetchList = async (f) => (await api.get('/sistemas/soportes', { params: f })).data.data;

export function useSoportes(filtros) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: soportesKeys.list(filtros),
    queryFn: () => fetchList(filtros),
    placeholderData: keepPreviousData, // la tabla no parpadea al cambiar filtros/página
    refetchInterval: 60_000,
  });

  // Precarga la página siguiente para que la paginación sea instantánea
  const totalPages = query.data?.totalPages;
  useEffect(() => {
    if (!totalPages || filtros.page >= totalPages) return;
    const next = { ...filtros, page: filtros.page + 1 };
    qc.prefetchQuery({ queryKey: soportesKeys.list(next), queryFn: () => fetchList(next), staleTime: 30_000 });
  }, [qc, filtros, totalPages]);

  return query;
}

export function useSoporteFiltros() {
  return useQuery({
    queryKey: soportesKeys.filtros,
    queryFn: async () => (await api.get('/sistemas/soportes/filtros')).data.data,
    staleTime: 5 * 60_000,
  });
}

export function useSoporte(id) {
  return useQuery({
    queryKey: soportesKeys.detail(id),
    queryFn: async () => (await api.get(`/sistemas/soportes/${id}`)).data.data,
    enabled: !!id,
  });
}

export function useMarcarAtencion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => (await api.post(`/sistemas/soportes/${id}/atencion`)).data.data,
    onSuccess: ({ marcada }, id) => {
      if (marcada) {
        qc.invalidateQueries({ queryKey: soportesKeys.detail(id) });
        qc.invalidateQueries({ queryKey: [...soportesKeys.all, 'list'] });
      }
    },
  });
}

export function useRegistrarSolucion(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`/sistemas/soportes/${id}/soluciones`, body)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(soportesKeys.detail(id), data);
      qc.invalidateQueries({ queryKey: [...soportesKeys.all, 'list'] });
      qc.invalidateQueries({ queryKey: sistemasKeys.resumen });
    },
  });
}
