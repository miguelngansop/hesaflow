import type { PaidPlan, PlanCode } from '../config/plans';
import { apiRequest } from './http';

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: PlanCode;
}

interface Subscription {
  status: string;
  plan: PlanCode;
  trial_end: string | null;
  cancel_at_period_end: boolean;
}

export interface Account {
  user_id: string;
  tenants: Workspace[];
  subscription: Subscription | null;
  usage: { instances: number; documents: number };
}

export interface BillingInvoice {
  id: string;
  invoice_id: string;
  amount_cents: number;
  currency: string;
  status: string;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  plan_name: string;
  hosted_invoice_url: string | null;
  invoice_pdf: string | null;
}

/** Plan of the workspace. The server keeps it in step with the subscription. */
export const currentPlanOf = ({ tenants }: Account): PlanCode => tenants[0]?.plan ?? 'free';

export const accountService = {
  get(): Promise<Account> {
    return apiRequest('/api/saas/me');
  },

  /**
   * Makes sure the signed-in user has a workspace. The server creates it the
   * first time and returns the existing one afterwards.
   */
  async ensureWorkspace(companyName: string): Promise<Workspace> {
    const { tenant } = await apiRequest<{ tenant: Workspace }>('/api/saas/signup', {
      method: 'POST',
      body: JSON.stringify({ company_name: companyName }),
    });
    return tenant;
  },

  async listInvoices(): Promise<BillingInvoice[]> {
    const { invoices } = await apiRequest<{ invoices: BillingInvoice[] }>('/api/saas/billing-history');
    return invoices;
  },

  /** Address of the Stripe page where the plan is paid. */
  async createCheckoutUrl(plan: PaidPlan): Promise<string> {
    const { url } = await apiRequest<{ url: string }>('/api/stripe/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
    return url;
  },

  /** Address of the Stripe page where the card and the subscription are managed. */
  async createPortalUrl(): Promise<string> {
    const { url } = await apiRequest<{ url: string }>('/api/stripe/create-portal-session', { method: 'POST' });
    return url;
  },
};
