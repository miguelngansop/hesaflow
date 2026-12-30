import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CreditCard } from 'lucide-react';
import { formatPrice, PLANS, type Plan, type PlanCode } from '../config/plans';
import { useSnackbar } from '../contexts/SnackbarContext';
import { errorMessage } from '../lib/errors';
import { accountService, currentPlanOf } from '../services/accountService';
import Button from './ui/Button';
import PageHeader from './ui/PageHeader';
import { linkClass } from './ui/styles';

const PricingScreen: React.FC = () => {
  const { showError } = useSnackbar();
  const [currentPlan, setCurrentPlan] = useState<PlanCode | null>(null);
  const [openingPlan, setOpeningPlan] = useState<PlanCode | null>(null);

  useEffect(() => {
    let stale = false;
    accountService.get().then(
      account => {
        if (!stale) setCurrentPlan(currentPlanOf(account));
      },
      // The plans can be read without knowing the current one.
      () => undefined,
    );
    return () => {
      stale = true;
    };
  }, []);

  const choose = async (code: PlanCode) => {
    if (code === 'free') return;
    setOpeningPlan(code);
    try {
      window.location.assign(await accountService.createCheckoutUrl(code));
    } catch (reason) {
      showError(errorMessage(reason, "Le paiement n'a pas pu être ouvert."));
      setOpeningPlan(null);
    }
  };

  const renderAction = ({ code, name }: Plan) => {
    if (code === currentPlan) {
      return (
        <Button variant="secondary" disabled className="w-full">
          Forfait actuel
        </Button>
      );
    }
    if (code === 'free') return null;
    return (
      <Button
        variant={code === 'pro' ? 'accent' : 'primary'}
        className="w-full"
        busy={openingPlan === code}
        disabled={openingPlan !== null}
        onClick={() => choose(code)}
      >
        Choisir {name}
      </Button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader icon={CreditCard} title="Forfaits" subtitle="Facturation mensuelle, résiliable à tout moment" />
      <div className="mx-auto max-w-6xl px-4 py-8 lg:px-8 lg:py-12">
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map(plan => (
            <article
              key={plan.code}
              className={`flex flex-col rounded-2xl border bg-white p-6 dark:bg-slate-900 ${
                plan.code === 'pro'
                  ? 'border-blue-600 ring-1 ring-blue-600 dark:border-blue-500 dark:ring-blue-500'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-gray-100">{plan.name}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">{plan.description}</p>
              <p className="my-6">
                <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-gray-100">
                  {formatPrice(plan.monthlyPrice)}
                </span>
                <span className="text-sm text-slate-500 dark:text-gray-400"> / mois</span>
              </p>
              <ul className="mb-8 space-y-3 text-sm text-slate-700 dark:text-gray-200">
                {plan.features.map(feature => (
                  <li key={feature} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-auto">{renderAction(plan)}</div>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-slate-500 dark:text-gray-400">
          Une question sur votre volume ou vos documents ?{' '}
          <Link to="/demo" className={linkClass}>
            Écrivez-nous
          </Link>
        </p>
      </div>
    </div>
  );
};

export default PricingScreen;
