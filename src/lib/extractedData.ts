import type { TableRow } from '../types/instance';

/** Key of `extracted_data` that holds the line items; every other key is a field. */
const TABLE_KEY = 'table_data';

/** Text of an extracted value, empty when there is none. */
export function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/** Separates the fields of an extraction from its table. */
export function splitExtractedData(data: Record<string, unknown> | null | undefined): {
  fields: Record<string, unknown>;
  rows: TableRow[];
} {
  const { [TABLE_KEY]: table, ...fields } = data ?? {};
  return { fields, rows: Array.isArray(table) ? (table as TableRow[]) : [] };
}

/** Columns of a table: the expected ones first, then those only present in the rows. */
export function tableColumns(rows: TableRow[], expected: string[] = []): string[] {
  const present = new Set(rows.flatMap(row => Object.keys(row)));
  return [...new Set([...expected.filter(name => present.has(name)), ...present])];
}
