import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Check, Loader2, Plus, Save, Search, ShieldCheck, Wrench, X } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useAuth } from '../../../context/AuthContext';
import { useDebounce } from '../../../lib/useDebounce';
import { capitalizar, fmtFecha } from '../../../lib/format';
import { Campo, IconoTipo, hoyISO, nombreEquipo, serialVisible } from '../equipos/comunes';
import { useBuscarEquipos, useCatalogoMant, useRegistrarMantenimiento } from './api';

const TIPOS_UI = {
  PREVENTIVO: { label: 'Preventivo', texto: 'Limpieza, actualizaciones, revisión', icon: ShieldCheck },
  CORRECTIVO: { label: 'Correctivo', texto: 'Reparación o cambio de piezas', icon: Wrench },
};
const PREFIJO = { PREVENTIVO: 'Mantenimiento preventivo', CORRECTIVO: 'Mantenimiento correctivo' };

/** Mismo texto que arma el servidor y que queda en la bitácora de cada equipo */
const componerDetalle = (tipo, actividades, detalle) =>
  `${PREFIJO[tipo]}: ${[actividades.join(', '), detalle.trim()].filter(Boolean).join('. ')}`;

/** Resumen mínimo de un equipo para la lista de seleccionados (sirve tanto el de pendientes como el del buscador) */
const resumenEquipo = (e) => ({
  serial: e.serial, tipo: e.tipo, marca: e.marca, modelo: e.modelo, usuario: e.usuario, departamento: e.departamento,
  sinSerial: e.sinSerial, fechaUltimoMantenimiento: e.fechaUltimoMantenimiento,
});

/**
 * Carga de mantenimiento: un mismo mantenimiento aplicado a uno o varios equipos (por ejemplo, el preventivo de
 * todo un departamento el mismo día). Queda en la bitácora de cada equipo y actualiza su último mantenimiento.
 */
