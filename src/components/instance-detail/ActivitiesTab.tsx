import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle } from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { instanceService } from '../../services/instanceService';
import type { InstanceActivity } from '../../types/instance';
import ActivityList from '../ui/ActivityList';
import EmptyState from '../ui/EmptyState';
import IndeterminateBar from '../ui/IndeterminateBar';
import Pagination from '../ui/Pagination';
import Section from '../ui/Section';

const PER_PAGE = 15;

/** Latest events of an instance. */
const ActivitiesTab: React.FC<{ instanceId: number }> = ({ instanceId }) => {
  const [activities, setActivities] = useState<InstanceActivity[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let stale = false;
    instanceService
      .listActivities(instanceId)
      .then(loaded => !stale && setActivities(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, [instanceId]);

  if (error) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
  if (!activities) return <IndeterminateBar label="Chargement du journal…" />;
  if (activities.length === 0) {
    return <EmptyState icon={Activity} title="Aucune activité" message="Les évènements de l'instance apparaîtront ici." />;
  }

  return (
    <Section flush icon={Activity} title="Journal d'activité" subtitle="Les évènements les plus récents d'abord">
      <ActivityList activities={activities.slice((page - 1) * PER_PAGE, page * PER_PAGE)} />
      <Pagination page={page} perPage={PER_PAGE} total={activities.length} onChange={setPage} />
    </Section>
  );
};

export default ActivitiesTab;
