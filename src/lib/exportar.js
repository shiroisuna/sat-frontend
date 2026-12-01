/**
 * Exporta filas a un archivo que Excel abre directamente (CSV con BOM UTF-8 y separador ';', el de Excel en español).
 *  - La primera línea "sep=;" fuerza el separador sin depender de la configuración regional.
 *  - Los decimales salen con coma, para que Excel los lea como número y no como fecha.
 *  - Los textos que empiezan por = + @ (o - seguido de letra) llevan una comilla delante: evita que Excel los ejecute como fórmula.
 */
function celda(v) {
  if (v === null || v === undefined) return '';
  let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  if (/^[=+@\t\r]|^-(?![\d.,])/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** columnas: [{ label, valor: (fila) => texto|número }] */
export function descargarExcel(nombre, columnas, filas) {
  const lineas = ['sep=;', columnas.map((c) => celda(c.label)).join(';'), ...filas.map((f) => columnas.map((c) => celda(c.valor(f))).join(';'))];
  const blob = new Blob([`﻿${lineas.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nombre}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
