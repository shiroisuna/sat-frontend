import { useEffect, useMemo, useState } from 'react';
import { Check, FileSpreadsheet, FileText, Loader2, Pencil, Play, Search, Trash2, X, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../../components/ui';
import Pagination from '../../../components/ui/Pagination';
import { descargarExcel } from '../../../lib/exportar';
import { descargarTxtNomina, useActualizarHoras, useAsignarConcepto, useEliminarConcepto, useNomina, useNominaOpciones } from './api';

const clave = (f) => `${f.idNomina}|${f.tipo}|${f.ficha}|${f.concepto}`;
const fmtHoras = (n) => Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 4 });
const nombreTipo = (tipos, codigo) => tipos?.find((t) => t.codigo === codigo)?.nombre || codigo;

/** Reemplaza nomina.aspx: consulta, carga masiva / por turno / por ficha, edición de horas, borrado y TXT de conceptos de nómina. */
export default function NominaPage() {
  const { data: opciones, error: errorOpciones } = useNominaOpciones();

  // Filtros en edición (se aplican con "Ejecutar consulta")
  const [tipo, setTipo] = useState('');
  const [idNomina, setIdNomina] = useState('');
  const [concepto, setConcepto] = useState('');
  const [consulta, setConsulta] = useState(null);
  const { data, isFetching, error } = useNomina(consulta);

  // Carga de conceptos
  const [conceptoCarga, setConceptoCarga] = useState('');
  const [horas, setHoras] = useState('');
  const [turno, setTurno] = useState('1');
  const [ficha, setFicha] = useState('');

  // Tabla
  const [buscar, setBuscar] = useState('');
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(20);
  const [edicion, setEdicion] = useState(null); // { k, horas }
  const [txtBusy, setTxtBusy] = useState(false);

  const asignar = useAsignarConcepto();
  const actualizar = useActualizarHoras();
  const eliminar = useEliminarConcepto();

  useEffect(() => {
    if (!conceptoCarga && opciones?.conceptos?.length) setConceptoCarga(opciones.conceptos[0].codigo);
  }, [conceptoCarga, opciones]);

  const filas = useMemo(() => {
    const todas = data?.filas || [];
    const q = buscar.trim().toUpperCase();
    return q ? todas.filter((f) => f.ficha.includes(q) || f.nombre.toUpperCase().includes(q)) : todas;
  }, [data, buscar]);

  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = useMemo(() => filas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina), [filas, paginaActual, porPagina]);
  useEffect(() => setPagina(1), [buscar, data, porPagina]);

  const idValido = /^\d+$/.test(idNomina.trim());
  const filtros = () => ({ idNomina: idNomina.trim() || undefined, tipo: tipo || undefined, concepto: concepto || undefined });

  const onConsultar = (e) => {
    e?.preventDefault();
    if (!idNomina.trim() && !concepto) return toast.error('Ingresa un ID de nómina o selecciona un concepto para consultar.');
    if (idNomina.trim() && !idValido) return toast.error('El ID de nómina debe ser un número.');
    setEdicion(null);
    setConsulta(filtros());
  };

  const onTxt = async () => {
    if (!idValido) return toast.error('Ingresa un ID de nómina válido para generar el TXT.');
    setTxtBusy(true);
    try {
      await descargarTxtNomina({ idNomina: idNomina.trim(), tipo });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setTxtBusy(false);
    }
  };

  const onAsignar = (modo) => {
    if (!tipo) return toast.error('Selecciona el tipo de nómina (Obreros o Empleados).');
    if (!idValido) return toast.error('Ingresa el ID de nómina.');
    if (!conceptoCarga) return toast.error('Selecciona el concepto a cargar.');
    if (modo === 'individual' && !ficha.trim()) return toast.error('Indica el número de ficha.');
    const detalle = opciones.conceptos.find((c) => c.codigo === conceptoCarga)?.detalle;
    const alcance = modo === 'masivo' ? 'a TODOS los trabajadores' : modo === 'turno' ? `a los trabajadores del turno ${turno}` : `a la ficha ${ficha.trim()}`;
    if (!window.confirm(`Se cargará el concepto ${conceptoCarga} (${detalle}) con ${horas.trim() || 0} horas ${alcance} en la nómina ${idNomina.trim()} (${nombreTipo(opciones.tipos, tipo)}). ¿Continuar?`)) return;

    asignar.mutate(
      { modo, tipo, idNomina: idNomina.trim(), concepto: conceptoCarga, horas: horas.trim() || 0, turno: modo === 'turno' ? turno : undefined, ficha: modo === 'individual' ? ficha.trim() : undefined },
      {
        onSuccess: (r) => {
          toast.success(`${r.insertados} registro${r.insertados === 1 ? '' : 's'} cargado${r.insertados === 1 ? '' : 's'}${r.existentes ? ` · ${r.existentes} ya existían y no se tocaron` : ''}.`);
          setConcepto(conceptoCarga);
          setConsulta({ idNomina: idNomina.trim(), tipo, concepto: conceptoCarga });
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  const guardarEdicion = () => {
    const h = Number(String(edicion.horas).replace(',', '.'));
    if (edicion.horas === '' || Number.isNaN(h) || h < 0) return toast.error('Horas inválidas.');
    const { idNomina: id, tipo: t, ficha: fi, concepto: co } = edicion.fila;
    actualizar.mutate(
      { idNomina: id, tipo: t, ficha: fi, concepto: co, horas: h },
      { onSuccess: () => (toast.success('Registro modificado.'), setEdicion(null)), onError: (e) => toast.error(e.message) }
    );
  };

  const onEliminar = (f) => {
    if (!window.confirm(`¿Eliminar el concepto ${f.concepto} (${f.detalle}) de la ficha ${f.ficha}${f.nombre ? ` · ${f.nombre}` : ''} en la nómina ${f.idNomina}?`)) return;
    eliminar.mutate(
      { idNomina: f.idNomina, tipo: f.tipo, ficha: f.ficha, concepto: f.concepto },
      { onSuccess: () => toast.success('Concepto eliminado.'), onError: (e) => toast.error(e.message) }
    );
  };

  const onExcel = () => {
    const cols = [
      { label: 'ID Nómina', valor: (f) => f.idNomina },
      { label: 'Tipo nómina', valor: (f) => nombreTipo(opciones?.tipos, f.tipo) },
      { label: 'Ficha', valor: (f) => f.ficha },
      { label: 'Nombre', valor: (f) => f.nombre },
      { label: 'Concepto', valor: (f) => f.concepto },
      { label: 'Detalle', valor: (f) => f.detalle },
      { label: 'Horas', valor: (f) => f.horas },
    ];
    descargarExcel(`Conceptos_nomina_${consulta?.idNomina || 'todas'}`, cols, filas);
  };

  const ocupado = asignar.isPending;

  return (
    <>
      <PageHeader title="Gestión de conceptos de nómina" subtitle="Consulta, carga y corrige los conceptos (horas) que se enviarán a nómina" />

      {errorOpciones && <p className="card mb-4 p-4 text-sm text-red-600">{errorOpciones.message}</p>}

      <form onSubmit={onConsultar} className="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12">
        <label className="lg:col-span-3">
          <span className="mb-1 block text-xs font-semibold text-muted">Tipo de nómina</span>
          <select className="input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos</option>
            {opciones?.tipos.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
          </select>
        </label>
        <label className="lg:col-span-2">
          <span className="mb-1 block text-xs font-semibold text-muted">ID nómina</span>
          <input className="input" inputMode="numeric" placeholder="Ej: 25" value={idNomina} onChange={(e) => setIdNomina(e.target.value)} />
        </label>
        <label className="lg:col-span-4">
          <span className="mb-1 block text-xs font-semibold text-muted">Concepto (consulta)</span>
          <select className="input" value={concepto} onChange={(e) => setConcepto(e.target.value)}>
            <option value="">— Todos los conceptos —</option>
            {opciones?.conceptos.map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} - {c.detalle}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-2 lg:col-span-3">
          <button type="submit" disabled={isFetching} className="btn-primary flex-1">
            {isFetching ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Consultar
          </button>
          <button type="button" onClick={onTxt} disabled={txtBusy || !idValido} className="btn-ghost border border-line" title="Descargar el archivo TXT de esta nómina">
            {txtBusy ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} TXT
          </button>
        </div>
      </form>

      <section className="card mb-4 p-4">
        <p className="mb-3 text-sm font-semibold">Cargar concepto <span className="font-normal text-muted">· usa el tipo y el ID de nómina de arriba</span></p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <label className="lg:col-span-4">
            <span className="mb-1 block text-xs font-semibold text-muted">Concepto a cargar</span>
            <select className="input" value={conceptoCarga} onChange={(e) => setConceptoCarga(e.target.value)}>
              {opciones?.conceptos.map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} - {c.detalle}</option>)}
            </select>
          </label>
          <label className="lg:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-muted">Horas</span>
            <input className="input" inputMode="decimal" placeholder="0" value={horas} onChange={(e) => setHoras(e.target.value)} />
          </label>
          <div className="lg:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-muted">Masivo</span>
            <button type="button" disabled={ocupado} onClick={() => onAsignar('masivo')} className="btn-primary w-full" title="Cargar a todos los trabajadores">
              <Zap className="size-4" /> Todos
            </button>
          </div>
          <div className="lg:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-muted">Por turno</span>
            <div className="flex gap-1">
              <select className="input min-w-0" value={turno} onChange={(e) => setTurno(e.target.value)}>
                {opciones?.turnos.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
              </select>
              <button type="button" disabled={ocupado} onClick={() => onAsignar('turno')} className="btn-primary px-3" aria-label="Cargar por turno"><Zap className="size-4" /></button>
            </div>
          </div>
          <div className="lg:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-muted">Por ficha</span>
            <div className="flex gap-1">
              <input className="input min-w-0" placeholder="Nro. ficha" value={ficha} onChange={(e) => setFicha(e.target.value)} />
              <button type="button" disabled={ocupado} onClick={() => onAsignar('individual')} className="btn-primary px-3" aria-label="Cargar por ficha"><Zap className="size-4" /></button>
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">Si el trabajador ya tiene ese concepto en esa nómina no se duplica: se deja como estaba (para cambiarlo, edita sus horas en la tabla).</p>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <p className="text-sm font-semibold">
            Detalle de conceptos
            {data && <span className="ml-2 font-normal text-muted">{buscar ? `${filas.length} de ${data.filas.length}` : data.filas.length} registros</span>}
          </p>
          {data?.filas.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                <input className="input w-56 pl-9" placeholder="Buscar ficha o nombre…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
              </div>
              <button onClick={onExcel} className="btn-ghost border border-line"><FileSpreadsheet className="size-4" /> Excel</button>
            </div>
          )}
        </div>

        {error && <p className="p-6 text-sm text-red-600">{error.message}</p>}
        {!consulta && !error && <p className="p-8 text-center text-sm text-muted">Ingresa un ID de nómina o elige un concepto y pulsa «Consultar».</p>}
        {data?.truncado && <p className="border-b border-line bg-amber-50 px-4 py-2 text-xs text-amber-800">Hay demasiados registros: se muestran solo los primeros. Agrega el ID de nómina o el tipo para acotar.</p>}
        {data && data.filas.length === 0 && <p className="p-8 text-center text-sm text-muted">No se encontraron registros para los parámetros ingresados.</p>}

        {data && data.filas.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 text-center">ID nómina</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3 text-center">Ficha</th>
                    <th className="px-4 py-3">Trabajador</th>
                    <th className="px-4 py-3 text-center">Concepto</th>
                    <th className="px-4 py-3">Detalle</th>
                    <th className="px-4 py-3 text-center">Horas</th>
                    <th className="w-32 px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibles.map((f) => {
                    const editando = edicion && clave(edicion.fila) === clave(f);
                    return (
                      <tr key={clave(f)} className="hover:bg-brand-50/40">
                        <td className="px-4 py-2 text-center tabular-nums">{f.idNomina}</td>
                        <td className="px-4 py-2 text-muted">{nombreTipo(opciones?.tipos, f.tipo)}</td>
                        <td className="px-4 py-2 text-center font-bold tabular-nums text-muted">{f.ficha}</td>
                        <td className="whitespace-nowrap px-4 py-2 font-medium">{f.nombre || <span className="text-muted">—</span>}</td>
                        <td className="px-4 py-2 text-center tabular-nums">{f.concepto}</td>
                        <td className="px-4 py-2 text-muted">{f.detalle}</td>
                        <td className="px-4 py-2 text-center font-bold tabular-nums">
                          {editando ? (
                            <input
                              autoFocus
                              className="input w-24 py-1 text-center"
                              inputMode="decimal"
                              value={edicion.horas}
                              onChange={(e) => setEdicion({ ...edicion, horas: e.target.value })}
                              onKeyDown={(e) => (e.key === 'Enter' ? guardarEdicion() : e.key === 'Escape' && setEdicion(null))}
                            />
                          ) : (
                            fmtHoras(f.horas)
                          )}
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex justify-end gap-1">
                            {editando ? (
                              <>
                                <button onClick={guardarEdicion} disabled={actualizar.isPending} className="btn-ghost p-1.5 text-emerald-600" aria-label="Guardar"><Check className="size-4" /></button>
                                <button onClick={() => setEdicion(null)} className="btn-ghost p-1.5" aria-label="Cancelar"><X className="size-4" /></button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => setEdicion({ fila: f, horas: String(f.horas) })} className="btn-ghost p-1.5" aria-label="Modificar horas"><Pencil className="size-4" /></button>
                                <button onClick={() => onEliminar(f)} disabled={eliminar.isPending} className="btn-ghost p-1.5 text-red-600" aria-label="Eliminar"><Trash2 className="size-4" /></button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filas.length === 0 && <p className="p-6 text-center text-sm text-muted">Ningún registro coincide con la búsqueda.</p>}
            {filas.length > 0 && <Pagination page={paginaActual} totalPages={totalPaginas} total={filas.length} pageSize={porPagina} onPage={setPagina} onPageSize={setPorPagina} />}
          </>
        )}
      </section>
    </>
  );
}
