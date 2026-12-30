import { describe, expect, it } from 'vitest';
import type { InstanceExtraction } from '../../types/instance';
import { markAllValid, toReviewFields, toValidationResult } from './reviewFields';

const extraction = (changes: Partial<InstanceExtraction>): InstanceExtraction => ({
  id: 1,
  instance_id: 1,
  file_id: 'file',
  filename: 'facture.pdf',
  status: 'completed',
  extracted_data: { Total: '99.50', Échéance: null, table_data: [{ Article: 'Papier' }] },
  confidence_scores: { Total: 0.99 },
  file_size: 1,
  file_type: 'application/pdf',
  source: 'manual',
  created_at: '2026-01-01T10:00:00Z',
  ...changes,
});

describe('toReviewFields', () => {
  it('never takes a high score for a human check', () => {
    const [total] = toReviewFields(extraction({}));
    expect(total).toMatchObject({ name: 'Total', confidence: 0.99, isValid: false });
  });

  it('leaves the score empty when the model gave none', () => {
    expect(toReviewFields(extraction({}))[1].confidence).toBeNull();
  });

  it('restores a saved review', () => {
    const validation_result = { Total: { isValid: true, isEdited: true, confidence: 0.99 } };
    const [total, dueDate] = toReviewFields(extraction({ validation_result }));
    expect(total).toMatchObject({ isValid: true, isEdited: true });
    expect(dueDate.isValid).toBe(false);
  });

  it('marks the required fields that were not found', () => {
    const fields = toReviewFields(extraction({ extraction_metadata: { missing_fields: ['Échéance'] } }));
    expect(fields.map(field => field.isMissing)).toEqual([false, true]);
  });
});

it('approving the extraction approves every field and keeps the rest', () => {
  const fields = toReviewFields(extraction({}));
  expect(toValidationResult(markAllValid(fields))).toEqual({
    Total: { isValid: true, isEdited: false, confidence: 0.99 },
    Échéance: { isValid: true, isEdited: false, confidence: null },
  });
});
