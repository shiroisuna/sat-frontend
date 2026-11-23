const dtf = new Intl.DateTimeFormat('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
const tf = new Intl.DateTimeFormat('es-VE', { hour: '2-digit', minute: '2-digit', hour12: true });
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

export const fmtFecha = (d) => (d ? dtf.format(new Date(d)) : '—');
export const fmtHora = (d) => (d ? tf.format(new Date(d)) : '');
export const fmtFechaHora = (d) => (d ? `${fmtFecha(d)}, ${fmtHora(d)}` : '—');

/** "hace 3 horas", "ayer"... */
export function fmtRelativo(d) {
  if (!d) return '';
  const diff = (new Date(d) - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return 'justo ahora';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return fmtFecha(d);
}

/** Horas decimales -> "45 min", "5,2 h", "2 d 3 h" */
export function fmtDuracion(horas) {
  if (horas === null || horas === undefined) return null;
  const h = Number(horas);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 24) return `${h.toLocaleString('es-VE', { maximumFractionDigits: 1 })} h`;
  const d = Math.floor(h / 24);
  const r = Math.round(h % 24);
  return r ? `${d} d ${r} h` : `${d} d`;
}

const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'en']);
const SIGLAS = new Set(['SAP', 'SPI', 'TI', 'IT', 'SST', 'ISO', 'I+D']);

/** "GERENCIA DE PLANTA" -> "Gerencia de Planta"; respeta siglas cortas como RRHH, SAP, TI */
export function capitalizar(s) {
  if (!s || !String(s).trim()) return '';
  return String(s)
    .trim()
    .split(/\s+/)
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && MINUSCULAS.has(lower)) return lower;
      if (SIGLAS.has(w.toUpperCase()) || (w.length <= 5 && !/[aeiouáéíóú]/i.test(w))) return w.toUpperCase(); // sigla
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}
