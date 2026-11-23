import { useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, Radar, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { fmtFecha, fmtFechaHora } from '../../../lib/format';
import { useActualizarEquipo, useAplicarEscaneo, useEscanearEquipo } from './api';
import { esDestinoValido } from './comunes';

/**
 * Escaneo manual por nombre de equipo (o IP): compara lo guardado con lo que reporta el equipo
 * y deja elegir qué campos actualizar en la BD.
 */
export default function EscaneoPanel({ equipo }) {
  const escanear = useEscanearEquipo(equipo.serial);
  const aplicar = useAplicarEscaneo(equipo.serial);
  const guardarNombre = useActualizarEquipo(equipo.serial);
  const [ipManual, setIpManual] = useState('');
  const [elegidos, setElegidos] = useState({});
  const [verComponentes, setVerComponentes] = useState(false);
  // Sin nombre/IP registrado se usa el usuario asignado: en el dominio cada PC se llama como su usuario
  const porUsuario = !equipo.ip && esDestinoValido(equipo.usuario) ? equipo.usuario.trim().toUpperCase() : null;
  const [editarDestino, setEditarDestino] = useState(false);
  const fijo = !editarDestino && (equipo.ip || porUsuario);
  const ip = fijo || ipManual;
  const r = escanear.data;

  const lanzar = () => {
    escanear.mutate(fijo ? undefined : ipManual, {
      onSuccess: ({ comparacion }) => {
        // Preselecciona todos los campos con diferencia
        setElegidos(Object.fromEntries(comparacion.campos.filter((c) => c.distinto).map((c) => [c.campo, true])));
        if (comparacion.serialCoincide === false) toast.error('Respondió un equipo con otro serial');
        else if (comparacion.diferencias) toast.warning(`Se encontraron ${comparacion.diferencias} diferencias con lo registrado`);
        else toast.success('El equipo coincide con lo registrado');
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const aplicarCambios = () => {
    const cambios = Object.fromEntries(
      r.comparacion.campos.filter((c) => elegidos[c.campo]).map((c) => [c.campo, String(c.escaneado)])
    );
    aplicar.mutate(cambios, {
      onSuccess: () => {
        toast.success(`${Object.keys(cambios).length} campos actualizados con el escaneo`);
        escanear.reset();
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const nElegidos = Object.values(elegidos).filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
          <Radar className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Escaneo de hardware</p>
          <p className="text-xs text-muted">Lee los componentes del equipo por la red y los compara con lo registrado.</p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        {fijo ? (
          <button
            type="button"
            onClick={() => { setIpManual(fijo); setEditarDestino(true); }}
            className="input flex flex-1 items-center justify-between gap-2 bg-surface text-left font-mono text-sm"
            title="Cambiar el equipo a escanear"
          >
            <span className="truncate">{fijo}</span>
            {porUsuario && !equipo.ip && <span className="shrink-0 font-sans text-[11px] text-muted">por usuario asignado</span>}
          </button>
        ) : (
          <input className="input flex-1 font-mono uppercase" placeholder="Nombre del equipo o IP" maxLength={15} value={ipManual} onChange={(e) => setIpManual(e.target.value.trim())} autoFocus={editarDestino} />
        )}
        <button onClick={lanzar} disabled={!esDestinoValido(ip) || escanear.isPending} className="btn-primary shrink-0">
          {escanear.isPending ? <Loader2 className="size-4 animate-spin" /> : r ? <RefreshCw className="size-4" /> : <Radar className="size-4" />}
          {escanear.isPending ? 'Escaneando…' : r ? 'Repetir' : 'Escanear'}
        </button>
      </div>
      {escanear.isPending && <p className="mt-2 text-xs text-muted">Conectando con {ip}. Puede tardar hasta un minuto.</p>}
      {escanear.isError && <p className="mt-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{escanear.error.message}</p>}

      {r && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-muted">
            <b className="font-mono text-ink">{r.escaneo.nombreEquipo}</b>
            {r.escaneo.ipResuelta && r.escaneo.ipResuelta !== r.escaneo.ip && <> (IP actual {r.escaneo.ipResuelta})</>} · {r.escaneo.marca} {r.escaneo.modelo} · escaneado {fmtFechaHora(r.escaneo.escaneadoEn)}
          </p>

          {r.sugerirNombre && r.comparacion.serialCoincide !== false && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
              <p className="min-w-0 flex-1">
                {equipo.ip ? 'Este equipo está registrado por IP, que es dinámica.' : 'Este equipo no tiene su nombre de red guardado.'} Guarda su nombre <b className="font-mono">{r.escaneo.nombreEquipo}</b> para escanearlo siempre, aunque cambie de usuario.
              </p>
              <button
                onClick={() =>
                  guardarNombre.mutate(
                    { ip: r.escaneo.nombreEquipo },
                    { onSuccess: () => toast.success('Ahora el equipo se escanea por su nombre'), onError: (err) => toast.error(err.message) }
                  )
                }
                disabled={guardarNombre.isPending}
                className="btn-primary px-3 py-2"
              >
                {guardarNombre.isPending && <Loader2 className="size-4 animate-spin" />} Usar el nombre
              </button>
            </div>
          )}

          {r.comparacion.serialCoincide === false && (
            <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              <p>
                Respondió un equipo con serial <b className="font-mono">{r.escaneo.serial}</b>, no <b className="font-mono">{equipo.serial}</b>.
                Probablemente esa IP ya la tiene otro equipo: revísalo antes de aplicar cambios.
              </p>
            </div>
          )}

          {r.comparacion.diferencias === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
              <CheckCircle2 className="size-4" /> Todo coincide con lo registrado.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-amber-200">
              <div className="flex items-center gap-2 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
                <AlertTriangle className="size-4" /> {r.comparacion.diferencias} diferencias encontradas
              </div>
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <tr className="border-b border-line">
                    <th className="w-8 px-3 py-2" />
                    <th className="px-2 py-2">Campo</th>
                    <th className="px-2 py-2">Registrado</th>
                    <th className="px-2 py-2">Escaneado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {r.comparacion.campos.map((c) => (
                    <tr key={c.campo} className={clsx(!c.distinto && 'text-muted')}>
                      <td className="px-3 py-2">
                        {c.distinto && (
                          <input
                            type="checkbox"
                            className="size-4 accent-brand-600"
                            checked={!!elegidos[c.campo]}
                            onChange={(e) => setElegidos((s) => ({ ...s, [c.campo]: e.target.checked }))}
                            aria-label={`Actualizar ${c.label}`}
                          />
                        )}
                      </td>
                      <td className="px-2 py-2 text-xs font-medium">{c.label}</td>
                      <td className={clsx('px-2 py-2 text-xs', c.distinto && 'text-red-700 line-through decoration-red-300')}>{c.guardado ?? <i>vacío</i>}</td>
                      <td className={clsx('px-2 py-2 text-xs', c.distinto && 'font-semibold text-brand-800')}>{c.escaneado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-surface/60 px-3 py-2.5">
                <p className="text-xs text-muted">Se registrará en la bitácora del equipo.</p>
                <button onClick={aplicarCambios} disabled={!nElegidos || aplicar.isPending} className="btn-primary px-3 py-2">
                  {aplicar.isPending && <Loader2 className="size-4 animate-spin" />}
                  Actualizar {nElegidos} {nElegidos === 1 ? 'campo' : 'campos'}
                </button>
              </div>
            </div>
          )}

          {/* Componentes con marca, modelo, serial y fecha de instalado */}
          <button onClick={() => setVerComponentes((v) => !v)} className="flex w-full items-center justify-between rounded-xl px-1 py-1 text-sm font-semibold">
            Componentes detectados ({r.escaneo.componentes.length})
            <ChevronDown className={clsx('size-4 transition', verComponentes && 'rotate-180')} />
          </button>
          {verComponentes && (
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-xs">
                <thead className="bg-surface text-left uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2">Marca / modelo</th>
                    <th className="px-3 py-2">Serial</th>
                    <th className="px-3 py-2">Instalado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {r.escaneo.componentes.map((c, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">{c.tipo}</td>
                      <td className="px-3 py-2">
                        {[c.marca, c.modelo].filter(Boolean).join(' ') || '—'}
                        {c.detalle && <span className="block text-muted">{c.detalle}</span>}
                      </td>
                      <td className="px-3 py-2 font-mono">{c.serial || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-2">{c.fechaInstalado ? fmtFecha(`${c.fechaInstalado}T12:00:00`) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {r.escaneo.soInstalado && (
                <p className="border-t border-line px-3 py-2 text-[11px] text-muted">
                  Windows instalado el {fmtFecha(`${r.escaneo.soInstalado}T12:00:00`)}: los componentes con esa misma fecha son los originales de esa instalación.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
