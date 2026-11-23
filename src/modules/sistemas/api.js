import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export const sistemasKeys = {
  resumen: ['sistemas', 'dashboard', 'resumen'],
};

export function useResumenSistemas() {
  return useQuery({
    queryKey: sistemasKeys.resumen,
    queryFn: async () => (await api.get('/sistemas/dashboard/resumen')).data.data,
    refetchInterval: 60_000, // se actualiza solo cada minuto
  });
}
