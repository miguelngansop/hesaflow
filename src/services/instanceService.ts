import type {
  ExtractionSource,
  FieldValidation,
  InstanceActivity,
  InstanceExtraction,
  InstanceModel,
} from '../types/instance';
import { assertValidDocument, UPLOAD_TIMEOUT_MS } from './fileService';
import { apiRequest, toQuery } from './http';

interface Page {
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

/** Largest page the API accepts. */
const MAX_PER_PAGE = 100;

export interface CreateInstancePayload {
  name: string;
  description?: string;
  category?: string;
}

export interface UpdateExtractionPayload {
  status?: 'completed' | 'invalid' | 'cancelled';
  extracted_data?: Record<string, unknown>;
  validation_result?: Record<string, FieldValidation>;
}

export interface InstanceUploadResult {
  file_id: string;
  filename: string;
  instance_id: number;
  extraction_id: number;
  status: string;
  message: string;
}

export const instanceService = {
  async list(): Promise<InstanceModel[]> {
    const { instances } = await apiRequest<Page & { instances: InstanceModel[] }>(
      `/api/instances${toQuery({ per_page: MAX_PER_PAGE })}`,
    );
    return instances;
  },

  get(instanceId: number): Promise<InstanceModel> {
    return apiRequest(`/api/instances/${instanceId}`);
  },

  /** Creates an instance from a template: its fields are copied, not linked. */
  create(templateId: number, payload: CreateInstancePayload): Promise<InstanceModel> {
    return apiRequest(`/api/instances${toQuery({ template_id: templateId })}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  remove(instanceId: number): Promise<void> {
    return apiRequest(`/api/instances/${instanceId}`, { method: 'DELETE' });
  },

  /** Every extraction of an instance, newest first. */
  async listExtractions(instanceId: number): Promise<InstanceExtraction[]> {
    const fetchPage = (page: number) =>
      apiRequest<Page & { extractions: InstanceExtraction[] }>(
        `/api/instances/${instanceId}/extractions${toQuery({ page, per_page: MAX_PER_PAGE })}`,
      );

    const first = await fetchPage(1);
    const others = await Promise.all(
      Array.from({ length: Math.max(0, first.total_pages - 1) }, (_, i) => fetchPage(i + 2)),
    );
    return [first, ...others]
      .flatMap(result => result.extractions)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  },

  /** The most recent extractions of an instance. */
  async listLatestExtractions(instanceId: number, limit: number): Promise<InstanceExtraction[]> {
    const { extractions } = await apiRequest<Page & { extractions: InstanceExtraction[] }>(
      `/api/instances/${instanceId}/extractions${toQuery({ per_page: limit })}`,
    );
    return extractions;
  },

  /** Current state of one extraction (polled while the worker runs). */
  getExtraction(instanceId: number, extractionId: number): Promise<InstanceExtraction> {
    return apiRequest(`/api/instances/${instanceId}/extractions/${extractionId}/status`, { retries: 0 });
  },

  updateExtraction(extractionId: number, payload: UpdateExtractionPayload): Promise<InstanceExtraction> {
    return apiRequest(`/api/extractions/${extractionId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  removeExtraction(instanceId: number, extractionId: number): Promise<void> {
    return apiRequest(`/api/instances/${instanceId}/extractions/${extractionId}`, { method: 'DELETE' });
  },

  /** Sends a document to an instance and starts its extraction. */
  uploadDocument(
    instanceId: number,
    file: File,
    source: ExtractionSource = 'manual',
  ): Promise<InstanceUploadResult> {
    assertValidDocument(file);
    const body = new FormData();
    body.append('file', file);
    body.append('source', source);
    return apiRequest(`/api/instances/${instanceId}/upload`, {
      method: 'POST',
      body,
      timeout: UPLOAD_TIMEOUT_MS,
    });
  },

  async listActivities(instanceId: number): Promise<InstanceActivity[]> {
    const { activities } = await apiRequest<Page & { activities: InstanceActivity[] }>(
      `/api/instances/${instanceId}/activities${toQuery({ per_page: MAX_PER_PAGE })}`,
    );
    return activities;
  },

  /** Latest activities, all instances together. */
  async listRecentActivities(limit: number): Promise<InstanceActivity[]> {
    const { activities } = await apiRequest<{ activities: InstanceActivity[] }>(
      `/api/activities/recent${toQuery({ limit })}`,
    );
    return activities;
  },
};
