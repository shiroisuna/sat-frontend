import { useState } from 'react';
import { Hash, Building2, Globe, Loader2, Pencil, Plus, User, Wrench, X } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { Skeleton } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { capitalizar, fmtFecha } from '../../../lib/format';
import { useActualizarEquipo, useAgregarBitacora, useEquipo, useEquiposFiltros } from './api';
import { CARACTERISTICAS, Campo, ESTADOS, EstadoEquipo, IconoTipo, esIp, etiquetaEstado, hoyISO, nombreEquipo, serialVisible } from './comunes';
import RegistrarMantenimientoDrawer from '../mantenimientos/RegistrarMantenimientoDrawer';
import EscaneoPanel from './EscaneoPanel';

/**
 * Ficha del equipo. Reemplaza equipos.aspx, equipos_busq.aspx y las opciones
 * Modificar / Asignar / Cambiar estado del menú viejo.
 */
export default function EquipoDrawer({ serial, onClose }) {
  const { data, isLoading, isError, error } = useEquipo(serial);
  const [editando, setEditando] = useState(false);
  const [registrando, setRegistrando] = useState(false); // formulario de mantenimiento sobre este equipo
  const e = data?.equipo;

  const cerrar = () => {
    setEditando(false);
    onClose();
  };

  return (
    <>
    <Drawer
      open={!!serial}
      onClose={registrando ? () => {} : cerrar}
      width="max-w-2xl"
      title={e ? nombreEquipo(e) || e.tipo || serial : serial || ''}
      subtitle={e && (
        <span className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5"><IconoTipo tipo={e.tipo} className="size-3.5" /> {e.tipo}</span>
          <span className="font-mono text-xs">· {serialVisible(e)}</span>
          <EstadoEquipo estado={e.estado} />
        </span>
      )}
    >
      {isError ? (
        <p className="text-sm text-red-600">{error.message}</p>
      ) : isLoading || !e ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-48" />
        </div>
      ) : editando ? (
        <FormEditar key={e.serial} equipo={e} onListo={() => setEditando(false)} />
      ) : (
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-3">
            <dl className="grid flex-1 grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <Dato
                icon={Hash}
                label="Serial"
                value={e.sinSerial ? <span>Sin serial <span className="font-mono text-xs text-muted">({e.serial})</span></span> : <span className="font-mono">{e.serial}</span>}
              />
              <Dato icon={User} label={e.esComponente ? 'Asignado a' : 'Usuario'} value={e.usuario || '—'} />
              <Dato icon={Building2} label="Departamento" value={capitalizar(e.departamento) || '—'} />
              {(e.llevaRed || e.ip) && <Dato icon={Globe} label={esIp(e.ip) ? 'IP' : 'Nombre de equipo'} value={e.ip ? <span className="font-mono">{e.ip}</span> : '—'} />}
              <Dato icon={Wrench} label="Último mantenimiento" value={fmtFecha(e.fechaUltimoMantenimiento)} />
            </dl>
            <div className="flex shrink-0 flex-col gap-2">
              <button onClick={() => setEditando(true)} className="btn-ghost border border-line">
                <Pencil className="size-4" /> Editar
              </button>
              <button onClick={() => setRegistrando(true)} className="btn-ghost border border-line">
                <Wrench className="size-4" /> Mantenimiento
              </button>
            </div>
          </div>

          {e.observacion && <p className="rounded-xl bg-surface p-3 text-sm">{e.observacion}</p>}

          {e.llevaCaracteristicas && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Características registradas</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line p-4 text-sm sm:grid-cols-3">
                {CARACTERISTICAS.map((c) => (
                  <div key={c.key} className={c.key === 'procesador' ? 'col-span-2 sm:col-span-3' : ''}>
                    <dt className="text-xs text-muted">{c.label}</dt>
                    <dd className="font-medium">{e[c.key] || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {(e.llevaCaracteristicas || e.ip) && <EscaneoPanel key={e.serial} equipo={e} />}

          <Bitacora serial={e.serial} entradas={data.bitacora} />
        </div>
      )}
    </Drawer>
    <RegistrarMantenimientoDrawer open={registrando} inicial={e ? [e] : []} onClose={() => setRegistrando(false)} />
    </>
  );
}

function FormEditar({ equipo, onListo }) {
  const actualizar = useActualizarEquipo(equipo.serial);
  const { data: opciones } = useEquiposFiltros();
  const [f, setF] = useState(() => ({
    tipo: equipo.tipo || '',
    marca: equipo.marca || '',
    modelo: equipo.modelo || '',
    estado: equipo.estado || 'INACTIVO',
    departamento: equipo.departamento || '',
    usuario: equipo.usuario || '',
    ip: equipo.ip || '',
    observacion: equipo.observacion || '',
    caracteristicas: Object.fromEntries(CARACTERISTICAS.map((c) => [c.key, equipo[c.key] || ''])),
  }));
  const set = (k) => (ev) => setF((s) => ({ ...s, [k]: ev.target.value }));
  const setCar = (k) => (ev) => setF((s) => ({ ...s, caracteristicas: { ...s.caracteristicas, [k]: ev.target.value } }));

  const onSubmit = (ev) => {
    ev.preventDefault();
    const body = { ...f };
    if (!equipo.llevaCaracteristicas) delete body.caracteristicas;
    if (!muestraRed) delete body.ip;
    actualizar.mutate(body, {
      onSuccess: () => {
        toast.success('Equipo actualizado');
        onListo();
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const tipos = [...new Set([...(opciones?.catalogoTipos || []), equipo.tipo].filter(Boolean))];
  const muestraRed = equipo.llevaRed || !!equipo.ip;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2">
        <Campo label="Estado">
          <select className="input" value={f.estado} onChange={set('estado')}>
            {ESTADOS.map((s) => <option key={s} value={s}>{etiquetaEstado(s)}</option>)}
          </select>
        </Campo>
        <Campo label="Tipo">
          <select className="input" value={f.tipo} onChange={set('tipo')}>
            {tipos.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Campo>
        <Campo label={equipo.llevaCaracteristicas ? 'Marca' : 'Marca (opcional)'}><input className="input" value={f.marca} onChange={set('marca')} maxLength={60} required={equipo.llevaCaracteristicas} /></Campo>
        <Campo label="Modelo"><input className="input" value={f.modelo} onChange={set('modelo')} maxLength={60} required /></Campo>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold">Asignación</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo label="Departamento">
            <input className="input" list="deptos-equipos" value={f.departamento} onChange={set('departamento')} maxLength={150} />
            <datalist id="deptos-equipos">
              {opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre} />)}
            </datalist>
          </Campo>
          <Campo label={equipo.esComponente ? 'Usuario al que se asigna' : 'Usuario'}>
            <input className="input" list="usuarios-equipos" value={f.usuario} onChange={set('usuario')} maxLength={60} />
            <datalist id="usuarios-equipos">{opciones?.usuarios?.map((u) => <option key={u} value={u} />)}</datalist>
          </Campo>
          {muestraRed && (
            <Campo label="Nombre de equipo o IP"><input className="input font-mono uppercase" value={f.ip} onChange={set('ip')} maxLength={15} placeholder="SIST-JMARIN" /></Campo>
          )}
        </div>
      </section>

      {equipo.llevaCaracteristicas && (
        <section>
          <h3 className="mb-3 text-sm font-semibold">Características</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {CARACTERISTICAS.map((c) => (
              <Campo key={c.key} label={c.label} className={c.key === 'procesador' ? 'sm:col-span-3' : ''}>
                <input className="input" value={f.caracteristicas[c.key]} onChange={setCar(c.key)} maxLength={c.max} placeholder={c.placeholder} />
              </Campo>
            ))}
          </div>
        </section>
      )}

      <Campo label="Observación">
        <input className="input" value={f.observacion} onChange={set('observacion')} maxLength={200} />
      </Campo>

      <div className="flex gap-2">
        <button type="button" onClick={onListo} className="btn-ghost flex-1 border border-line"><X className="size-4" /> Cancelar</button>
        <button type="submit" disabled={actualizar.isPending} className="btn-primary flex-1">
          {actualizar.isPending && <Loader2 className="size-4 animate-spin" />} Guardar cambios
        </button>
      </div>
      <p className="text-center text-xs text-muted">Los cambios de estado y asignación quedan en la bitácora.</p>
    </form>
  );
}

function Bitacora({ serial, entradas }) {
  const { user } = useAuth();
  const agregar = useAgregarBitacora(serial);
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ fecha: hoyISO(), responsable: user?.nombre || '', detalle: '' });

  const onSubmit = (ev) => {
    ev.preventDefault();
    agregar.mutate(f, {
      onSuccess: () => {
        toast.success('Registrado en la bitácora');
        setF((s) => ({ ...s, detalle: '' }));
        setAbierto(false);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Bitácora</h3>
        {!abierto && (
          <button onClick={() => setAbierto(true)} className="btn-ghost px-3 py-1.5 text-xs">
            <Plus className="size-3.5" /> Agregar incidencia
          </button>
        )}
      </div>

      {abierto && (
        <form onSubmit={onSubmit} className="mb-4 space-y-3 rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo label="Fecha"><input type="date" className="input" value={f.fecha} max={hoyISO()} onChange={(e) => setF({ ...f, fecha: e.target.value })} required /></Campo>
            <Campo label="Responsable"><input className="input" value={f.responsable} onChange={(e) => setF({ ...f, responsable: e.target.value })} maxLength={60} required /></Campo>
          </div>
          <Campo label="Detalle">
            <textarea className="input min-h-20" value={f.detalle} onChange={(e) => setF({ ...f, detalle: e.target.value })} maxLength={300} placeholder="Mantenimiento, cambio de pieza, falla…" required />
          </Campo>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAbierto(false)} className="btn-ghost flex-1 border border-line">Cancelar</button>
            <button type="submit" disabled={agregar.isPending} className="btn-primary flex-1">
              {agregar.isPending && <Loader2 className="size-4 animate-spin" />} Guardar
            </button>
          </div>
        </form>
      )}

      {entradas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Sin registros en la bitácora.</p>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-brand-100 pl-5">
          {entradas.map((b, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] top-1 size-4 rounded-full bg-brand-500 ring-4 ring-white" />
              <p className="text-sm">{b.detalle}</p>
              <p className="mt-0.5 text-xs text-muted">{[b.responsable, fmtFecha(b.fecha)].filter(Boolean).join(' · ')}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Dato({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" /> {label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
