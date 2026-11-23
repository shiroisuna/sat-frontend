import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, total, pageSize, onPage, onPageSize }) {
  const desde = total ? (page - 1) * pageSize + 1 : 0;
  const hasta = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <p className="text-muted">
        <b className="text-ink">{desde}–{hasta}</b> de <b className="text-ink">{total}</b>
      </p>
      <div className="flex items-center gap-2">
        <select
          value={pageSize}
          onChange={(e) => onPageSize(Number(e.target.value))}
          className="input w-auto py-1.5"
          aria-label="Filas por página"
        >
          {[10, 20, 50, 100].map((n) => (
            <option key={n} value={n}>{n} / pág.</option>
          ))}
        </select>
        <button className="btn-ghost border border-line p-2" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Anterior">
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-16 text-center tabular-nums">
          {page} / {totalPages}
        </span>
        <button className="btn-ghost border border-line p-2" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Siguiente">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
