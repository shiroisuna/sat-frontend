import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

export const solicitudesKeys = {
  list: (f) => ['rrhh', 'solicitudes', 'list', f],
  filtros: ['rrhh', 'solicitudes', 'filtros'],
  detail: (n) => ['rrhh', 'solicitudes', 'detail', n],
};

export function useSolicitudes(filtros) {
  return useQuery({
    queryKey: solicitudesKeys.list(filtros),
    queryFn: async () => (await api.get('/rrhh/solicitudes', { params: filtros })).data.data,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useSolicitudFiltros() {
  return useQuery({
    queryKey: solicitudesKeys.filtros,
    queryFn: async () => (await api.get('/rrhh/solicitudes/filtros')).data.data,
    staleTime: 5 * 60_000,
  });
}

export function useSolicitud(numero) {
  return useQuery({
    queryKey: solicitudesKeys.detail(numero),
    queryFn: async () => (await api.get(`/rrhh/solicitudes/${numero}`)).data.data,
    enabled: !!numero,
  });
}

export function useResponderSolicitud(numero) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`/rrhh/solicitudes/${numero}/respuesta`, body)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(solicitudesKeys.detail(numero), data);
      qc.invalidateQueries({ queryKey: ['rrhh', 'solicitudes', 'list'] });
    },
  });
}
