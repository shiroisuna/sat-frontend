import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/sistemas/equipos';
const enc = encodeURIComponent;

export const equiposKeys = {
  all: ['sistemas', 'equipos'],
  list: (f) => ['sistemas', 'equipos', 'list', f],
  filtros: ['sistemas', 'equipos', 'filtros'],
  detail: (serial) => ['sistemas', 'equipos', 'detail', serial],
};

const fetchList = async (f) => (await api.get(base, { params: f })).data.data;

export function useEquipos(filtros) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: equiposKeys.list(filtros), queryFn: () => fetchList(filtros), placeholderData: keepPreviousData });
  const totalPages = query.data?.totalPages;
  useEffect(() => {
    if (!totalPages || filtros.page >= totalPages) return;
    const next = { ...filtros, page: filtros.page + 1 };
    qc.prefetchQuery({ queryKey: equiposKeys.list(next), queryFn: () => fetchList(next), staleTime: 30_000 });
  }, [qc, filtros, totalPages]);
  return query;
}

export function useEquiposFiltros() {
  return useQuery({ queryKey: equiposKeys.filtros, queryFn: async () => (await api.get(`${base}/filtros`)).data.data, staleTime: 5 * 60_000 });
}

export function useEquipo(serial) {
  return useQuery({
    queryKey: equiposKeys.detail(serial),
    queryFn: async () => (await api.get(`${base}/${enc(serial)}`)).data.data,
    enabled: !!serial,
  });
}

export const existeSerial = async (serial) => (await api.get(`${base}/existe/${enc(serial)}`)).data.data.existe;

/** Tras cualquier escritura: refresca la ficha, listados, filtros y el dashboard */
function useRefrescar() {
  const qc = useQueryClient();
  return (serial, data) => {
    if (serial && data) qc.setQueryData(equiposKeys.detail(serial), data);
    qc.invalidateQueries({ queryKey: [...equiposKeys.all, 'list'] });
    qc.invalidateQueries({ queryKey: equiposKeys.filtros });
    qc.invalidateQueries({ queryKey: ['sistemas', 'dashboard'] });
  };
}

export function useCrearEquipo() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: async (body) => (await api.post(base, body)).data.data,
    onSuccess: (data) => refrescar(data.equipo.serial, data),
  });
}

export function useActualizarEquipo(serial) {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: async (body) => (await api.patch(`${base}/${enc(serial)}`, body)).data.data,
    onSuccess: (data) => refrescar(serial, data),
  });
}

export function useAgregarBitacora(serial) {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: async (body) => (await api.post(`${base}/${enc(serial)}/bitacora`, body)).data.data,
    onSuccess: (data) => refrescar(serial, data),
  });
}

// El escaneo puede tardar (sesión WMI remota): sin timeout corto
export function useEscanearEquipo(serial) {
  return useMutation({
    mutationFn: async (ip) => (await api.post(`${base}/${enc(serial)}/escanear`, ip ? { ip } : {}, { timeout: 120_000 })).data.data,
  });
}

export function useEscanearIp() {
  return useMutation({
    mutationFn: async (ip) => (await api.post(`${base}/escanear-ip`, { ip }, { timeout: 120_000 })).data.data,
  });
}

export function useAplicarEscaneo(serial) {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: async (cambios) => (await api.post(`${base}/${enc(serial)}/aplicar-escaneo`, { cambios })).data.data,
    onSuccess: (data) => refrescar(serial, data),
  });
}
