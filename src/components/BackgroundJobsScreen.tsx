import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, History, Inbox, RefreshCw } from 'lucide-react';
import { useRecentJobs, type Job } from '../hooks/useRecentJobs';
import { formatDateTime, formatDuration } from '../lib/dates';
import { canBeReviewed, EXTRACTION_STATUS } from '../lib/extractionStatus';
import { matchesSearch } from '../lib/text';
import type { ExtractionSource, ExtractionStatus } from '../types/instance';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';
import IndeterminateBar from './ui/IndeterminateBar';
import PageHeader from './ui/PageHeader';
import Pagination from './ui/Pagination';
import SearchInput from './ui/SearchInput';
import StatCard from './ui/StatCard';
import StatusBadge from './ui/StatusBadge';
import { inputClass, linkClass } from './ui/styles';

const PER_PAGE = 15;

const SOURCES: Record<ExtractionSource, string> = { manual: 'Interface', batch: 'Lot', api: 'API' };

const CARDS: Array<{ status: ExtractionStatus; label: string; color: string }> = [
  { status: 'processing', label: 'En cours', color: 'bg-blue-500' },
  { status: 'completed', label: 'Terminés', color: 'bg-emerald-500' },
  { status: 'invalid', label: 'À vérifier', color: 'bg-amber-500' },
  { status: 'error', label: 'Erreurs', color: 'bg-red-500' },
];

const HEADERS = ['Document', 'Instance', 'Statut', 'Source', 'Reçu le', 'Durée'];

const JobRow: React.FC<{ job: Job }> = ({ job }) => (
  <tr className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
    <td className="max-w-[280px] px-4 py-3 pl-6">
      {canBeReviewed(job.status) ? (
        <Link
          to={`/instances/${job.instance_id}/extractions/${job.id}/validate`}
          title={job.filename}
          className={`${linkClass} block truncate`}
        >
          {job.filename}
        </Link>
      ) : (
        <span title={job.filename} className="block truncate font-medium">{job.filename}</span>
      )}
      {job.extraction_metadata?.error && (
        <span title={job.extraction_metadata.error} className="block truncate text-xs text-red-600 dark:text-red-400">
          {job.extraction_metadata.error}
        </span>
      )}
    </td>
    <td className="px-4 py-3">
      <Link to={`/instances/${job.instance_id}`} className="hover:underline">
        {job.instanceName}
      </Link>
    </td>
    <td className="px-4 py-3">
      <StatusBadge status={job.status} />
    </td>
    <td className="px-4 py-3">{SOURCES[job.source]}</td>
    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(job.created_at)}</td>
    <td className="whitespace-nowrap px-4 py-3 pr-6 tabular-nums">
      {formatDuration(job.started_at ?? job.created_at, job.completed_at)}
    </td>
  </tr>
);

/** Latest documents received, for every instance. */
const BackgroundJobsScreen: React.FC = () => {
  const { jobs, error, refresh } = useRecentJobs();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ExtractionStatus | ''>('');
  const [page, setPage] = useState(1);

  const renderContent = () => {
    if (error && !jobs) return <EmptyState icon={AlertTriangle} title="Chargement impossible" message={error} />;
    if (!jobs) return <IndeterminateBar label="Chargement des traitements…" />;
    if (jobs.length === 0) {
      return (
        <EmptyState
          icon={Inbox}
          title="Aucun traitement"
          message="Les documents envoyés à vos instances apparaîtront ici."
          action={<Link to="/instances" className={linkClass}>Aller aux instances</Link>}
        />
      );
    }

    const filtered = jobs.filter(
      job => (!status || job.status === status) && matchesSearch(search, job.filename, job.instanceName),
    );
    const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {CARDS.map(({ status: id, label, color }) => (
            <StatCard
              key={id}
              label={label}
              value={jobs.filter(job => job.status === id).length}
              icon={EXTRACTION_STATUS[id].icon}
              color={color}
            />
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-700 sm:flex-row">
            <SearchInput
              value={search}
              onChange={text => {
                setSearch(text);
                setPage(1);
              }}
              placeholder="Rechercher un document ou une instance"
            />
            <select
              aria-label="Statut"
              value={status}
              onChange={event => {
                setStatus(event.target.value as ExtractionStatus | '');
                setPage(1);
              }}
              className={`${inputClass} sm:w-48`}
            >
              <option value="">Tous les statuts</option>
              {Object.entries(EXTRACTION_STATUS).map(([id, { label }]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-slate-700 dark:text-gray-200">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-gray-400">
                  {HEADERS.map(header => (
                    <th key={header} className="whitespace-nowrap px-4 py-2.5 first:pl-6 last:pr-6">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visible.map(job => (
                  <JobRow key={job.id} job={job} />
                ))}
              </tbody>
            </table>
          </div>
          {visible.length === 0 && (
            <p className="py-12 text-center text-sm text-slate-500 dark:text-gray-400">Aucun résultat.</p>
          )}
          <Pagination page={page} perPage={PER_PAGE} total={filtered.length} onChange={setPage} />
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader
        icon={History}
        title="Traitements"
        subtitle="Les derniers documents reçus, toutes instances confondues"
        action={
          <Button variant="secondary" icon={RefreshCw} onClick={refresh}>
            Actualiser
          </Button>
        }
      />
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{renderContent()}</div>
    </div>
  );
};

export default BackgroundJobsScreen;
