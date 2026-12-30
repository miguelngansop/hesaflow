import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ExternalLink, Receipt } from 'lucide-react';
import { formatPrice, getPlan } from '../../config/plans';
import { useSnackbar } from '../../contexts/SnackbarContext';
import { formatDate } from '../../lib/dates';
import { errorMessage } from '../../lib/errors';
import { accountService, currentPlanOf, type Account, type BillingInvoice } from '../../services/accountService';
import Button from '../ui/Button';
import IndeterminateBar from '../ui/IndeterminateBar';
import Section from '../ui/Section';
import { buttonClass, linkClass } from '../ui/styles';

/** Subscription and invoice statuses of Stripe. */
const SUBSCRIPTION_STATUS: Record<string, string> = {
  active: 'Actif',
  trialing: "Période d'essai",
  past_due: 'Paiement en retard',
  unpaid: 'Impayé',
  canceled: 'Résilié',
  incomplete: 'Paiement à terminer',
};
const INVOICE_STATUS: Record<string, string> = {
  paid: 'Payée',
  open: 'À payer',
  draft: 'Brouillon',
  void: 'Annulée',
  uncollectible: 'Impayée',
};

const Invoices: React.FC<{ invoices: BillingInvoice[] }> = ({ invoices }) => (
  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
    {invoices.map(invoice => {
      const url = invoice.invoice_pdf ?? invoice.hosted_invoice_url;
      return (
        <li key={invoice.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-6">
          <div>
            <p className="font-medium text-slate-900 dark:text-gray-100">{invoice.plan_name}</p>
            <p className="text-slate-500 dark:text-gray-400">{formatDate(invoice.created_at)}</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="tabular-nums text-slate-900 dark:text-gray-100">
              {formatPrice(invoice.amount_cents / 100, invoice.currency)}
            </span>
            <span className="text-slate-500 dark:text-gray-400">{INVOICE_STATUS[invoice.status] ?? invoice.status}</span>
            {url && (
              <a href={url} target="_blank" rel="noreferrer" className={linkClass}>
                Ouvrir
              </a>
            )}
          </div>
        </li>
      );
    })}
  </ul>
);

const BillingTab: React.FC<{ account: Account }> = ({ account }) => {
  const { showError } = useSnackbar();
  const { subscription } = account;
  const plan = getPlan(currentPlanOf(account));
  const [invoices, setInvoices] = useState<BillingInvoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  useEffect(() => {
    let stale = false;
    accountService
      .listInvoices()
      .then(loaded => !stale && setInvoices(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, []);

  const openPortal = async () => {
    setIsOpeningPortal(true);
    try {
      window.location.assign(await accountService.createPortalUrl());
    } catch (reason) {
      showError(errorMessage(reason));
      setIsOpeningPortal(false);
    }
  };

  const renderInvoices = () => {
    if (error) return <p role="alert" className="p-6 text-sm text-red-600 dark:text-red-400">{error}</p>;
    if (!invoices) {
      return (
        <div className="p-6">
          <IndeterminateBar label="Chargement…" />
        </div>
      );
    }
    if (invoices.length === 0) {
      return <p className="p-6 text-center text-sm text-slate-500 dark:text-gray-400">Aucune facture.</p>;
    }
    return <Invoices invoices={invoices} />;
  };

  return (
    <div className="space-y-6">
      <Section
        icon={CreditCard}
        title={`Forfait ${plan.name}`}
        subtitle={subscription ? (SUBSCRIPTION_STATUS[subscription.status] ?? subscription.status) : 'Sans abonnement'}
        action={
          <div className="flex gap-2">
            {subscription && (
              <Button variant="secondary" icon={ExternalLink} busy={isOpeningPortal} onClick={openPortal}>
                Gérer l'abonnement
              </Button>
            )}
            <Link to="/pricing" className={buttonClass('primary')}>
              Voir les forfaits
            </Link>
          </div>
        }
      >
        <p className="text-sm text-slate-600 dark:text-gray-300">
          {plan.monthlyPrice > 0 ? `${formatPrice(plan.monthlyPrice)} par mois.` : 'Sans frais.'}
          {subscription?.trial_end &&
            subscription.status === 'trialing' &&
            ` Essai jusqu'au ${formatDate(subscription.trial_end)}.`}
          {subscription?.cancel_at_period_end && " L'abonnement s'arrêtera à la fin de la période en cours."}
        </p>
      </Section>
      <Section flush icon={Receipt} title="Factures">
        {renderInvoices()}
      </Section>
    </div>
  );
};

export default BillingTab;
