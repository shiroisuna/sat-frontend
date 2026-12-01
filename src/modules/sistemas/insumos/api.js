import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

export const insumosKeys = {
  list: (f) => ['sistemas', 'insumos', 'list', f],
  filtros: ['sistemas', 'insumos', 'filtros'],
  detail: (id) => ['sistemas', 'insumos', 'detail', id],
};

const fetchList = async (f) => (await api.get('/sistemas/insumos/solicitudes', { params: f })).data.data;

export function useSolicitudesInsumos(filtros) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: insumosKeys.list(filtros),
    queryFn: () => fetchList(filtros),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  const totalPages = query.data?.totalPages;
  useEffect(() => {
    if (!totalPages || filtros.page >= totalPages) return;
    const next = { ...filtros, page: filtros.page + 1 };
    qc.prefetchQuery({ queryKey: insumosKeys.list(next), queryFn: () => fetchList(next), staleTime: 30_000 });
  }, [qc, filtros, totalPages]);
  return query;
}

export function useInsumosFiltros() {
  return useQuery({
    queryKey: insumosKeys.filtros,
    queryFn: async () => (await api.get('/sistemas/insumos/solicitudes/filtros')).data.data,
    staleTime: 5 * 60_000,
  });
}

export function useSolicitudInsumo(id) {
  return useQuery({
    queryKey: insumosKeys.detail(id),
    queryFn: async () => (await api.get(`/sistemas/insumos/solicitudes/${id}`)).data.data,
    enabled: !!id,
  });
}

export function useProductosParaSolicitud(id, enabled) {
  return useQuery({
    queryKey: ['sistemas', 'insumos', 'productos', id],
    queryFn: async () => (await api.get(`/sistemas/insumos/solicitudes/${id}/productos`)).data.data,
    enabled: !!id && enabled,
  });
}

export function useProcesarSolicitud(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`/sistemas/insumos/solicitudes/${id}/procesar`, body)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(insumosKeys.detail(id), data);
      qc.invalidateQueries({ queryKey: ['sistemas', 'insumos'] });
      qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
    },
  });
}

export function useInventarioInsumos() {
  return useQuery({
    queryKey: ['sistemas', 'insumos', 'inventario'],
    queryFn: async () => (await api.get('/sistemas/insumos/inventario')).data.data,
  });
}

/** Registra lo que llegó (suma al stock o crea el producto) y refresca inventario, filtros y dashboard */
export function useRegistrarEntradaInsumos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post('/sistemas/insumos/inventario/entradas', body)).data.data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sistemas', 'insumos'] });
      qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
    },
  });
}

export function useEntradasInsumos() {
  return useQuery({
    queryKey: ['sistemas', 'insumos', 'entradas'],
    queryFn: async () => (await api.get('/sistemas/insumos/inventario/entradas')).data.data.items,
  });
}

/** Proveedor por RIF (tabla proveedores del SAT anterior). Lanza error si no existe. */
export const buscarProveedor = async (rif) => (await api.get(`/sistemas/insumos/proveedores/${encodeURIComponent(rif.trim())}`)).data.data;
