/** Excel uses `;` with French settings, and needs the mark to read accents. */
const SEPARATOR = ';';
const BYTE_ORDER_MARK = '\uFEFF';

const isNumber = (text: string): boolean => /^[+-]?[\d\s.,]+$/.test(text);

function escapeCell(text: string): string {
  // Values come from documents: one that starts like a formula must stay text.
  const safe = /^[=+\-@\t\r]/.test(text) && !isNumber(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** CSV file that opens directly in a spreadsheet. */
export function toCsv(headers: string[], rows: string[][]): string {
  return BYTE_ORDER_MARK + [headers, ...rows].map(row => row.map(escapeCell).join(SEPARATOR)).join('\r\n');
}

export const csvBlob = (headers: string[], rows: string[][]): Blob =>
  new Blob([toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
