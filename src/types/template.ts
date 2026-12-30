/** Shapes returned by the templates API (`/api/templates/**`). */

export type TemplateStatus = 'draft' | 'active' | 'inactive';

/** Types a field can have, with their label. */
export const FIELD_TYPES = {
  text: 'Texte',
  number: 'Nombre',
  date: 'Date',
  currency: 'Montant',
  email: 'Courriel',
  phone: 'Téléphone',
  select: 'Sélection',
  checkbox: 'Oui / non',
  textarea: 'Texte long',
} as const;

export type FieldType = keyof typeof FIELD_TYPES;

export interface TemplateField {
  id: number;
  name: string;
  type: FieldType;
  required: boolean;
  default_value?: string | null;
  options?: string[] | null;
  description?: string | null;
  order_index: number;
}

/** What a field and a column have in common, and what the editor changes. */
export type FieldDraft = Pick<TemplateField, 'name' | 'type' | 'required' | 'description'>;

/** A column of the line-item table. */
export interface TemplateTableField {
  id: number;
  name: string;
  type: FieldType;
  required: boolean;
  width: number;
  description?: string | null;
  order_index: number;
}

export interface DocumentTemplate {
  id: number;
  name: string;
  description?: string | null;
  category: string;
  icon_name?: string | null;
  status: TemplateStatus;
  tags: string[];
  /** Provided by Hesaflow to every workspace: it can be used, not changed. */
  is_system: boolean;
  created_at: string;
  updated_at?: string | null;
  created_by?: string | null;
  fields: TemplateField[];
  table_fields: TemplateTableField[];
}

export interface TemplateCategory {
  id: number;
  name: string;
  description?: string | null;
  is_system: boolean;
}
