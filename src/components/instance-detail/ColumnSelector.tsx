import React, { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { matchesSearch } from '../../lib/text';
import Button from '../ui/Button';
import SearchInput from '../ui/SearchInput';
import type { Column } from './columns';

interface ColumnSelectorProps {
  groups: Array<{ title: string; columns: Column[] }>;
  selected: string[];
  onChange: (selected: string[]) => void;
}

const ColumnSelector: React.FC<ColumnSelectorProps> = ({ groups, selected, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const toggle = (keys: string[], isSelected: boolean) =>
    onChange(isSelected ? [...new Set([...selected, ...keys])] : selected.filter(key => !keys.includes(key)));

  const visibleGroups = groups
    .map(group => ({ ...group, columns: group.columns.filter(column => matchesSearch(search, column.label)) }))
    .filter(group => group.columns.length > 0);

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant="secondary"
        icon={SlidersHorizontal}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(open => !open)}
      >
        Colonnes
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-3 dark:border-slate-800">
            <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un champ" />
          </div>
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {visibleGroups.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-400">Aucun champ ne correspond.</p>
            )}
            {visibleGroups.map(({ title, columns }) => {
              const keys = columns.map(column => column.key);
              const isAllSelected = keys.every(key => selected.includes(key));
              return (
                <fieldset key={title} className="py-2">
                  <div className="flex items-center justify-between px-3 py-1 text-xs font-medium">
                    <legend className="float-left text-slate-500 dark:text-gray-400">{title}</legend>
                    <button
                      onClick={() => toggle(keys, !isAllSelected)}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {isAllSelected ? 'Tout retirer' : 'Tout ajouter'}
                    </button>
                  </div>
                  {columns.map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(key)}
                        onChange={event => toggle([key], event.target.checked)}
                      />
                      <span className="truncate" title={label}>
                        {label}
                      </span>
                    </label>
                  ))}
                </fieldset>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ColumnSelector;
