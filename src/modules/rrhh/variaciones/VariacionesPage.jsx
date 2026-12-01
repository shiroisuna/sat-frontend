import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { FileSpreadsheet, FileText, Loader2, Play, Save, Search } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { descargarExcel } from '../../../lib/exportar';
import { descargarTxt, useEjecutarVariacion, useGuardarVariacion, usePeriodos, useVariacionOpciones } from './api';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const cabecera = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { dia: DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], fecha: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}` };
};
const fmtDM = (iso) => (iso ? iso.split('-').reverse().slice(0, 2).join('/') : '—');
const num = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TURNO_UI = {
  1: { label: 'Turno 1 (Mañana)', celda: 'bg-yellow-50 text-yellow-800', punto: 'bg-yellow-200' },
  2: { label: 'Turno 2 (Tarde)', celda: 'bg-rose-50 text-rose-800', punto: 'bg-rose-200' },
  3: { label: 'Turno 3 (Noche)', celda: 'bg-sky-50 text-sky-800', punto: 'bg-sky-200' },
};

const TEXTOS = {
  semanal: { titulo: 'Variaciones de nómina semanal', sub: 'Asistencia de la semana (martes a lunes), horas por turno y sobretiempo para la nómina', rotulo: 'Semana' },
  quincenal: { titulo: 'Variaciones de nómina quincenal', sub: 'Asistencia del período con entradas y salidas, horas por turno y sobretiempo para la nómina', rotulo: 'Nómina' },
};

/** Reemplaza Rvariaciones.aspx (semanal) y rvariaciones_0003.aspx (quincenal). */
export default function VariacionesPage({ modo }) {
  const t = TEXTOS[modo];
  const { data: opciones } = useVariacionOpciones();
  const tipos = opciones?.tipos[modo] || [];
  const [tipo, setTipo] = useState('');
  const [semana, setSemana] = useState('');
  const [buscar, setBuscar] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);
  const [txtBusy, setTxtBusy] = useState(false);

  useEffect(() => {
    if (!tipo && tipos.length) setTipo(tipos[0].codigo);
  }, [tipo, tipos]);

  const { data: periodos, isLoading: cargandoPeriodos, error: errorPeriodos } = usePeriodos(modo, tipo);
  // Sugiere el período pendiente más antiguo (el que toca procesar); si no hay, el más reciente
  useEffect(() => {
    if (!periodos?.length) return;
    if (periodos.some((p) => String(p.semana) === semana)) return;
    const pendientes = periodos.filter((p) => p.estado === 0);
    setSemana(String((pendientes.length ? pendientes[pendientes.length - 1] : periodos[0]).semana));
  }, [periodos, semana]);

  const ejecutar = useEjecutarVariacion();
  const guardar = useGuardarVariacion();
  const res = ejecutar.data && ejecutar.data.modo === modo ? ejecutar.data : null;
  const periodo = periodos?.find((p) => String(p.semana) === semana);

  // Si cambia el tipo o el período, el resultado mostrado ya no corresponde
  useEffect(() => {
    ejecutar.reset();
    setConfirmar(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, semana, modo]);

  const filas = useMemo(() => {
    if (!res) return [];
    const q = buscar.trim().toUpperCase();
    return q ? res.filas.filter((f) => f.ficha.includes(q) || f.nombre.toUpperCase().includes(q)) : res.filas;
  }, [res, buscar]);

  // Paginado: vuelve a la primera página al buscar o al cambiar el resultado
  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = useMemo(() => filas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina), [filas, paginaActual, porPagina]);
  useEffect(() => setPagina(1), [buscar, res, porPagina]);

  const onEjecutar = () =>
    ejecutar.mutate({ modo, tipo, semana: Number(semana) }, { onError: (e) => toast.error(e.message) });

  const onGuardar = () => {
    guardar.mutate(
      { modo, tipo, semana: Number(semana) },
      {
        onSuccess: (g) => {
          setConfirmar(false);
          const igual = res && ['hd', 'hn', 'sd', 'sn'].every((k) => Math.abs(res.totales[k] - g.totales[k]) < 0.005) && res.totales.personal === g.totales.personal;
          toast.success(`Guardado: ${g.trabajadores} trabajadores, ${g.conceptos} conceptos${g.siguiente ? ` · Siguiente: ${t.rotulo.toLowerCase()} ${g.siguiente.semana} (${fmtDM(g.siguiente.inicio)} – ${fmtDM(g.siguiente.fin)})` : ''}`);
          if (!igual) toast.warning('Los datos cambiaron desde que ejecutaste: se guardó el cálculo actual. Vuelve a ejecutar para verlo.');
        },
        onError: (e) => {
          setConfirmar(false);
          toast.error(e.message);
        },
      }
    );
  };

  const onTxt = async () => {
    setTxtBusy(true);
    try {
      await descargarTxt({ tipo, semana });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setTxtBusy(false);
    }
  };

  const onExcel = () => {
    const cols = [
      { label: 'Ficha', valor: (f) => f.ficha },
      { label: 'Nombre', valor: (f) => f.nombre },
      { label: 'Puesto', valor: (f) => f.puesto },
      ...res.columnas.map((iso, i) => ({ label: `${cabecera(iso).dia} ${cabecera(iso).fecha}`, valor: (f) => textoCelda(f.dias[i]) })),
      { label: 'H. diurnas', valor: (f) => f.hd },
      { label: 'H. nocturnas', valor: (f) => f.hn },
      { label: 'St. diurno', valor: (f) => f.sd },
      { label: 'St. nocturno', valor: (f) => f.sn },
    ];
    descargarExcel(`Variaciones_${modo}_${res.semana}_${res.tipo}`, cols, res.filas);
  };

  return (
    <>
      <PageHeader title={t.titulo} subtitle={t.sub} />

      <section className="card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <label className="label">Tipo de nómina</label>
            <select className="input" value={tipo} onChange={(e) => { setTipo(e.target.value); setSemana(''); }}>
              {tipos.map((x) => <option key={x.codigo} value={x.codigo}>{x.nombre} ({x.codigo})</option>)}
            </select>
          </div>
          <div className="lg:col-span-4">
            <label className="label">{t.rotulo}</label>
            <select className="input" value={semana} onChange={(e) => setSemana(e.target.value)} disabled={cargandoPeriodos || !periodos?.length}>
              {!periodos?.length && <option value="">{cargandoPeriodos ? 'Cargando…' : 'Sin períodos'}</option>}
              {periodos?.map((p) => (
                <option key={`${p.semana}-${p.inicio}`} value={p.semana}>
                  {t.rotulo} {p.semana} · {fmtDM(p.inicio)} – {fmtDM(p.fin)}{p.estado === 1 ? ' · guardada' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5 lg:justify-end">
            <button onClick={onEjecutar} disabled={!semana || ejecutar.isPending} className="btn-primary">
              {ejecutar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Ejecutar
            </button>
            <button onClick={() => setConfirmar(true)} disabled={!res || guardar.isPending} className="btn-ghost">
              <Save className="size-4" /> Guardar
            </button>
            <button onClick={onExcel} disabled={!res} className="btn-ghost"><FileSpreadsheet className="size-4" /> Excel</button>
            <button onClick={onTxt} disabled={!periodo || periodo.estado !== 1 || txtBusy} className="btn-ghost" title={periodo?.estado === 1 ? 'Descargar el archivo para nómina' : 'Guarda la variación para generar el TXT'}>
              {txtBusy ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} TXT
            </button>
          </div>
        </div>

        {confirmar && res && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="max-w-3xl text-amber-900">
              Se guardarán en la base de datos los conceptos de <b>{res.totales.personal}</b> trabajadores ({t.rotulo.toLowerCase()} {res.semana}).
              {periodo?.estado === 1 && <> <b>Esta ya fue guardada: se reemplazarán los conceptos guardados.</b></>}
              {' '}Se vuelve a calcular con los datos de este momento.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmar(false)} disabled={guardar.isPending} className="btn-ghost">Cancelar</button>
              <button onClick={onGuardar} disabled={guardar.isPending} className="btn-primary">
                {guardar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Sí, guardar
              </button>
            </div>
          </div>
        )}

        {errorPeriodos && <p className="mt-4 text-sm text-red-600">No se pudieron cargar los períodos: {errorPeriodos.message}</p>}
        {ejecutar.isPending && <p className="mt-4 text-sm text-muted">Calculando… consulta las marcas y Oracle, puede tardar unos segundos.</p>}
        {ejecutar.isError && <p className="mt-4 text-sm text-red-600">{ejecutar.error.message}</p>}
      </section>

      {res && (
        <>
          <section className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
            <Kpi label="Total personal" value={res.totales.personal} />
            <Kpi label="H. diurnas" value={num(res.totales.hd)} cls="text-emerald-700" />
            <Kpi label="H. nocturnas" value={num(res.totales.hn)} cls="text-amber-700" />
            <Kpi label="St. diurno" value={num(res.totales.sd)} cls="text-sky-700" />
            <Kpi label="St. nocturno" value={num(res.totales.sn)} cls="text-red-700" />
          </section>

          <section className="card mt-4 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input className="input pl-9" placeholder="Buscar por ficha o nombre…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
              </div>
              <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex items-center gap-1.5">
                    <span className={clsx('size-3 rounded', TURNO_UI[n].punto)} /> {TURNO_UI[n].label}
                    <b className="rounded-full bg-surface px-1.5 tabular-nums">{res.turnos[`t${n}`]}</b>
                  </li>
                ))}
                <li className="flex items-center gap-1.5">
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Sin turno</span>
                  <b className="rounded-full bg-surface px-1.5 tabular-nums">{res.turnos.sin}</b>
                </li>
              </ul>
              <p className="text-xs font-semibold text-muted">{buscar ? `Mostrando ${filas.length} de ${res.filas.length}` : `${res.filas.length} trabajadores`}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-slate-800 text-white">
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-800 px-3 py-2 text-left">Ficha</th>
                    <th className="px-3 py-2 text-left">Nombre</th>
                    <th className="px-3 py-2 text-left">Puesto</th>
                    {res.columnas.map((iso) => {
                      const c = cabecera(iso);
                      return (
                        <th key={iso} className="whitespace-nowrap px-2 py-2 text-center font-semibold uppercase">
                          {c.dia}<span className="block font-normal opacity-70">{c.fecha}</span>
                        </th>
                      );
                    })}
                    <th className="px-2 py-2 text-center">H. diurnas</th>
                    <th className="px-2 py-2 text-center">H. noct.</th>
                    <th className="px-2 py-2 text-center">St. diurno</th>
                    <th className="px-2 py-2 text-center">St. noct.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibles.map((f) => (
                    <tr key={f.ficha} className="hover:bg-brand-50/40">
                      <td className="sticky left-0 bg-white px-3 py-2 text-center font-bold tabular-nums text-muted">{f.ficha}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">{f.nombre}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted">{f.puesto}</td>
                      {f.dias.map((c, i) => <Celda key={i} c={c} modo={modo} />)}
                      <Total v={f.hd} />
                      <Total v={f.hn} />
                      <Total v={f.sd} />
                      <Total v={f.sn} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filas.length === 0 && <p className="p-6 text-center text-sm text-muted">Ningún trabajador coincide con la búsqueda.</p>}
            {filas.length > 0 && (
              <Pagination page={paginaActual} totalPages={totalPaginas} total={filas.length} pageSize={porPagina} onPage={setPagina} onPageSize={setPorPagina} />
            )}
          </section>
        </>
      )}
    </>
  );
}

/** Texto plano de una celda (para Excel) */
function textoCelda(c) {
  if (c.k === 's') return c.texto;
  if (c.k !== 'm') return '';
  const marcas = c.e || c.s ? [c.e || 'S/E', c.s || 'S/S'].join(' - ') : '';
  return c.t && !c.e?.includes('(') ? `${marcas} [turno ${c.t}]` : marcas;
}

function Kpi({ label, value, cls }) {
  return (
    <div className="card px-4 py-3 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={clsx('mt-1 text-2xl font-bold tabular-nums', cls)}>{value}</p>
    </div>
  );
}

const Total = ({ v }) => (
  <td className={clsx('whitespace-nowrap bg-surface px-2 py-2 text-right font-bold tabular-nums', v ? 'text-ink' : 'text-muted')}>{v ? num(v) : '-'}</td>
);

function situacionCls(texto) {
  const t = texto.toUpperCase();
  if (t === 'VACACIONES') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (t.includes('REPOSO')) return 'bg-amber-50 text-amber-700 ring-amber-200';
  if (t.includes('PERMISO')) return 'bg-sky-50 text-sky-700 ring-sky-200';
  return 'bg-gray-50 text-gray-700 ring-gray-200';
}

function Celda({ c, modo }) {
  if (c.k === 's') {
    return (
      <td className="px-1.5 py-1.5 text-center">
        <span className={clsx('inline-block max-w-32 rounded-md px-2 py-1 text-[10px] font-bold uppercase leading-tight ring-1 ring-inset', situacionCls(c.texto))}>{c.texto}</span>
      </td>
    );
  }
  if (c.k !== 'm') return <td className="px-2 py-2 text-center text-muted/60">-</td>;

  if (modo === 'quincenal') {
    return (
      <td className="whitespace-nowrap px-1.5 py-1 text-center">
        <span className={clsx('block rounded px-1.5 py-0.5 tabular-nums', c.tarde && 'bg-red-100 font-bold text-red-700')}>{c.e || '·'}</span>
        <span className={clsx('mt-0.5 block rounded px-1.5 py-0.5 tabular-nums', c.temprano && 'bg-red-100 font-bold text-red-700')}>{c.s || '·'}</span>
      </td>
    );
  }

  const ui = TURNO_UI[c.t];
  return (
    <td className={clsx('whitespace-nowrap px-2 py-1.5 text-center', ui?.celda)}>
      {c.f === 'E' && <Falta>Falta entrada</Falta>}
      <span className="block font-bold tabular-nums">{c.f === 'E' ? c.s : c.f === 'S' ? c.e : `${c.e} - ${c.s}`}</span>
      {c.f === 'S' && <Falta>Falta salida</Falta>}
      {ui ? <span className="block text-[10px] font-semibold">Turno: {c.t}</span> : <span className="mt-0.5 inline-block rounded bg-red-600 px-1.5 text-[9px] font-bold uppercase text-white">Sin turno</span>}
    </td>
  );
}

const Falta = ({ children }) => <span className="mb-0.5 inline-block rounded bg-red-600 px-1.5 text-[9px] font-medium text-white">{children}</span>;
