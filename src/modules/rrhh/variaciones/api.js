import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/rrhh/variaciones';
// Calcular y guardar consultan Oracle y ejecutan un procedimiento: pueden tardar más que el resto
const LARGO = { timeout: 180_000 };

export const variacionesKeys = {
  opciones: ['rrhh', 'variaciones', 'opciones'],
  periodos: (modo, tipo) => ['rrhh', 'variaciones', 'periodos', modo, tipo],
};

export function useVariacionOpciones() {
  return useQuery({
    queryKey: variacionesKeys.opciones,
    queryFn: async () => (await api.get(`${base}/opciones`)).data.data,
    staleTime: Infinity,
  });
}

export function usePeriodos(modo, tipo) {
  return useQuery({
    queryKey: variacionesKeys.periodos(modo, tipo),
    queryFn: async () => (await api.get(`${base}/periodos`, { params: { modo, tipo } })).data.data.periodos,
    enabled: !!tipo,
    retry: false, // si falla (tabla inexistente, BD caída) no tiene sentido insistir 3 veces
  });
}

export function useEjecutarVariacion() {
  return useMutation({ mutationFn: async (body) => (await api.post(`${base}/ejecutar`, body, LARGO)).data.data });
}

export function useGuardarVariacion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post(`${base}/guardar`, body, LARGO)).data.data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rrhh', 'variaciones', 'periodos'] }),
  });
}

/** Descarga el TXT (hay que pasar por axios para enviar el token). Los errores llegan como blob JSON. */
export async function descargarTxt({ tipo, semana }) {
  try {
    const res = await api.get(`${base}/txt`, { params: { tipo, semana }, responseType: 'blob' });
    const nombre = /filename="?([^"]+)"?/.exec(res.headers['content-disposition'] || '')?.[1] || `Nomina_${semana}.txt`;
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    const blob = err.response?.data;
    if (blob instanceof Blob) {
      try {
        err.message = JSON.parse(await blob.text()).message || err.message;
      } catch {
        /* se deja el mensaje por defecto */
      }
    }
    throw err;
  }
}
