import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from './IconButton';

interface PaginationProps {
  page: number;
  perPage: number;
  total: number;
  onChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ page, perPage, total, onChange }) => {
  const pageCount = Math.ceil(total / perPage);
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-sm text-slate-600 dark:border-slate-700 dark:text-gray-300 sm:px-6"
    >
      <span className="tabular-nums">
        {(page - 1) * perPage + 1} à {Math.min(page * perPage, total)} sur {total}
      </span>
      <div className="flex items-center gap-1 tabular-nums">
        <IconButton icon={ChevronLeft} label="Page précédente" onClick={() => onChange(page - 1)} disabled={page <= 1} />
        {page} / {pageCount}
        <IconButton
          icon={ChevronRight}
          label="Page suivante"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
        />
      </div>
    </nav>
  );
};

export default Pagination;
