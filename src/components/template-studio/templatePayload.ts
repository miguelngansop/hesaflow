import type { TemplatePayload } from '../../services/templateService';
import type { DocumentTemplate } from '../../types/template';

type EditablePart = Pick<TemplatePayload, 'name' | 'description' | 'fields' | 'table_fields'>;

/** What the studio saves. The order of the lists is the order of the fields. */
export const toPayload = (template: DocumentTemplate): EditablePart => ({
  name: template.name.trim(),
  description: template.description ?? '',
  fields: template.fields.map(({ id: _id, ...field }, i) => ({ ...field, order_index: i })),
  table_fields: template.table_fields.map(({ id: _id, ...column }, i) => ({ ...column, order_index: i })),
});

/** Text that changes only when there is something to save. */
export const serialize = (template: DocumentTemplate): string => JSON.stringify(toPayload(template));
