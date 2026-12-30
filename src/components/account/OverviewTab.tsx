import React, { useEffect, useState } from 'react';
import { Activity, CreditCard, FileText, Workflow } from 'lucide-react';
import { getPlan } from '../../config/plans';
import { formatDate } from '../../lib/dates';
import { errorMessage } from '../../lib/errors';
import { currentPlanOf, type Account } from '../../services/accountService';
import { instanceService } from '../../services/instanceService';
import type { InstanceActivity } from '../../types/instance';
import ActivityList from '../ui/ActivityList';
import IndeterminateBar from '../ui/IndeterminateBar';
import Section from '../ui/Section';
import StatCard from '../ui/StatCard';

const ACTIVITY_COUNT = 8;

const OverviewTab: React.FC<{ account: Account }> = ({ account }) => {
  const { usage, subscription } = account;
  const [activities, setActivities] = useState<InstanceActivity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    instanceService
      .listRecentActivities(ACTIVITY_COUNT)
      .then(loaded => !stale && setActivities(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, []);

  const renderActivities = () => {
    if (error) return <p role="alert" className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>;
    if (!activities) {
      return (
        <div className="p-6">
          <IndeterminateBar label="Chargement…" />
        </div>
      );
    }
    if (activities.length === 0) {
      return <p className="p-6 text-center text-sm text-slate-500 dark:text-gray-400">Aucune activité pour l'instant.</p>;
    }
    return <ActivityList activities={activities} />;
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Documents reçus" value={usage.documents} icon={FileText} color="bg-blue-600" />
        <StatCard label="Instances" value={usage.instances} icon={Workflow} color="bg-slate-800 dark:bg-slate-700" />
        <StatCard
          label="Forfait"
          value={getPlan(currentPlanOf(account)).name}
          hint={
            subscription?.status === 'trialing' && subscription.trial_end
              ? `Essai jusqu'au ${formatDate(subscription.trial_end)}`
              : undefined
          }
          icon={CreditCard}
          color="bg-emerald-600"
        />
      </div>
      <Section flush icon={Activity} title="Activité récente">
        {renderActivities()}
      </Section>
    </div>
  );
};

export default OverviewTab;
