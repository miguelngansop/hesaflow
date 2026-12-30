import { splitExtractedData } from '../../lib/extractedData';
import type { FieldLocation, FieldValidation, InstanceExtraction } from '../../types/instance';

/** A field of an extraction, as shown to the person who checks it. */
export interface ReviewField {
  name: string;
  value: unknown;
  /** Score given by the model, `null` when it gave none. */
  confidence: number | null;
  /** Checked by a person. A high score is only a hint of what to look at. */
  isValid: boolean;
  isEdited: boolean;
  isMissing: boolean;
  location: FieldLocation | null;
}

/** Fields to review, with what a person already checked. */
export function toReviewFields(extraction: InstanceExtraction): ReviewField[] {
  const { confidence_scores: scores, validation_result: reviewed, extraction_metadata: metadata } = extraction;
  const { fields } = splitExtractedData(extraction.extracted_data);

  return Object.entries(fields).map(([name, value]) => {
    const confidence = scores?.[name] ?? null;
    return {
      name,
      value,
      confidence,
      isValid: reviewed?.[name]?.isValid ?? false,
      isEdited: reviewed?.[name]?.isEdited ?? false,
      isMissing: metadata?.missing_fields?.includes(name) ?? false,
      location: metadata?.field_locations?.[name] ?? null,
    };
  });
}

/** Approving the extraction approves every field. */
export const markAllValid = (fields: ReviewField[]): ReviewField[] =>
  fields.map(field => ({ ...field, isValid: true }));

export const toValidationResult = (fields: ReviewField[]): Record<string, FieldValidation> =>
  Object.fromEntries(
    fields.map(({ name, isValid, isEdited, confidence }) => [name, { isValid, isEdited, confidence }]),
  );
