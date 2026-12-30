import React from 'react';
import { ACTIVITY_ICONS } from '../../lib/activityIcons';
import { formatDateTime } from '../../lib/dates';
import type { InstanceActivity } from '../../types/instance';

const ActivityList: React.FC<{ activities: InstanceActivity[] }> = ({ activities }) => (
  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
    {activities.map(({ id, activity_type, title, description, actor, created_at }) => {
      const { icon: Icon, color } = ACTIVITY_ICONS[activity_type];
      return (
        <li key={id} className="flex gap-3 px-4 py-3 sm:px-6">
          <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${color}`} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-gray-100">{title}</p>
            {description && <p className="truncate text-sm text-slate-500 dark:text-gray-400">{description}</p>}
          </div>
          <div className="flex-shrink-0 text-right text-xs text-slate-500 dark:text-gray-400">
            <p>{formatDateTime(created_at)}</p>
            {actor && <p>{actor}</p>}
          </div>
        </li>
      );
    })}
  </ul>
);

export default ActivityList;
