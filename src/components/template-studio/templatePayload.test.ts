import { describe, expect, it } from 'vitest';
import type { DocumentTemplate, TemplateField } from '../../types/template';
import { serialize, toPayload } from './templatePayload';

const field = (id: number, name: string): TemplateField => ({ id, name, type: 'text', required: false, order_index: 9 });

const template = (changes: Partial<DocumentTemplate> = {}): DocumentTemplate => ({
  id: 1,
  name: ' Facture ',
  category: 'Facturation',
  status: 'active',
  tags: [],
  is_system: false,
  created_at: '2026-01-01T10:00:00Z',
  fields: [field(12, 'Total'), field(3, 'Date')],
  table_fields: [],
  ...changes,
});

describe('template draft', () => {
  it('sends the fields in the order of the screen, without their ids', () => {
    const { name, fields } = toPayload(template());
    expect(name).toBe('Facture');
    expect(fields.map(({ name: label, order_index }) => [label, order_index])).toEqual([
      ['Total', 0],
      ['Date', 1],
    ]);
    expect(fields.every(sent => !('id' in sent))).toBe(true);
  });

  it('has something to save only when the content changes', () => {
    const saved = serialize(template());
    expect(serialize(template({ updated_at: '2026-02-01T10:00:00Z' }))).toBe(saved);
    expect(serialize(template({ fields: [field(3, 'Date'), field(12, 'Total')] }))).not.toBe(saved);
  });
});
