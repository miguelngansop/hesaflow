import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, User as UserIcon } from 'lucide-react';
import { useSnackbar } from '../contexts/SnackbarContext';
import { errorMessage } from '../lib/errors';
import { accountService, type Account } from '../services/accountService';
import { ACCOUNT_TABS, toAccountTab } from './account/accountTabs';
import BillingTab from './account/BillingTab';
import { displayName } from './account/displayName';
import OverviewTab from './account/OverviewTab';
import ProfileTab from './account/ProfileTab';
import SecurityTab from './account/SecurityTab';
import { useAuth } from './auth/AuthProvider';
import EmptyState from './ui/EmptyState';
import IndeterminateBar from './ui/IndeterminateBar';
import PageHeader from './ui/PageHeader';

const AccountScreen: React.FC = () => {
  const { user, signOut } = useAuth();
  const { showSuccess } = useSnackbar();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toAccountTab(searchParams.get('tab'));
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    accountService
      .get()
      .then(loaded => !stale && setAccount(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, []);

  // Stripe sends the user back here after a payment.
  const isBackFromPayment = searchParams.get('payment') === 'success';
  useEffect(() => {
    if (!isBackFromPayment) return;
    showSuccess('Merci ! Votre abonnement est enregistré.');
    setSearchParams({ tab: 'billing' }, { replace: true });
  }, [isBackFromPayment, setSearchParams, showSuccess]);

  if (!user) return null;

  const leave = async () => {
    await signOut();
    navigate('/login');
  };

  const renderTab = () => {
    // These two only need the session.
    if (tab === 'profile') return <ProfileTab user={user} />;
    if (tab === 'security') return <SecurityTab onSignOut={leave} />;

    if (error) return <EmptyState icon={AlertTriangle} title="Compte indisponible" message={error} />;
    if (!account) return <IndeterminateBar label="Chargement de votre compte…" />;
    return tab === 'billing' ? <BillingTab account={account} /> : <OverviewTab account={account} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader
        icon={UserIcon}
        title={displayName(user)}
        subtitle={[account?.tenants[0]?.name, user.email].filter(Boolean).join(', ')}
      />
      <div className="mx-auto max-w-5xl px-4 py-6 lg:px-8 lg:py-8">
        <nav className="scrollbar-hide mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
          {ACCOUNT_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSearchParams({ tab: id }, { replace: true })}
              aria-current={tab === id ? 'page' : undefined}
              className={`-mb-px flex flex-shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === id
                  ? 'border-blue-600 text-blue-700 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-gray-400 dark:hover:text-gray-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
        {renderTab()}
      </div>
    </div>
  );
};

export default AccountScreen;
