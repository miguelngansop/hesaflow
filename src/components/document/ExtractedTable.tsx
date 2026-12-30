import React from 'react';
import { displayValue } from '../../lib/extractedData';
import type { FieldLocation, TableRow } from '../../types/instance';
import type { HighlightRequest } from './documentHighlight';

interface ExtractedTableProps {
  columns: string[];
  rows: TableRow[];
  /** One box per row, in the same order. */
  locations?: Array<FieldLocation | null>;
  /** Called with the cell under the pointer, so it can be shown in the document. */
  onHover?: (highlight: HighlightRequest | null) => void;
}

/** Longer texts wrap, so that the usual four columns fit in the panel. */
const LONG_TEXT = 20;
const cellWidth = (text: string) => (text.length > LONG_TEXT ? 'min-w-[8rem]' : 'whitespace-nowrap');

/** Line items read in a document. */
const ExtractedTable: React.FC<ExtractedTableProps> = ({ columns, rows, locations, onHover }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-slate-100 dark:border-slate-800">
          {columns.map(column => (
            <th
              key={column}
              className="whitespace-nowrap px-2 py-2 text-left first:pl-3 last:pr-3 font-medium text-slate-500 dark:text-gray-400"
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-50 dark:divide-slate-800" onMouseLeave={() => onHover?.(null)}>
        {rows.map((row, i) => {
          const cells = columns.map(column => displayValue(row[column]));
          // The longest text is the easiest to find: it stands for an empty cell.
          const anchor = cells.reduce((longest, cell) => (cell.length > longest.length ? cell : longest), '');
          return (
            <tr key={i} className="transition-colors hover:bg-blue-50/50 dark:hover:bg-blue-950/30">
              {cells.map((cell, c) => (
                <td
                  key={columns[c]}
                  onMouseEnter={() =>
                    onHover?.({ key: `row:${i}:${columns[c]}`, text: cell || anchor, bbox: locations?.[i] })
                  }
                  className={`px-2 py-2 text-slate-700 first:pl-3 last:pr-3 dark:text-gray-200 ${cellWidth(cell)}`}
                >
                  {cell || <span className="text-slate-300 dark:text-gray-600">—</span>}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

export default ExtractedTable;
