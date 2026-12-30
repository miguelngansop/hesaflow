import React from 'react';
import { Code } from 'lucide-react';
import type { InstanceModel } from '../../types/instance';
import CodeBlock from '../ui/CodeBlock';
import Section from '../ui/Section';
import APIKeysManager from './APIKeysManager';
import WebhookManager from './WebhookManager';

/** The API answers on its own address, or on the one of this page behind the proxy. */
const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

/** How to use an instance from another program. */
const IntegrationTab: React.FC<{ instance: InstanceModel }> = ({ instance }) => {
  const instanceUrl = `${API_URL}/api/instances/${instance.id}`;

  const sendDocument = `curl -X POST ${instanceUrl}/upload \\
  -H "X-API-Key: $HESAFLOW_API_KEY" \\
  -F "file=@document.pdf"`;

  const readExtractions = `curl ${instanceUrl}/extractions \\
  -H "X-API-Key: $HESAFLOW_API_KEY"`;

  return (
    <div className="space-y-6">
      <Section icon={Code} title="API" subtitle="Envoyez des documents et récupérez les données lues">
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeBlock title="Envoyer un document" code={sendDocument} />
          <CodeBlock title="Récupérer les données lues" code={readExtractions} />
        </div>
      </Section>
      <APIKeysManager instanceId={instance.id} />
      <WebhookManager instanceId={instance.id} />
    </div>
  );
};

export default IntegrationTab;
