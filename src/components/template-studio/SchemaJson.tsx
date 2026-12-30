import React, { useMemo } from 'react';
import type { DocumentTemplate, FieldDraft } from '../../types/template';
import CodeBlock from '../ui/CodeBlock';

const describe = ({ name, type, required, description }: FieldDraft) => ({ name, type, required, description });

/** Read-only view of the template, for people who document or script it. */
const SchemaJson: React.FC<{ template: DocumentTemplate }> = ({ template }) => {
  const json = useMemo(
    () =>
      JSON.stringify(
        {
          name: template.name,
          fields: template.fields.map(describe),
          table_fields: template.table_fields.map(describe),
        },
        null,
        2,
      ),
    [template],
  );

  return <CodeBlock title="Définition du modèle" code={json} />;
};

export default SchemaJson;
