import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';

const base = '/rrhh/nomina';

export const nominaKeys = {
  opciones: ['rrhh', 'nomina', 'opciones'],
  lista: (p) => ['rrhh', 'nomina', 'lista', p],
};

export function useNominaOpciones() {
  return useQuery({
    queryKey: nominaKeys.opciones,
    queryFn: async () => (await api.get(`${base}/opciones`)).data.data,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** `consulta` = filtros ya aplicados con "Ejecutar consulta" (null = aún no se consultó) */
export function useNomina(consulta) {
  return useQuery({
    queryKey: nominaKeys.lista(consulta),
    queryFn: async () => (await api.get(base, { params: consulta })).data.data,
    enabled: !!consulta,
    retry: false,
  });
}

const refrescar = (qc) => () => qc.invalidateQueries({ queryKey: ['rrhh', 'nomina', 'lista'] });

export function useAsignarConcepto() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (body) => (await api.post(`${base}/asignar`, body)).data.data, onSuccess: refrescar(qc) });
}

export function useActualizarHoras() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (body) => (await api.put(`${base}/horas`, body)).data.data, onSuccess: refrescar(qc) });
}

export function useEliminarConcepto() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (params) => (await api.delete(base, { params })).data.data, onSuccess: refrescar(qc) });
}

/** Descarga el TXT (hay que pasar por axios para enviar el token). Los errores llegan como blob JSON. */
export async function descargarTxtNomina({ idNomina, tipo }) {
  try {
    const res = await api.get(`${base}/txt`, { params: { idNomina, tipo: tipo || undefined }, responseType: 'blob' });
    const nombre = /filename="?([^"]+)"?/.exec(res.headers['content-disposition'] || '')?.[1] || `Nomina_${idNomina}.txt`;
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