export default function RegistrarMantenimientoDrawer({ open, inicial = [], onClose, onRegistrado }) {
  const { user } = useAuth();
  const { data: catalogo } = useCatalogoMant();
  const registrar = useRegistrarMantenimiento();

  const [equipos, setEquipos] = useState([]);
  const [tipo, setTipo] = useState('PREVENTIVO');
  const [fecha, setFecha] = useState(hoyISO());
  const [responsable, setResponsable] = useState('');
  const [actividades, setActividades] = useState([]);
  const [detalle, setDetalle] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    if (!open) return;
    setEquipos(inicial.map(resumenEquipo));
    setTipo('PREVENTIVO');
    setFecha(hoyISO());
    setResponsable(user?.nombre || '');
    setActividades([]);
    setDetalle('');
    setBusqueda('');
    registrar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const q = useDebounce(busqueda.trim(), 300);
  const { data: resultados, isFetching: buscando } = useBuscarEquipos(q);
  const yaElegido = useMemo(() => new Set(equipos.map((e) => e.serial.toUpperCase())), [equipos]);

  const limite = catalogo?.limiteDetalle ?? 300;
  const texto = componerDetalle(tipo, actividades, detalle);
  const largo = texto.length;
  const sinContenido = !actividades.length && !detalle.trim();
  const puedeGuardar = equipos.length > 0 && !sinContenido && largo <= limite && fecha && !registrar.isPending;

  const cambiarTipo = (t) => {
    setTipo(t);
    setActividades([]); // cada tipo tiene su propia lista de actividades
  };
  const alternar = (a) => setActividades((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]));
  const agregar = (e) => setEquipos((l) => (l.some((x) => x.serial === e.serial) ? l : [...l, resumenEquipo(e)]));
  const quitar = (serial) => setEquipos((l) => l.filter((e) => e.serial !== serial));

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!puedeGuardar) return;
    registrar.mutate(
      { seriales: equipos.map((e) => e.serial), tipo, fecha, responsable: responsable.trim() || undefined, actividades, detalle: detalle.trim() },
      {
        onSuccess: ({ registrados, omitidos }) => {
          const base = registrados === 1 ? 'Mantenimiento registrado en 1 equipo' : `Mantenimiento registrado en ${registrados} equipos`;
          toast.success(omitidos ? `${base} · ${omitidos} ya lo tenía${omitidos === 1 ? '' : 'n'} con la misma fecha y descripción` : base);
          onRegistrado?.();
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Registrar mantenimiento"
      subtitle="Uno o varios equipos a la vez"
      width="max-w-2xl"
      footer={
        <button type="submit" form="form-mantenimiento" disabled={!puedeGuardar} className="btn-primary w-full py-3">
          {registrar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {equipos.length > 1 ? `Registrar en ${equipos.length} equipos` : 'Registrar mantenimiento'}
        </button>
      }
    >
      <form id="form-mantenimiento" onSubmit={onSubmit} className="space-y-6">
        {/* 1. Equipos */}
        <section>
          <h3 className="mb-2 text-sm font-semibold">Equipos <span className="font-normal text-muted">({equipos.length})</span></h3>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Buscar equipo por serial, modelo, usuario o nombre de equipo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            {buscando && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" />}
          </div>

          {q.length >= 2 && resultados && (
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {resultados.length === 0 && <li className="px-3 py-3 text-sm text-muted">Sin resultados para “{q}”.</li>}
              {resultados.map((e) => {
                const elegido = yaElegido.has(e.serial.toUpperCase());
                return (
                  <li key={e.serial}>
                    <button type="button" disabled={elegido} onClick={() => agregar(e)} className="flex w-full items-center gap-3 px-3 py-2 text-left transition enabled:hover:bg-brand-50/60 disabled:opacity-60">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><IconoTipo tipo={e.tipo} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{nombreEquipo(e) || e.tipo}</span>
                        <span className="block truncate text-xs text-muted">{[serialVisible(e), e.usuario, capitalizar(e.departamento)].filter(Boolean).join(' · ')}</span>
                      </span>
                      {elegido ? <Check className="size-4 text-brand-600" /> : <Plus className="size-4 text-brand-600" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {equipos.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Busca y agrega al menos un equipo.</p>
          ) : (
            <ul className="mt-3 max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {equipos.map((e) => (
                <li key={e.serial} className="flex items-center gap-3 px-3 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><IconoTipo tipo={e.tipo} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{nombreEquipo(e) || e.tipo}</span>
                    <span className="block truncate text-xs text-muted">
                      {[serialVisible(e), e.usuario, capitalizar(e.departamento)].filter(Boolean).join(' · ')}
                      {' · '}último: {e.fechaUltimoMantenimiento ? fmtFecha(e.fechaUltimoMantenimiento) : 'nunca'}
                    </span>
                  </span>
                  <button type="button" onClick={() => quitar(e.serial)} className="btn-ghost p-1.5" aria-label={`Quitar ${e.serial}`}><X className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 2. Qué se hizo */}
        <section>
          <h3 className="mb-2 text-sm font-semibold">Tipo de mantenimiento</h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(TIPOS_UI).map(([k, t]) => {
              const Icon = t.icon;
              const activo = tipo === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => cambiarTipo(k)}
                  className={clsx('flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition', activo ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line hover:border-brand-300 hover:bg-brand-50/60')}
                >
                  <Icon className={clsx('size-5 shrink-0', activo ? 'text-brand-700' : 'text-muted')} />
                  <span>
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-xs text-muted">{t.texto}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Fecha del mantenimiento">
            <input type="date" className="input" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} required />
          </Campo>
          <Campo label="Responsable">
            <input className="input" value={responsable} onChange={(e) => setResponsable(e.target.value)} maxLength={60} placeholder="Quien realizó el trabajo" />
          </Campo>
        </div>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Actividades realizadas</h3>
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {(catalogo?.actividades?.[tipo] || []).map((a) => (
              <label key={a} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-50/60">
                <input type="checkbox" className="size-4 accent-brand-600" checked={actividades.includes(a)} onChange={() => alternar(a)} />
                {a}
              </label>
            ))}
          </div>
        </section>

        <Campo label="Otras actividades u observaciones (opcional)">
          <textarea className="input min-h-20 resize-y" value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={200} placeholder="Ej. Se reemplazó el cable de red; el equipo quedó sin novedades." />
        </Campo>

        <div className="rounded-xl bg-surface p-3 text-xs">
          <p className="mb-1 font-semibold text-muted">Así quedará en la bitácora de cada equipo</p>
          <p className="break-words text-ink">{sinContenido ? <span className="text-muted">Marca al menos una actividad o describe lo realizado.</span> : texto}</p>
          {!sinContenido && <p className={clsx('mt-1 text-right tabular-nums', largo > limite ? 'font-semibold text-red-600' : 'text-muted')}>{largo}/{limite}</p>}
          {largo > limite && <p className="text-right text-red-600">Es demasiado largo: quita actividades o acorta la observación.</p>}
        </div>
      </form>
    </Drawer>
  );
}
