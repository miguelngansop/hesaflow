import { describe, expect, it } from 'vitest';
import { formatDuration } from './dates';
import { displayValue, splitExtractedData, tableColumns } from './extractedData';
import { formatFileSize, matchesSearch, plural } from './text';

describe('text', () => {
  it('searches without case nor accents', () => {
    expect(matchesSearch('  echeance ', "Date d'Échéance")).toBe(true);
    expect(matchesSearch('total', null, 'Sous-total')).toBe(true);
    expect(matchesSearch('tps', 'TVQ')).toBe(false);
    expect(matchesSearch('', undefined)).toBe(true);
  });

  it('writes counts and sizes in French', () => {
    expect([0, 1, 2].map(count => plural(count, 'champ'))).toEqual(['0 champ', '1 champ', '2 champs']);
    expect(formatFileSize(200)).toBe('1 Ko');
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1,5 Mo');
  });
});

describe('extracted data', () => {
  it('separates the fields from the table', () => {
    const row = { Description: 'Papier' };
    expect(splitExtractedData({ Total: 12, table_data: [row] })).toEqual({ fields: { Total: 12 }, rows: [row] });
    expect(splitExtractedData(null)).toEqual({ fields: {}, rows: [] });
  });

  it('puts the expected columns first and drops those never read', () => {
    expect(tableColumns([{ Prix: 1, Note: 'x' }, { Article: 'A' }], ['Article', 'Taxe', 'Prix'])).toEqual([
      'Article',
      'Prix',
      'Note',
    ]);
  });

  it('shows a missing value as empty, not as text', () => {
    expect([null, undefined, 0, false].map(displayValue)).toEqual(['', '', '0', 'Non']);
  });
});

describe('formatDuration', () => {
  it('needs two dates in the right order', () => {
    expect(formatDuration('2026-01-01T10:00:00Z', '2026-01-01T10:02:05Z')).toBe('2 min 5 s');
    expect(formatDuration('2026-01-01T10:00:00Z', null)).toBe('—');
    expect(formatDuration('2026-01-01T10:00:00Z', '2026-01-01T09:00:00Z')).toBe('—');
  });
});
