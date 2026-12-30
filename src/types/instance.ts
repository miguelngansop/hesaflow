/** Shapes returned by the instances API (`/api/instances/**`). */

import type { FieldType } from './template';

export type InstanceStatus = 'draft' | 'active' | 'inactive';
/** `invalid`: read, but a required field is missing. `error`: the reading failed. */
export type ExtractionStatus = 'processing' | 'completed' | 'invalid' | 'error' | 'cancelled';
export type ExtractionSource = 'manual' | 'api' | 'batch';

export interface InstanceField {
  id: number;
  name: string;
  type: FieldType;
  required: boolean;
  default_value?: string | null;
  options?: string[] | Record<string, unknown> | null;
  description?: string | null;
  order_index: number;
}

export interface InstanceTableField {
  id: number;
  name: string;
  type: FieldType;
  required: boolean;
  width?: number;
  description?: string | null;
  order_index: number;
}

export interface InstanceModel {
  id: number;
  name: string;
  description?: string | null;
  status: InstanceStatus;
  /** Template copied when the instance was created (kept for traceability). */
  original_template_id?: number | null;
  original_template_name?: string | null;
  tags: string[];
  category?: string | null;
  created_at: string;
  updated_at?: string | null;
  created_by?: string | null;
  extraction_count: number;
  last_extraction_date?: string | null;
  /** The instance owns its fields: editing the template does not change them. */
  fields?: InstanceField[] | null;
  table_fields?: InstanceTableField[] | null;
}

/** Box in thousandths (0–1000) of the upright page, estimated by the vision model. */
export interface FieldLocation {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type TableRow = Record<string, unknown>;

/** What the reader reported about a document. Each entry may be absent. */
interface ExtractionMetadata {
  pages?: number;
  /** Long documents are only read up to a limit. */
  pages_read?: number;
  /** Average of the scores the model gave. */
  confidence_score?: number | null;
  field_locations?: Record<string, FieldLocation>;
  /** One box per row of `extracted_data.table_data`, in the same order. */
  table_row_locations?: Array<FieldLocation | null>;
  /** Required fields that were not found: the extraction is then `invalid`. */
  missing_fields?: string[];
  provider?: string;
  model?: string;
  /** Sentence to show when the reading failed. */
  error?: string;
}

export interface FieldValidation {
  isValid: boolean;
  isEdited: boolean;
  confidence: number | null;
}

export interface InstanceExtraction {
  id: number;
  instance_id: number;
  file_id: string;
  filename: string;
  status: ExtractionStatus;
  extracted_data?: Record<string, unknown> | null;
  /** From 0 to 1, only for the fields the model scored. */
  confidence_scores?: Record<string, number> | null;
  validation_result?: Record<string, FieldValidation> | null;
  extraction_metadata?: ExtractionMetadata | null;
  file_size: number;
  file_type: string;
  page_count?: number | null;
  source: ExtractionSource;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
}

export type ActivityType =
  | 'instance_created'
  | 'instance_updated'
  | 'document_uploaded'
  | 'extraction_completed'
  | 'extraction_failed'
  | 'extraction_updated'
  | 'extraction_deleted';

export interface InstanceActivity {
  id: number;
  instance_id: number;
  activity_type: ActivityType;
  title: string;
  description?: string | null;
  extraction_id?: number | null;
  actor?: string | null;
  created_at: string;
}

/** Statuses after which the worker no longer changes an extraction. */
export const isFinished = (status: ExtractionStatus): boolean => status !== 'processing';
