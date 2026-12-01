import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, Clock, Loader2, Save, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useAuth } from '../../../context/AuthContext';
import { useDebounce } from '../../../lib/useDebounce';
import { Campo, hoyISO, nombreEquipo } from '../equipos/comunes';
import { useBuscarEquipos } from '../mantenimientos/api';
import { useCrearIncidencia, useEditarIncidencia } from './api';

/** Mismo formato que el SAT anterior: "serial / nombre del equipo" (o texto libre, p. ej. "Todos") */
const textoEquipo = (e) => (e.sinSerial ? nombreEquipo(e) : `${e.serial} / ${e.marca || e.modelo || e.tipo || ''}`.trim());

/** Crea una incidencia (inc = null) o edita / cierra / reabre una existente (inc = fila del listado). */
export default function IncidenciaDrawer({ open, inc, onClose }) {
  const { user } = useAuth();
  const crear = useCrearIncidencia();
  const editar = useEditarIncidencia();
  const esEdicion = !!inc;
  const guardando = crear.isPending || editar.isPending;

  const [fecha, setFecha] = useState(hoyISO());
  const [equipo, setEquipo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [aviso, setAviso] = useState('');
  const [realizado, setRealizado] = useState('');
  const [concluido, setConcluido] = useState(false);
  const [tiempo, setTiempo] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    if (!open) return;
    setFecha(inc?.fechaDia || hoyISO());
    setEquipo(inc?.equipo?.trim() || '');
    setDescripcion(inc?.descripcion || '');
    setAviso(inc?.aviso || '');
    setRealizado(inc?.realizado || user?.nombre || '');
    setConcluido(inc?.estadoKey === 'concluido');
    setTiempo(inc?.tiempo || '');
    setBusqueda('');
    crear.reset();
    editar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, inc]);

  const q = useDebounce(busqueda.trim(), 300);
  const { data: resultados, isFetching } = useBuscarEquipos(q);

  const tiempoOk = /^\d{1,6}([.,]\d{1,2})?$/.test(tiempo.trim()) && Number(tiempo.trim().replace(',', '.')) > 0;
  const puedeGuardar = fecha && equipo.trim() && descripcion.trim().length >= 3 && realizado.trim().length >= 2 && (!concluido || tiempoOk) && !guardando;

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!puedeGuardar) return;
    const datos = { fecha, equipo: equipo.trim(), descripcion: descripcion.trim(), aviso: aviso.trim(), realizado: realizado.trim() };
    const opts = {
      onSuccess: () => {
        toast.success(esEdicion ? 'Incidencia actualizada' : 'Incidencia registrada');
        onClose();
      },
      onError: (err) => toast.error(err.message),
    };
    if (esEdicion) {
      editar.mutate(
        {
          ...datos,
          original: { fecha: inc.fechaDia, equipo: inc.equipo.trim(), descripcion: inc.descripcion.trim(), realizado: inc.realizado.trim() },
          estado: concluido ? 'concluido' : 'pendiente',
          tiempo: concluido ? tiempo.trim() : '',
        },
        opts
      );
    } else {
      crear.mutate(datos, opts);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={esEdicion ? 'Editar incidencia' : 'Registrar incidencia'}
      subtitle={esEdicion ? undefined : 'Queda como pendiente hasta que se concluya'}
      footer={
        <button type="submit" form="form-incidencia" disabled={!puedeGuardar} className="btn-primary w-full py-3">
          {guardando ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {esEdicion ? 'Guardar cambios' : 'Registrar incidencia'}
        </button>
      }
    >
      <form id="form-incidencia" onSubmit={onSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Fecha">
            <input type="date" className="input" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} required />
          </Campo>
          <Campo label="Realizado / atendido por">
            <input className="input" value={realizado} onChange={(e) => setRealizado(e.target.value)} maxLength={200} required />
          </Campo>
        </div>

        <Campo label="Equipo afectado">
          <input className="input" value={equipo} onChange={(e) => setEquipo(e.target.value)} maxLength={290} placeholder="Busca abajo un equipo o escribe, p. ej., Todos" required />
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Buscar en el inventario (serial, modelo, usuario…)" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            {isFetching && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" />}
          </div>
          {q.length >= 2 && resultados && (
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {resultados.length === 0 && <li className="px-3 py-3 text-sm text-muted">Sin resultados para “{q}”. Puedes escribir el equipo a mano.</li>}
              {resultados.map((e) => (
                <li key={e.serial}>
                  <button
                    type="button"
                    onClick={() => {
                      setEquipo(textoEquipo(e));
                      setBusqueda('');
                    }}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-brand-50"
                  >
                    <span className="block truncate font-medium">{nombreEquipo(e) || e.tipo}</span>
                    <span className="block truncate text-xs text-muted">{[e.sinSerial ? 'Sin serial' : e.serial, e.usuario, e.departamento].filter(Boolean).join(' · ')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Campo>

        <Campo label="Descripción de la incidencia">
          <textarea className="input min-h-28 resize-y" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={600} required />
          <p className="mt-1 text-right text-xs tabular-nums text-muted">{descripcion.length}/600</p>
        </Campo>

        <Campo label="Observaciones (opcional)">
          <input className="input" value={aviso} onChange={(e) => setAviso(e.target.value)} maxLength={200} />
        </Campo>

        {esEdicion && (
          <section className="space-y-3 rounded-xl border border-line p-4">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Estado">
              {[
                { v: false, label: 'Pendiente', icon: Clock },
                { v: true, label: 'Concluida', icon: CheckCircle2 },
              ].map(({ v, label, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={concluido === v}
                  onClick={() => setConcluido(v)}
                  className={clsx('flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition', concluido === v ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line hover:border-brand-300')}
                >
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
            {concluido && (
              <Campo label="Tiempo de solución (horas)">
                <input className="input" inputMode="decimal" value={tiempo} onChange={(e) => setTiempo(e.target.value)} placeholder="Ej. 8 o 1.5" maxLength={9} />
                {tiempo && !tiempoOk && <p className="mt-1 text-xs text-red-600">Usa un número mayor que 0 (ej. 8 o 1.5).</p>}
              </Campo>
            )}
            {!concluido && inc?.estadoKey === 'concluido' && <p className="text-xs text-muted">Al guardar, la incidencia se reabre y se borra su tiempo de solución.</p>}
          </section>
        )}
      </form>
    </Drawer>
  );
}
