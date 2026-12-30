import { describe, expect, it } from 'vitest';
import type { InstanceExtraction, InstanceField } from '../../types/instance';
import { fieldColumns, pageCount } from './columns';

const field = (name: string): InstanceField => ({ id: 1, name, type: 'text', required: false, order_index: 0 });
const extraction = (changes: Partial<InstanceExtraction>) => changes as InstanceExtraction;

describe('fieldColumns', () => {
  const extractions = [extraction({ extracted_data: { Total: 12, ancien_champ: 'x', table_data: [{}] } }), extraction({})];
  const columns = fieldColumns([field('Total'), field('numero_facture')], extractions);

  it('lists the fields of the instance, then those only found in the data', () => {
    expect(columns.map(column => column.label)).toEqual(['Total', 'Numero facture', 'Ancien champ']);
  });

  it('gives an empty cell when the document has no value', () => {
    expect(columns[0].value(extractions[0])).toBe('12');
    expect(columns[0].value(extractions[1])).toBe('');
  });
});

it('does not guess a number of pages', () => {
  expect(pageCount(extraction({}))).toBeNull();
  expect(pageCount(extraction({ page_count: 2, extraction_metadata: { pages: 3 } }))).toBe(3);
});
