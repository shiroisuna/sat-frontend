import clsx from 'clsx';
import { Battery, BatteryCharging, Cpu, HardDrive, Keyboard, Laptop, Monitor, Mouse, Network, Phone, Printer, Server, Smartphone } from 'lucide-react';

export const ESTADOS = ['ACTIVO', 'INACTIVO', 'REPARACION', 'AVERIADO', 'DONACION', 'DESINCORPORACION'];

const ESTADO_UI = {
  ACTIVO: { label: 'Activo', cls: 'bg-brand-50 text-brand-700 ring-brand-200' },
  INACTIVO: { label: 'Inactivo', cls: 'bg-gray-50 text-gray-600 ring-gray-200' },
  REPARACION: { label: 'En reparación', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  AVERIADO: { label: 'Averiado', cls: 'bg-red-50 text-red-700 ring-red-200' },
  DONACION: { label: 'Donado', cls: 'bg-violet-50 text-violet-700 ring-violet-200' },
  DESINCORPORACION: { label: 'Desincorporado', cls: 'bg-gray-100 text-gray-500 ring-gray-200' },
};
export const etiquetaEstado = (e) => ESTADO_UI[e]?.label || e || '—';

export function EstadoEquipo({ estado }) {
  const ui = ESTADO_UI[estado] || { label: estado || 'Sin estado', cls: 'bg-gray-50 text-gray-600 ring-gray-200' };
  return <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', ui.cls)}>{ui.label}</span>;
}

/** Icono según el tipo de equipo (texto libre de la BD) */
export function IconoTipo({ tipo, className = 'size-4' }) {
  const t = (tipo || '').toLowerCase();
  const Icon = t.includes('laptop') ? Laptop
    : t.includes('servid') ? Server
    : t.includes('monitor') ? Monitor
    : t.includes('impres') ? Printer
    : t.includes('mouse') || t.includes('ratón') || t.includes('raton') ? Mouse
    : t.includes('teclado') ? Keyboard
    : t.includes('bater') ? Battery
    : t.includes('ups') ? BatteryCharging
    : t.includes('corporativ') || t.includes('celular') || t.includes('móvil') || t.includes('movil') ? Smartphone
    : t.includes('telef') || t.includes('teléf') ? Phone
    : t.includes('switch') || t.includes('router') || t.includes('red') ? Network
    : t.includes('cpu') || t.includes('pc') ? Cpu
    : HardDrive;
  return <Icon className={className} />;
}

/** "HP" + "HP Laptop 14" -> "HP Laptop 14" (sin repetir la marca) */
export function nombreEquipo(e) {
  const marca = (e.marca || '').trim();
  const modelo = (e.modelo || '').trim();
  if (marca && modelo.toLowerCase().startsWith(marca.toLowerCase())) return modelo;
  return [marca, modelo].filter(Boolean).join(' ');
}

/** IP o nombre de equipo NetBIOS (máx. 15). Con IP dinámica se usa el nombre: el DNS lo resuelve. */
export const esDestinoValido = (v) => {
  const t = (v || '').trim();
  return /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(t) || (/^(?!-)[A-Za-z0-9-]{1,15}(?<!-)$/.test(t) && !/^\d+$/.test(t));
};
export const esIp = (v) => /^\d+\.\d+\.\d+\.\d+$/.test((v || '').trim());

export const llevaCaracteristicas = (tipo) => ['CPU', 'LAPTOP', 'SERVIDORES'].includes((tipo || '').trim().toUpperCase());
/** Lo que no lleva características de hardware es un componente / periférico (mouse, teclado, UPS, monitor...) */
export const esComponente = (tipo) => !!(tipo || '').trim() && !llevaCaracteristicas(tipo);
/** Tipos que pueden tener nombre de equipo / IP en la red */
export const llevaRed = (tipo) => llevaCaracteristicas(tipo) || ['IMPRESORA', 'SWITCH'].includes((tipo || '').trim().toUpperCase());

/** Un componente sin serial se guarda con un código interno (SSN-XXXXXXXX): en pantalla se muestra "Sin serial" */
export const serialVisible = (e) => (e?.sinSerial ? 'Sin serial' : e?.serial || '');

export const CATEGORIAS = [
  { key: '', label: 'Todo' },
  { key: 'equipos', label: 'Equipos de cómputo' },
  { key: 'componentes', label: 'Componentes y periféricos' },
];

/** Campos de características (equipos_detalles) en el orden en que se muestran */
export const CARACTERISTICAS = [
  { key: 'procesador', label: 'Procesador', max: 100, ancho: 'sm:col-span-2' },
  { key: 'ram', label: 'Memoria RAM', max: 30, placeholder: '8 GB' },
  { key: 'tipoMemoria', label: 'Tipo de memoria', max: 30, placeholder: 'DDR4' },
  { key: 'discos', label: 'Cantidad de discos', max: 10, placeholder: '1' },
  { key: 'tipoDisco', label: 'Tipo de disco', max: 30, placeholder: 'SSD / HDD / NVMe' },
  { key: 'tamanoDisco', label: 'Tamaño total de disco', max: 30, placeholder: '500 GB' },
  { key: 'so', label: 'Sistema operativo', max: 100, placeholder: 'Windows 11 Pro' },
];

export const hoyISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function Campo({ label, children, className }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
