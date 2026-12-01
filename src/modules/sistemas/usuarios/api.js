import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/sistemas/usuarios';
const KEY = ['sistemas', 'usuarios'];
const ruta = (login) => `${base}/${encodeURIComponent(login)}`;

export function useUsuarios(filtros) {
  return useQuery({
    queryKey: [...KEY, filtros],
    queryFn: async () => (await api.get(base, { params: filtros })).data.data,
    placeholderData: keepPreviousData,
  });
}

function useMutacion(fn) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) });
}

/** Cuenta nueva del SAT con su acceso: { login, nombre, clave, admin, modulos[] } */
export const useCrearUsuario = () => useMutacion(async (body) => (await api.post(base, body)).data.data);
/** Nombre y/o clave de la cuenta: { login, nombre?, clave? } (la clave nunca vuelve del servidor) */
export const useEditarCuenta = () => useMutacion(async ({ login, ...body }) => (await api.put(ruta(login), body)).data.data);
/** Reemplaza el acceso: { login, admin, modulos[] } */
export const useGuardarAcceso = () => useMutacion(async ({ login, admin, modulos }) => (await api.put(`${ruta(login)}/acceso`, { admin, modulos })).data.data);
/** Desactivar / reactivar: { login, activo } */
export const useCambiarEstado = () => useMutacion(async ({ login, activo }) => (await api.put(`${ruta(login)}/estado`, { activo })).data.data);
