import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, Loader2, Pencil, Radar, Save, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { useDebounce } from '../../../lib/useDebounce';
import { existeSerial, useCrearEquipo, useEquiposFiltros, useEscanearIp } from './api';
import { CARACTERISTICAS, Campo, ESTADOS, IconoTipo, esDestinoValido, etiquetaEstado, llevaCaracteristicas, llevaRed } from './comunes';

const CARACTERISTICAS_VACIAS = Object.fromEntries(CARACTERISTICAS.map((c) => [c.key, '']));
const VACIO = {
  serial: '', tipo: '', marca: '', modelo: '', estado: 'INACTIVO',
  departamento: '', usuario: '', ip: '', observacion: '',
  caracteristicas: CARACTERISTICAS_VACIAS,
};

const mismoTipo = (a, b) => (a || '').trim().toUpperCase() === (b || '').trim().toUpperCase();

/**
 * Alta de inventario. Reemplaza crear_equipos.aspx y ahora cubre también componentes y periféricos
 * (mouse, teclado, monitor, impresora, UPS, batería de UPS, teléfonos corporativos u otros tipos):
 *  - Equipos de cómputo (CPU, laptop, servidores): serial obligatorio, características y autocompletado por red.
 *  - Componentes: tipo, marca (opcional), modelo, serial (si tiene) y usuario al que se asigna.
 */
