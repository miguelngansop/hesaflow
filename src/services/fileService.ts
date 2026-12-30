import { APIError, apiFetch, apiRequest } from './http';

const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_DOCUMENT_SIZE_MB = 10;

/** Reason why a document cannot be sent, or `null` when it is fine. */
export function validateDocument(file: Pick<File, 'type' | 'size'>): string | null {
  if (!ACCEPTED_DOCUMENT_TYPES.includes(file.type)) {
    return 'Type de fichier non supporté. Utilisez PDF, JPG ou PNG.';
  }
  if (file.size > MAX_DOCUMENT_SIZE_MB * 1024 * 1024) {
    return `Fichier trop volumineux (${MAX_DOCUMENT_SIZE_MB} Mo maximum).`;
  }
  return null;
}

export function assertValidDocument(file: File): void {
  const problem = validateDocument(file);
  if (problem) throw new APIError(problem, 400);
}

/** Uploads can be slow on a weak connection. */
export const UPLOAD_TIMEOUT_MS = 120_000;

export interface UploadedFile {
  file_id: string;
  filename: string;
  file_size: number;
  mime_type: string;
}

/** Stores a document on its own, without starting an extraction. */
export async function uploadDocument(file: File): Promise<UploadedFile> {
  assertValidDocument(file);
  const body = new FormData();
  body.append('file', file);
  return apiRequest<UploadedFile>('/api/uploads', { method: 'POST', body, timeout: UPLOAD_TIMEOUT_MS });
}

/** Files need the user's token, so they are fetched and never linked directly. */
export async function fetchDocument(fileId: string): Promise<Blob> {
  const response = await apiFetch(`/api/files/${encodeURIComponent(fileId)}`, { timeout: UPLOAD_TIMEOUT_MS });
  return response.blob();
}

export async function downloadDocument(fileId: string, filename: string): Promise<void> {
  saveBlob(await fetchDocument(fileId), filename);
}

/** Offers a blob to the user as a file download. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Let the browser start the download before the URL is released.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
