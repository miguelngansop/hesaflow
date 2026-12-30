/** Plans shown in the app. Prices are charged by Stripe, from the server's settings. */
export type PaidPlan = 'pro' | 'enterprise';
export type PlanCode = 'free' | PaidPlan;

export interface Plan {
  code: PlanCode;
  name: string;
  description: string;
  monthlyPrice: number;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    code: 'free',
    name: 'Gratuit',
    description: 'Parfait pour commencer',
    monthlyPrice: 0,
    features: ['10 documents par mois', '10 pages par document', 'Validation avec surbrillance'],
  },
  {
    code: 'pro',
    name: 'Pro',
    description: 'Pour les entreprises en croissance',
    monthlyPrice: 49,
    features: ['1 000 pages par mois', 'Modèles illimités', 'API et webhooks', 'Support prioritaire'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Pour les grandes organisations',
    monthlyPrice: 199,
    features: ['Pages illimitées', 'Modèles illimités', 'API et webhooks', 'Accompagnement dédié'],
  },
];

export const getPlan = (code: PlanCode): Plan => PLANS.find(plan => plan.code === code) ?? PLANS[0];

/** Amount in the currency's main unit, without useless decimals. */
export const formatPrice = (amount: number, currency = 'USD'): string =>
  new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