export default function NuevoEquipoDrawer({ open, onClose, onCreado }) {
  const [f, setF] = useState(VACIO);
  const [otroTipo, setOtroTipo] = useState(false); // tipo escrito a mano (no está en la lista)
  const [estadoManual, setEstadoManual] = useState(false); // si no lo toca: con usuario = ACTIVO, sin usuario = INACTIVO
  const [seguir, setSeguir] = useState(false); // registrar otro a continuación, para el mismo usuario
  const crear = useCrearEquipo();
  const escanearIp = useEscanearIp();
  const { data: opciones } = useEquiposFiltros();

  useEffect(() => {
    if (open) {
      setF(VACIO);
      setOtroTipo(false);
      setEstadoManual(false);
      escanearIp.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const tipos = opciones?.catalogoTipos || [];
  const tipoElegido = !!f.tipo.trim();
  const conCar = llevaCaracteristicas(f.tipo);
  const conRed = llevaRed(f.tipo);
  const esComp = tipoElegido && !conCar;
  const estadoFinal = estadoManual ? f.estado : f.usuario.trim() ? 'ACTIVO' : 'INACTIVO';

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

  const elegirTipo = (t) => {
    setOtroTipo(false);
    setF((s) => ({ ...s, tipo: t }));
  };
  const elegirOtro = () => {
    setOtroTipo(true);
    setF((s) => ({ ...s, tipo: '' }));
  };

  const autocompletar = () => {
    escanearIp.mutate(f.ip, {
      onSuccess: ({ escaneo: x }) => {
        const tipoSugerido = /laptop|notebook|book/i.test(x.modelo || '') ? 'Laptop' : 'CPU';
        setF((s) => ({
          ...s,
          serial: s.serial || x.serial || '',
          marca: x.marca || s.marca,
          modelo: x.modelo || s.modelo,
          tipo: s.tipo || tipos.find((t) => mismoTipo(t, tipoSugerido)) || tipoSugerido,
          usuario: s.usuario || (x.resumen.usuario || '').toUpperCase(),
          // Se guarda el nombre del equipo (no cambia) en lugar de la IP (dinámica)
          ip: x.nombreEquipo && x.nombreEquipo.length <= 15 ? x.nombreEquipo : s.ip,
          caracteristicas: { ...s.caracteristicas, ...Object.fromEntries(Object.entries(x.resumen).filter(([k, v]) => k in s.caracteristicas && v)) },
        }));
        setOtroTipo(false);
        toast.success(`Datos leídos de ${x.nombreEquipo || f.ip}`);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const body = { ...f, tipo: f.tipo.trim(), serial: f.serial.trim(), estado: estadoFinal };
    if (!conCar) body.caracteristicas = {};
    if (!conRed) body.ip = '';
    crear.mutate(body, {
      onSuccess: (data) => {
        const eq = data.equipo;
        toast.success(eq.sinSerial ? `${eq.tipo} registrado sin serial` : `${eq.tipo} ${eq.serial} registrado`);
        if (seguir) {
          // Se conserva tipo, usuario y departamento: lo típico es registrar el kit completo de una persona
          setF((s) => ({ ...VACIO, tipo: s.tipo, departamento: s.departamento, usuario: s.usuario }));
          setChequeo({ serial: '', estado: 'idle' });
        } else onCreado(eq.serial);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const serialOcupado = chequeo.estado === 'existe' && chequeo.serial === f.serial.trim();

  return (
    <Drawer open={open} onClose={onClose} title="Registrar en el inventario" subtitle="Equipos de cómputo, componentes y periféricos" width="max-w-2xl">
      <form onSubmit={onSubmit} className="space-y-6">
        {/* 1. Qué se va a registrar */}
        <section>
          <h3 className="mb-2 text-sm font-semibold">¿Qué vas a registrar?</h3>
          <div className="flex flex-wrap gap-2">
            {tipos.map((t) => {
              const activo = !otroTipo && mismoTipo(f.tipo, t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => elegirTipo(t)}
                  aria-pressed={activo}
                  className={clsx(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition',
                    activo ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-100' : 'border-line hover:border-brand-300 hover:bg-brand-50/60'
                  )}
                >
                  <IconoTipo tipo={t} /> {t}
                </button>
              );
            })}
            <button
              type="button"
              onClick={elegirOtro}
              aria-pressed={otroTipo}
              className={clsx(
                'flex items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-sm font-medium transition',
                otroTipo ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-100' : 'border-line text-muted hover:border-brand-300 hover:bg-brand-50/60'
              )}
            >
              <Pencil className="size-4" /> Otro tipo…
            </button>
          </div>
          {otroTipo && (
            <input
              className="input mt-3 uppercase"
              placeholder="Escribe el tipo (ej. CAMARA, ROUTER, ESCANER)"
              value={f.tipo}
              onChange={(e) => setF((s) => ({ ...s, tipo: e.target.value.toUpperCase() }))}
              maxLength={60}
              autoFocus
              required
            />
          )}
        </section>

        {/* Autocompletar por red: solo para computadores, o mientras aún no se elige el tipo */}
        {(!tipoElegido || conCar) && (
          <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
            <p className="text-sm font-semibold">¿Es un computador que ya está en la red?</p>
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
        )}

        {!tipoElegido ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Elige el tipo para continuar.</p>
        ) : (
          <>
            {/* 2. Datos del equipo / componente */}
            <section className="grid gap-3 sm:grid-cols-2">
              <Campo label={conCar ? 'Serial' : 'Serial (si tiene)'}>
                <div className="relative">
                  <input
                    className={clsx('input pr-9 font-mono uppercase', serialOcupado && 'border-red-300 focus:border-red-400 focus:ring-red-100')}
                    value={f.serial}
                    onChange={(e) => setF((s) => ({ ...s, serial: e.target.value.toUpperCase().replace(/[^A-Z0-9_.\-/]/g, '') }))}
                    maxLength={30}
                    required={conCar}
                    placeholder={conCar ? '' : 'Déjalo vacío si no tiene'}
                  />
                  <span className="absolute inset-y-0 right-3 grid place-items-center">
                    {chequeo.estado === 'cargando' && <Loader2 className="size-4 animate-spin text-muted" />}
                    {chequeo.estado === 'libre' && chequeo.serial === f.serial.trim() && <CheckCircle2 className="size-4 text-brand-600" />}
                    {serialOcupado && <XCircle className="size-4 text-red-600" />}
                  </span>
                </div>
                {serialOcupado ? (
                  <p className="mt-1 text-xs text-red-600">Ya existe un equipo con este serial.</p>
                ) : (
                  esComp && !f.serial.trim() && <p className="mt-1 text-xs text-muted">Sin serial se le asigna un código interno y se muestra como “Sin serial”.</p>
                )}
              </Campo>
              <Campo label={conCar ? 'Marca' : 'Marca (opcional)'}>
                <input className="input" value={f.marca} onChange={set('marca')} maxLength={60} required={conCar} />
              </Campo>
              <Campo label="Modelo" className="sm:col-span-2">
                <input className="input" value={f.modelo} onChange={set('modelo')} maxLength={60} required />
              </Campo>
            </section>

            {/* 3. A quién se asigna */}
            <section>
              <h3 className="mb-3 text-sm font-semibold">Asignación <span className="font-normal text-muted">(opcional)</span></h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <Campo label={esComp ? 'Usuario al que se asigna' : 'Usuario'}>
                  <input className="input" list="usuarios-nuevo" value={f.usuario} onChange={set('usuario')} maxLength={60} placeholder="Ej. EVELIN-MACHADO" />
                  <datalist id="usuarios-nuevo">{opciones?.usuarios?.map((u) => <option key={u} value={u} />)}</datalist>
                </Campo>
                <Campo label="Departamento">
                  <input className="input" list="deptos-nuevo" value={f.departamento} onChange={set('departamento')} maxLength={150} />
                  <datalist id="deptos-nuevo">{opciones?.departamentos.map((d) => <option key={d.nombre} value={d.nombre} />)}</datalist>
                </Campo>
                <Campo label="Estado">
                  <select
                    className="input"
                    value={estadoFinal}
                    onChange={(e) => {
                      setEstadoManual(true);
                      setF((s) => ({ ...s, estado: e.target.value }));
                    }}
                  >
                    {ESTADOS.map((s) => <option key={s} value={s}>{etiquetaEstado(s)}</option>)}
                  </select>
                </Campo>
              </div>
              {!estadoManual && <p className="mt-2 text-xs text-muted">Con usuario queda <b>Activo</b> (asignado); sin usuario queda <b>Inactivo</b> (disponible en stock).</p>}
            </section>

            {conRed && !conCar && (
              <Campo label="Nombre de equipo o IP (opcional)">
                <input className="input font-mono uppercase" value={f.ip} onChange={(e) => setF((s) => ({ ...s, ip: e.target.value.trim() }))} maxLength={15} />
              </Campo>
            )}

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

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-brand-600" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} />
                Registrar otro a continuación <span className="text-muted">(conserva tipo, usuario y departamento)</span>
              </label>
              <button type="submit" disabled={crear.isPending || serialOcupado} className="btn-primary w-full py-3">
                {crear.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {conCar ? 'Registrar equipo' : 'Registrar componente'}
              </button>
            </div>
          </>
        )}
      </form>
    </Drawer>
  );
}
