import React from 'react';
import { FileText, Files, Upload } from 'lucide-react';
import type { InstanceModel } from '../../types/instance';
import Button from '../ui/Button';
import PageHeader from '../ui/PageHeader';

interface InstanceHeaderProps {
  instance: InstanceModel;
  onNewExtraction: () => void;
  onBatchExtraction: () => void;
}

const InstanceHeader: React.FC<InstanceHeaderProps> = ({ instance, onNewExtraction, onBatchExtraction }) => {
  // The server refuses documents for the others.
  const canReceive = instance.status !== 'inactive';

  return (
    <PageHeader
      icon={FileText}
      title={instance.name}
      subtitle={instance.description || (instance.category ?? 'Instance')}
      action={
        <div className="flex flex-shrink-0 items-center gap-2">
          {!canReceive && <span className="text-sm text-slate-500 dark:text-gray-400">Instance désactivée</span>}
          <Button
            variant="secondary"
            icon={Files}
            onClick={onBatchExtraction}
            disabled={!canReceive}
            title="Envoyer plusieurs documents"
          >
            <span className="hidden sm:inline">Envoyer un lot</span>
          </Button>
          <Button icon={Upload} onClick={onNewExtraction} disabled={!canReceive} title="Envoyer un document">
            <span className="hidden sm:inline">Envoyer un document</span>
          </Button>
        </div>
      }
    />
  );
};

export default InstanceHeader;
