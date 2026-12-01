import { useEffect, useMemo, useState } from 'react';
import { Loader2, PackagePlus, Plus, Save, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import Drawer from '../../../components/ui/Drawer';
import { Campo, hoyISO } from '../equipos/comunes';
import { buscarProveedor, useRegistrarEntradaInsumos } from './api';

const NUEVO = '__nuevo__';
// Sugerencias para tipos que aún no existen en el inventario
const TIPOS_BASE = ['TINTA', 'TONER', 'CARTUCHO', 'MOUSE', 'TECLADO', 'CABLE DE RED', 'PENDRIVE'];
const VACIA = { producto: '', tipo: '', modelo: '', equipo: '', cantidad: '' };

/**
 * Registro de entradas de insumos: lo que llega (compra o entrega) se suma al stock del inventario.
 * Una entrada puede traer varios productos: se arma la lista y se guarda de una vez.
 */
export default function EntradaInsumosDrawer({ open, productos = [], onClose }) {
  const registrar = useRegistrarEntradaInsumos();
  const [borrador, setBorrador] = useState(VACIA);
  const [lineas, setLineas] = useState([]);
  const [rif, setRif] = useState('');
  const [proveedor, setProveedor] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [avisoRif, setAvisoRif] = useState(null); // { ok, texto }
  const [fechaFactura, setFechaFactura] = useState(hoyISO());
  const [pedido, setPedido] = useState('');
  const [observacion, setObservacion] = useState('');

  useEffect(() => {
    if (!open) return;
    setBorrador(VACIA);
    setLineas([]);
    setRif('');
    setProveedor('');
    setAvisoRif(null);
    setFechaFactura(hoyISO());
    setPedido('');
    setObservacion('');
    registrar.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const porId = useMemo(() => new Map(productos.map((p) => [String(p.id), p])), [productos]);
  const tipos = useMemo(() => [...new Set([...productos.map((p) => p.tipo), ...TIPOS_BASE])].sort((a, b) => a.localeCompare(b, 'es')), [productos]);
  const esNuevo = borrador.producto === NUEVO;
  const cant = Number(borrador.cantidad);
  const borradorValido =
    Number.isInteger(cant) && cant >= 1 && cant <= 9999 && (esNuevo ? borrador.tipo.trim() && borrador.modelo.trim() : !!borrador.producto);

  const buscarRif = async () => {
    if (rif.trim().length < 3) return;
    setBuscando(true);
    setAvisoRif(null);
    try {
      const p = await buscarProveedor(rif);
      setProveedor(p.nombre);
      setRif(p.rif);
      setAvisoRif({ ok: true, texto: 'Proveedor encontrado' });
    } catch (err) {
      setAvisoRif({ ok: false, texto: `${err.message}. Puedes escribir el nombre a mano.` });
    } finally {
      setBuscando(false);
    }
  };

  const set = (k) => (e) => setBorrador((b) => ({ ...b, [k]: e.target.value }));

  const agregar = () => {
    if (!borradorValido) return;
    const linea = esNuevo
      ? { tipo: borrador.tipo.trim(), modelo: borrador.modelo.trim(), equipo: borrador.equipo.trim(), cantidad: cant }
      : { idinsumo: Number(borrador.producto), cantidad: cant };
    setLineas((l) => [...l, linea]);
    // Se conserva el producto elegido: lo normal es cargar varias entradas seguidas del mismo tipo
    setBorrador((b) => ({ ...VACIA, producto: b.producto === NUEVO ? NUEVO : '', tipo: b.producto === NUEVO ? b.tipo : '' }));
  };

  const descripcion = (l) => {
    if (l.idinsumo) {
      const p = porId.get(String(l.idinsumo));
      return p ? { titulo: `${p.tipo} · ${p.modelo}`, sub: `Stock actual ${p.stock}`, nuevo: false } : { titulo: `Producto #${l.idinsumo}`, sub: '', nuevo: false };
    }
    return { titulo: `${l.tipo.toUpperCase()} · ${l.modelo}`, sub: l.equipo ? `Producto nuevo · ${l.equipo}` : 'Producto nuevo', nuevo: true };
  };

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!lineas.length) return;
    registrar.mutate(
      { lineas, rif: rif.trim(), proveedor: proveedor.trim(), fechaFactura, pedido: pedido.trim(), observacion: observacion.trim() },
      {
        onSuccess: ({ lineas: res, historial }) => {
          const total = res.reduce((a, l) => a + l.cantidad, 0);
          toast.success(`Entrada registrada: ${total} unidades en ${res.length} producto${res.length === 1 ? '' : 's'}`);
          if (!historial) toast.info('No se guardó el historial: falta crear la tabla (sql/004_insumos_entradas.sql). El stock sí se actualizó.');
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
      title="Registrar entrada de insumos"
      subtitle="Lo que llega se suma al inventario"
      width="max-w-2xl"
      footer={
        <button type="submit" form="form-entrada-insumos" disabled={!lineas.length || registrar.isPending} className="btn-primary w-full py-3">
          {registrar.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {lineas.length > 1 ? `Registrar ${lineas.length} productos` : 'Registrar entrada'}
        </button>
      }
    >
      <form id="form-entrada-insumos" onSubmit={onSubmit} className="space-y-6">
        {/* Datos de la compra (igual que en el SAT anterior) */}
        <section className="space-y-3 rounded-2xl border border-line p-4">
          <h3 className="text-sm font-semibold">Datos de la compra <span className="font-normal text-muted">(opcional)</span></h3>
          <div className="grid gap-3 sm:grid-cols-5">
            <Campo label="RIF del proveedor" className="sm:col-span-2">
              <div className="flex gap-2">
                <input
                  className="input min-w-0 flex-1 uppercase"
                  value={rif}
                  onChange={(e) => {
                    setRif(e.target.value);
                    setAvisoRif(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      buscarRif();
                    }
                  }}
                  maxLength={20}
                  placeholder="J-12345678-9"
                />
                <button type="button" onClick={buscarRif} disabled={rif.trim().length < 3 || buscando} className="btn-ghost border border-line" aria-label="Buscar proveedor">
                  {buscando ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                </button>
              </div>
            </Campo>
            <Campo label="Proveedor" className="sm:col-span-3">
              <input className="input" value={proveedor} onChange={(e) => setProveedor(e.target.value)} maxLength={100} />
            </Campo>
            {avisoRif && <p className={`text-xs sm:col-span-5 ${avisoRif.ok ? 'text-brand-700' : 'text-amber-700'}`}>{avisoRif.texto}</p>}
            <Campo label="Fecha de factura" className="sm:col-span-3">
              <input type="date" className="input" value={fechaFactura} max={hoyISO()} onChange={(e) => setFechaFactura(e.target.value)} />
            </Campo>
            <Campo label="Nro de pedido" className="sm:col-span-2">
              <input className="input" value={pedido} onChange={(e) => setPedido(e.target.value)} maxLength={10} />
            </Campo>
          </div>
        </section>

        {/* Producto que llegó */}
        <section className="space-y-3 rounded-2xl border border-line p-4">
          <h3 className="text-sm font-semibold">Producto que llegó</h3>
          <Campo label="Producto">
            <select className="input" value={borrador.producto} onChange={(e) => setBorrador({ ...VACIA, producto: e.target.value })}>
              <option value="">Elige un producto del inventario…</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>{p.tipo} · {p.modelo}{p.equipo ? ` (${p.equipo})` : ''} — stock {p.stock}</option>
              ))}
              <option value={NUEVO}>➕ Producto nuevo (no está en la lista)</option>
            </select>
          </Campo>

          {esNuevo && (
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo label="Tipo">
                <input className="input uppercase" list="tipos-insumo" value={borrador.tipo} onChange={set('tipo')} maxLength={50} placeholder="TINTA, TONER, MOUSE…" />
                <datalist id="tipos-insumo">{tipos.map((t) => <option key={t} value={t} />)}</datalist>
              </Campo>
              <Campo label="Modelo">
                <input className="input" value={borrador.modelo} onChange={set('modelo')} maxLength={60} placeholder="Ej. 664 Negro" />
              </Campo>
              <Campo label="Equipo compatible (opcional)">
                <input className="input" value={borrador.equipo} onChange={set('equipo')} maxLength={60} placeholder="Ej. Epson L380" />
              </Campo>
              <p className="text-xs text-muted sm:col-span-3">
                Usa el mismo nombre de tipo que las solicitudes (por ejemplo TONER): así el producto aparece al despachar.
              </p>
            </div>
          )}

          <div className="flex items-end gap-3">
            <Campo label="Cantidad que llegó" className="w-40">
              <input
                type="number"
                min={1}
                max={9999}
                className="input tabular-nums"
                value={borrador.cantidad}
                onChange={set('cantidad')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    agregar();
                  }
                }}
              />
            </Campo>
            <button type="button" onClick={agregar} disabled={!borradorValido} className="btn-ghost border border-line">
              <Plus className="size-4" /> Agregar a la lista
            </button>
          </div>
        </section>

        {/* Lista */}
        <section>
          <h3 className="mb-2 text-sm font-semibold">Entrada <span className="font-normal text-muted">({lineas.length})</span></h3>
          {lineas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Agrega los productos que llegaron.</p>
          ) : (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {lineas.map((l, i) => {
                const d = descripcion(l);
                return (
                  <li key={i} className="flex items-center gap-3 px-3 py-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand-700"><PackagePlus className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{d.titulo}</span>
                      <span className="block truncate text-xs text-muted">{d.sub}</span>
                    </span>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-brand-800">+{l.cantidad}</span>
                    <button type="button" onClick={() => setLineas((x) => x.filter((_, j) => j !== i))} className="btn-ghost p-1.5" aria-label="Quitar"><X className="size-4" /></button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Campo label="Observación (opcional)">
          <input className="input" value={observacion} onChange={(e) => setObservacion(e.target.value)} maxLength={200} />
        </Campo>
      </form>
    </Drawer>
  );
}
