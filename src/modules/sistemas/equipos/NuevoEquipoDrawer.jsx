import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, Loader2, Radar, Save, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useDebounce } from '../../../lib/useDebounce';
import { existeSerial, useCrearEquipo, useEquiposFiltros, useEscanearIp } from './api';
import { CARACTERISTICAS, Campo, ESTADOS, esDestinoValido, etiquetaEstado, llevaCaracteristicas } from './comunes';

const VACIO = {
  serial: '', tipo: '', marca: '', modelo: '', estado: 'INACTIVO',
  departamento: '', usuario: '', ip: '', observacion: '',
  caracteristicas: Object.fromEntries(CARACTERISTICAS.map((c) => [c.key, ''])),
};

/** Reemplaza crear_equipos.aspx: validación de serial en vivo y autocompletado por escaneo de red. */
export default function NuevoEquipoDrawer({ open, onClose, onCreado }) {
  const [f, setF] = useState(VACIO);
  const crear = useCrearEquipo();
  const escanearIp = useEscanearIp();
  const { data: opciones } = useEquiposFiltros();

  useEffect(() => {
    if (open) {
      setF(VACIO);
      escanearIp.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Validación del serial mientras se escribe (antes: botón "Validar")
  const serial = useDebounce(f.serial.trim(), 400);
  const [chequeo, setChequeo] = useState({ serial: '', estado: 'idle' });
  useEffect(() => {
    if (serial.length < 3) return setChequeo({ serial, estado: 'idle' });
    let vivo = true;
    setChequeo({ serial, estado: 'cargando' });
    existeSerial(serial)
      .then((existe) => vivo && setChequeo({ serial, estado: existe ? 'existe' : 'libre' }))
      .catch(() => vivo && setChequeo({ serial, estado: 'idle' }));
    return () => (vivo = false);
  }, [serial]);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setCar = (k) => (e) => setF((s) => ({ ...s, caracteristicas: { ...s.caracteristicas, [k]: e.target.value } }));
  const conCar = llevaCaracteristicas(f.tipo);

  const autocompletar = () => {
    escanearIp.mutate(f.ip, {
      onSuccess: ({ escaneo: x }) => {
        const tipoSugerido = /laptop|notebook|book/i.test(x.modelo || '') ? 'Laptop' : 'CPU';
        const tipos = opciones?.catalogoTipos || [];
        setF((s) => ({
          ...s,
          serial: s.serial || x.serial || '',
          marca: x.marca || s.marca,
          modelo: x.modelo || s.modelo,
          tipo: s.tipo || tipos.find((t) => t.toUpperCase() === tipoSugerido.toUpperCase()) || tipoSugerido,
          usuario: s.usuario || (x.resumen.usuario || '').toUpperCase(),
          // Se guarda el nombre del equipo (no cambia) en lugar de la IP (dinámica)
          ip: x.nombreEquipo && x.nombreEquipo.length <= 15 ? x.nombreEquipo : s.ip,
          caracteristicas: { ...s.caracteristicas, ...Object.fromEntries(Object.entries(x.resumen).filter(([k, v]) => k in s.caracteristicas && v)) },
        }));
        toast.success(`Datos leídos de ${x.nombreEquipo || f.ip}`);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const body = { ...f, serial: f.serial.trim() };
    if (!conCar) body.caracteristicas = {};
    crear.mutate(body, {
      onSuccess: (data) => {
        toast.success(`Equipo ${data.equipo.serial} creado`);
        onCreado(data.equipo.serial);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const serialOcupado = chequeo.estado === 'existe' && chequeo.serial === f.serial.trim();

  return (
    <Drawer open={open} onClose={onClose} title="Nuevo equipo" subtitle="Registra un equipo en el inventario de Sistemas" width="max-w-2xl">
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Autocompletar por red */}
        <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
          <p className="text-sm font-semibold">¿El equipo ya está en la red?</p>
          <p className="text-xs text-muted">Escribe el nombre del equipo (o su IP actual) y se leen serial, marca, modelo y características automáticamente.</p>
          <div className="mt-3 flex gap-2">
            <input className="input flex-1 font-mono uppercase" placeholder="SIST-JMARIN o 192.168.x.x" maxLength={15} value={f.ip} onChange={(e) => setF((s) => ({ ...s, ip: e.target.value.trim() }))} />
            <button type="button" onClick={autocompletar} disabled={!esDestinoValido(f.ip) || escanearIp.isPending} className="btn-primary shrink-0">
              {escanearIp.isPending ? <Loader2 className="size-4 animate-spin" /> : <Radar className="size-4" />}
              {escanearIp.isPending ? 'Leyendo…' : 'Autocompletar'}
            </button>
          </div>
          {escanearIp.isError && <p className="mt-2 text-xs text-red-700">{escanearIp.error.message}</p>}
        </div>

        <section className="grid gap-3 sm:grid-cols-2">
          <Campo label="Serial">
            <div className="relative">
              <input
                className={clsx('input pr-9 font-mono uppercase', serialOcupado && 'border-red-300 focus:border-red-400 focus:ring-red-100')}
                value={f.serial}
                onChange={(e) => setF((s) => ({ ...s, serial: e.target.value.toUpperCase() }))}
                maxLength={30}
                required
                autoFocus
              />
              <span className="absolute inset-y-0 right-3 grid place-items-center">
                {chequeo.estado === 'cargando' && <Loader2 className="size-4 animate-spin text-muted" />}
                {chequeo.estado === 'libre' && chequeo.serial === f.serial.trim() && <CheckCircle2 className="size-4 text-brand-600" />}
                {serialOcupado && <XCircle className="size-4 text-red-600" />}
              </span>
            </div>
            {serialOcupado && <p className="mt-1 text-xs text-red-600">Ya existe un equipo con este serial.</p>}
          </Campo>
          <Campo label="Tipo de equipo">
            <select className="input" value={f.tipo} onChange={set('tipo')} required>
              <option value="">Selecciona…</option>
              {[...new Set([...(opciones?.catalogoTipos || []), f.tipo].filter(Boolean))].map((t) => <option key={t}>{t}</option>)}
            </select>
          </Campo>
          <Campo label="Marca"><input className="input" value={f.marca} onChange={set('marca')} maxLength={60} required /></Campo>
          <Campo label="Modelo"><input className="input" value={f.modelo} onChange={set('modelo')} maxLength={60} required /></Campo>
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold">Asignación <span className="font-normal text-muted">(opcional)</span></h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo label="Estado">
              <select className="input" value={f.estado} onChange={set('estado')}>
                {ESTADOS.map((s) => <option key={s} value={s}>{etiquetaEstado(s)}</option>)}
              </select>
            </Campo>
            <Campo label="Departamento">
              <input className="input" list="deptos-nuevo" value={f.departamento} onChange={set('departamento')} maxLength={150} />
              <datalist id="deptos-nuevo">{opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre} />)}</datalist>
            </Campo>
            <Campo label="Usuario"><input className="input" value={f.usuario} onChange={set('usuario')} maxLength={60} /></Campo>
          </div>
        </section>

        {conCar && (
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

        <Campo label="Observación"><input className="input" value={f.observacion} onChange={set('observacion')} maxLength={200} /></Campo>

        <button type="submit" disabled={crear.isPending || serialOcupado} className="btn-primary w-full py-3">
          {crear.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Registrar equipo
        </button>
      </form>
    </Drawer>
  );
}
