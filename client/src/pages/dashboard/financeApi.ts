import { HttpError } from "./HttpError";

export interface FinanceTransaction {
  id: number;
  type: 'recette' | 'depense';
  title: string;
  category: string;
  amount: number;
  date: string;
  payment_method: string;
  status: 'Payé' | 'En attente' | 'Annulé';
  reference?: string | null;
  payer_payee?: string | null;
  member_id?: number | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewFinanceData {
  type: 'recette' | 'depense';
  title: string;
  category: string;
  amount: number;
  date: string;
  payment_method: string;
  status: 'Payé' | 'En attente' | 'Annulé';
  reference?: string | null;
  payer_payee?: string | null;
  member_id?: number | null;
  notes?: string | null;
}

/**
 * Fetches all financial transactions.
 */
export const getFinances = async (token: string): Promise<FinanceTransaction[]> => {
  const response = await fetch('/api/finances', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch finances', response.status);
  }
  return response.json();
};

/**
 * Creates a new financial transaction.
 */
export const createFinance = async ({ financeData, token }: { financeData: NewFinanceData; token: string }): Promise<FinanceTransaction> => {
  const response = await fetch('/api/finances', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(financeData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create transaction.', response.status, errorData);
  }
  return response.json();
};

/**
 * Updates an existing transaction.
 */
export const updateFinance = async ({ financeId, financeData, token }: { financeId: number; financeData: Partial<NewFinanceData>; token: string }): Promise<FinanceTransaction> => {
  const response = await fetch(`/api/finances/${financeId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(financeData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update transaction.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes a transaction.
 */
export const deleteFinance = async ({ financeId, token }: { financeId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/finances/${financeId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete transaction.', response.status, errorData);
  }
};
