import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useActivities } from '../contexts/ActivitiesContext';
import { useSnackbar } from '../contexts/SnackbarContext';
import { useInstanceExtractions } from '../hooks/useInstanceExtractions';
import { errorMessage } from '../lib/errors';
import { instanceService, type InstanceUploadResult } from '../services/instanceService';
import type { InstanceModel } from '../types/instance';
import ActivitiesTab from './instance-detail/ActivitiesTab';
import BatchExtractionModal from './instance-detail/BatchExtractionModal';
import ExtractionsTab from './instance-detail/ExtractionsTab';
import FieldsTab from './instance-detail/FieldsTab';
import InstanceHeader from './instance-detail/InstanceHeader';
import InstanceTabs, { toInstanceTab } from './instance-detail/InstanceTabs';
import IntegrationTab from './instance-detail/IntegrationTab';
import NewExtractionModal from './instance-detail/NewExtractionModal';
import EmptyState from './ui/EmptyState';
import FullPageSpinner from './ui/FullPageSpinner';
import { linkClass } from './ui/styles';

const InstanceDetailScreen: React.FC = () => {
  const instanceId = Number(useParams().instanceId);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toInstanceTab(searchParams.get('tab'));

  const { trackExtraction } = useActivities();
  const { showSuccess } = useSnackbar();
  const [instance, setInstance] = useState<InstanceModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { extractions, isLoading, error: extractionsError, reload, removeExtraction } = useInstanceExtractions(instanceId);
  const [openModal, setOpenModal] = useState<'single' | 'batch' | null>(null);

  useEffect(() => {
    let stale = false;
    setInstance(null);
    setError(null);
    instanceService
      .get(instanceId)
      .then(loaded => !stale && setInstance(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, [instanceId]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <EmptyState
          icon={AlertTriangle}
          title="Instance indisponible"
          message={error}
          action={
            <Link to="/instances" className={linkClass}>
              Retour aux instances
            </Link>
          }
        />
      </div>
    );
  }
  if (!instance || isLoading) return <FullPageSpinner />;

  /** Follows an upload in the activity panel, even after leaving this screen. */
  const onUploaded = ({ extraction_id, filename }: InstanceUploadResult) => {
    trackExtraction({ extractionId: extraction_id, instanceId, instanceName: instance.name, filename });
    void reload();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <InstanceHeader
        instance={instance}
        onNewExtraction={() => setOpenModal('single')}
        onBatchExtraction={() => setOpenModal('batch')}
      />
      <InstanceTabs activeTab={tab} onTabChange={next => setSearchParams({ tab: next }, { replace: true })} />

      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">
        {tab === 'extractions' && (
          <ExtractionsTab
            instance={instance}
            extractions={extractions}
            error={extractionsError}
            onDelete={removeExtraction}
            onNewExtraction={() => setOpenModal('single')}
          />
        )}
        {tab === 'fields' && <FieldsTab instance={instance} />}
        {tab === 'integration' && <IntegrationTab instance={instance} />}
        {tab === 'activities' && <ActivitiesTab instanceId={instance.id} />}
      </div>

      {openModal === 'single' && (
        <NewExtractionModal
          instance={instance}
          onClose={() => setOpenModal(null)}
          onUploaded={result => {
            onUploaded(result);
            showSuccess(`Lecture de « ${result.filename} » démarrée.`);
            setOpenModal(null);
          }}
        />
      )}
      {openModal === 'batch' && (
        <BatchExtractionModal instance={instance} onClose={() => setOpenModal(null)} onUploaded={onUploaded} />
      )}
    </div>
  );
};

export default InstanceDetailScreen;
