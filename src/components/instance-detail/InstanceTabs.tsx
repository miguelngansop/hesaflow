import React from 'react';
import { Activity, Code, FileText, ListChecks } from 'lucide-react';

const TABS = [
  { id: 'extractions', label: 'Extractions', icon: FileText },
  { id: 'fields', label: 'Champs', icon: ListChecks },
  { id: 'integration', label: 'Intégration', icon: Code },
  { id: 'activities', label: "Journal d'activité", icon: Activity },
] as const;

type InstanceTab = (typeof TABS)[number]['id'];

/** Tab named in the address, or the first one. */
// eslint-disable-next-line react-refresh/only-export-components -- depends on the list above
export const toInstanceTab = (name: string | null): InstanceTab =>
  TABS.find(tab => tab.id === name)?.id ?? 'extractions';

interface InstanceTabsProps {
  activeTab: InstanceTab;
  onTabChange: (tab: InstanceTab) => void;
}

const InstanceTabs: React.FC<InstanceTabsProps> = ({ activeTab, onTabChange }) => (
  <div className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
    <nav className="scrollbar-hide mx-auto flex max-w-7xl overflow-x-auto px-4 lg:px-8">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onTabChange(id)}
          aria-current={activeTab === id ? 'page' : undefined}
          className={`flex flex-shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === id
              ? 'border-slate-900 text-slate-900 dark:border-gray-100 dark:text-gray-100'
              : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-gray-400 dark:hover:border-slate-600 dark:hover:text-gray-200'
          }`}
        >
          <Icon className="h-4 w-4" />
          {label}
        </button>
      ))}
    </nav>
  </div>
);

export default InstanceTabs;
