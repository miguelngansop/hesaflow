import { displayValue, splitExtractedData } from '../../lib/extractedData';
import { formatDateTime } from '../../lib/dates';
import { EXTRACTION_STATUS } from '../../lib/extractionStatus';
import type { InstanceExtraction, InstanceField } from '../../types/instance';

export interface Column {
  key: string;
  label: string;
  /** Text of the cell, empty when there is nothing. */
  value: (extraction: InstanceExtraction) => string;
}

/** Number of pages, when the server knows it. */
export const pageCount = (extraction: InstanceExtraction): number | null =>
  extraction.extraction_metadata?.pages ?? extraction.page_count ?? null;

export const DOCUMENT_COLUMNS: Column[] = [
  { key: 'document', label: 'Document', value: e => e.filename },
  { key: 'pages', label: 'Pages', value: e => String(pageCount(e) ?? '') },
  { key: 'date', label: 'Reçu le', value: e => formatDateTime(e.created_at) },
  { key: 'status', label: 'Statut', value: e => EXTRACTION_STATUS[e.status].label },
];

export const DEFAULT_COLUMNS = ['document', 'date', 'status'];

/** `numero_facture` reads better as `Numero facture`; other names are left alone. */
const humanize = (name: string): string => {
  if (/[ A-Z]/.test(name)) return name;
  const text = name.replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** One column per field: those of the instance, then others found in the data. */
export function fieldColumns(fields: InstanceField[], extractions: InstanceExtraction[]): Column[] {
  const names = new Set(fields.map(field => field.name));
  for (const extraction of extractions) {
    Object.keys(splitExtractedData(extraction.extracted_data).fields).forEach(name => names.add(name));
  }
  return [...names].map(name => ({
    key: `field:${name}`,
    label: humanize(name),
    value: extraction => displayValue(extraction.extracted_data?.[name]),
  }));
}
