import type { FieldLocation, TableRow } from '../types/instance';
import type {
  DocumentTemplate,
  TemplateCategory,
  TemplateField,
  TemplateStatus,
  TemplateTableField,
} from '../types/template';
import { assertValidDocument } from './fileService';
import { apiRequest, toQuery } from './http';

/** Largest page the API accepts. */
const TEMPLATES_PER_PAGE = 100;

/** Calls that wait for the vision model to read a whole document. */
const AI_TIMEOUT_MS = 300_000;

export interface TemplatePayload {
  name: string;
  description?: string;
  category: string;
  status?: TemplateStatus;
  tags?: string[];
  fields: Omit<TemplateField, 'id'>[];
  table_fields: Omit<TemplateTableField, 'id'>[];
}

export interface FieldSuggestions {
  suggested_fields: Array<Pick<TemplateField, 'name' | 'type' | 'description'>>;
  suggested_table_fields: Array<Pick<TemplateTableField, 'name' | 'type' | 'description'>>;
  confidence: number;
  reasoning: string;
  fields_count: number;
  table_fields_count: number;
}

/** Result of a trial extraction: nothing is stored on the server. */
export interface TrialExtraction {
  extracted_data: Record<string, unknown>;
  table_data: TableRow[];
  confidence_scores: Record<string, number>;
  field_locations?: Record<string, FieldLocation>;
  table_row_locations?: Array<FieldLocation | null>;
  pages: number;
  filename: string;
}

export const templateService = {
  async list(): Promise<DocumentTemplate[]> {
    const { templates } = await apiRequest<{ templates: DocumentTemplate[] }>(
      `/api/templates${toQuery({ per_page: TEMPLATES_PER_PAGE })}`,
    );
    return templates;
  },

  get(templateId: number): Promise<DocumentTemplate> {
    return apiRequest(`/api/templates/${templateId}`);
  },

  create(payload: TemplatePayload): Promise<DocumentTemplate> {
    return apiRequest('/api/templates', { method: 'POST', body: JSON.stringify(payload) });
  },

  update(templateId: number, payload: Partial<TemplatePayload>): Promise<DocumentTemplate> {
    return apiRequest(`/api/templates/${templateId}`, { method: 'PUT', body: JSON.stringify(payload) });
  },

  async remove(templateId: number): Promise<void> {
    await apiRequest(`/api/templates/${templateId}`, { method: 'DELETE' });
  },

  /** Asks the model for fields, from a document that is already uploaded. The server saves them. */
  suggestFields(templateId: number, fileId: string, prompt?: string): Promise<FieldSuggestions> {
    return apiRequest(`/api/templates/${templateId}/suggest-fields-from-upload`, {
      method: 'POST',
      body: JSON.stringify({ file_id: fileId, prompt: prompt || null }),
      timeout: AI_TIMEOUT_MS,
    });
  },

  /** Reads a document with the current fields, to check the template before it is used. */
  tryExtraction(templateId: number, file: File): Promise<TrialExtraction> {
    assertValidDocument(file);
    const body = new FormData();
    body.append('file', file);
    return apiRequest(`/api/templates/${templateId}/extract`, {
      method: 'POST',
      body,
      timeout: AI_TIMEOUT_MS,
    });
  },

  /** Categories of Hesaflow and of the workspace. A new name is created with its template. */
  async listCategories(): Promise<TemplateCategory[]> {
    const { categories } = await apiRequest<{ categories: TemplateCategory[] }>('/api/templates/categories/search');
    return categories;
  },
};
