import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Loader2, Save, ShieldCheck, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { Campo, hoyISO, nombreEquipo, serialVisible } from '../equipos/comunes';
import { useCatalogoMant, useEditarMantenimiento } from './api';

const TIPOS = [
  { key: 'PREVENTIVO', label: 'Preventivo', icon: ShieldCheck },
  { key: 'CORRECTIVO', label: 'Correctivo', icon: Wrench },
];
const PREFIJO = { PREVENTIVO: 'Mantenimiento preventivo', CORRECTIVO: 'Mantenimiento correctivo' };

/** Edita un mantenimiento registrado. `m` es la fila del historial. */
export default function EditarMantenimientoDrawer({ m, onClose }) {
  const { data: catalogo } = useCatalogoMant();
  const editar = useEditarMantenimiento();
  const [tipo, setTipo] = useState('PREVENTIVO');
  const [fecha, setFecha] = useState(hoyISO());
  const [responsable, setResponsable] = useState('');
  const [descripcion, setDescripcion] = useState('');

  useEffect(() => {
    if (!m) return;
    // Los registros del SAT anterior pueden no tener tipo: se asume preventivo y se puede cambiar
    setTipo(m.tipo === 'CORRECTIVO' ? 'CORRECTIVO' : 'PREVENTIVO');
    setFecha(m.fechaDia || hoyISO());
    setResponsable(m.responsable || '');
    setDescripcion(m.descripcion || '');
    editar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m]);

  const limite = catalogo?.limiteDetalle ?? 300;
  const largo = `${PREFIJO[tipo]}: ${descripcion.trim()}`.length;
  const puedeGuardar = !!m && descripcion.trim() && responsable.trim().length >= 2 && fecha && largo <= limite && !editar.isPending;

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!puedeGuardar) return;
    editar.mutate(
      {
        serial: m.serial,
        original: { fecha: m.fechaDia, responsable: m.responsable || '', detalle: m.detalle },
        tipo,
        fecha,
        responsable: responsable.trim(),
        descripcion: descripcion.trim(),
      },
      {
        onSuccess: () => {
          toast.success('Mantenimiento actualizado');
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <Drawer
      open={!!m}
      onClose={onClose}
      title="Editar mantenimiento"
      subtitle={m && `${nombreEquipo(m) || m.tipoEquipo} · ${serialVisible(m)}`}
      footer={
        <button type="submit" form="form-editar-mant" disabled={!puedeGuardar} className="btn-primary w-full py-3">
          {editar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar cambios
        </button>
      }
    >
      <form id="form-editar-mant" onSubmit={onSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-2">
          {TIPOS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={tipo === key}
              onClick={() => setTipo(key)}
              className={clsx('flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition', tipo === key ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line hover:border-brand-300')}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
        {m?.tipo === 'OTRO' && <p className="text-xs text-muted">Este registro no tenía tipo; al guardar quedará con el que elijas.</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Fecha del mantenimiento">
            <input type="date" className="input" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} required />
          </Campo>
          <Campo label="Responsable">
            <input className="input" value={responsable} onChange={(e) => setResponsable(e.target.value)} maxLength={60} required />
          </Campo>
        </div>

        <Campo label="Descripción de lo realizado">
          <textarea className="input min-h-32 resize-y" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        </Campo>

        <div className="rounded-xl bg-surface p-3 text-xs">
          <p className="mb-1 font-semibold text-muted">Así quedará en la bitácora</p>
          <p className="break-words">{PREFIJO[tipo]}: {descripcion.trim()}</p>
          <p className={clsx('mt-1 text-right tabular-nums', largo > limite ? 'font-semibold text-red-600' : 'text-muted')}>{largo}/{limite}</p>
          {largo > limite && <p className="text-right text-red-600">Es demasiado largo: acorta la descripción.</p>}
        </div>
      </form>
    </Drawer>
  );
}
