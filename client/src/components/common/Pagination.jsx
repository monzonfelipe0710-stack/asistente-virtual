import { useState } from "react";

export default function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-1 px-4 py-3 border-t border-line">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="inline-flex items-center min-h-11 px-4 text-sm font-medium rounded-lg text-muted hover:bg-mist disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
      >
        Anterior
      </button>
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`dots-${i}`} className="px-2 text-sm text-muted">...</span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            aria-current={p === currentPage ? "page" : undefined}
            aria-label={`Página ${p}`}
            className={`inline-flex items-center justify-center min-h-11 min-w-11 text-sm font-medium rounded-lg cursor-pointer transition-colors duration-200 ${
              p === currentPage
                ? "bg-primary text-paper shadow-sm"
                : "text-muted hover:bg-mist"
            }`}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="inline-flex items-center min-h-11 px-4 text-sm font-medium rounded-lg text-muted hover:bg-mist disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
      >
        Siguiente
      </button>
    </nav>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePagination(items, pageSize = 5) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(Math.ceil(items.length / pageSize), 1);
  const safePage = Math.min(page, totalPages);
  const paginatedItems = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  return { page: safePage, totalPages, paginatedItems, setPage };
}
