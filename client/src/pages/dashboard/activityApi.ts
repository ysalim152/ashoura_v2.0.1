import { HttpError } from "./HttpError";
export interface Activity {
  id: number;
  name: string;
  description: string | null;
  color: string;
  category: string | null;
  duration_minutes: number | null;
  max_participants: number | null;
  location: string | null;
  requirements: string | null;
  price_info: string | null;
  status: string | null;
}

/**
 * Fetches all activities.
 */
export const getActivities = async (token: string): Promise<Activity[]> => {
  const response = await fetch('/api/activities', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch activities', response.status);
  }
  return response.json();
};

export interface NewActivityData {
  name: string;
  description: string | null;
  color: string;
  category: string | null;
  duration_minutes: number | null;
  max_participants: number | null;
  location: string | null;
  requirements: string | null;
  price_info: string | null;
  status: string | null;
}

/**
 * Creates a new activity.
 */
export const createActivity = async ({ activityData, token }: { activityData: NewActivityData; token: string }): Promise<Activity> => {
  const response = await fetch('/api/activities', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(activityData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create activity.', response.status, errorData);
  }
  return response.json();
};

/**
 * Updates an existing activity.
 */
export const updateActivity = async ({ activityId, activityData, token }: { activityId: number; activityData: NewActivityData; token: string }): Promise<Activity> => {
  const response = await fetch(`/api/activities/${activityId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(activityData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update activity.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes an activity.
 */
export const deleteActivity = async ({ activityId, token }: { activityId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/activities/${activityId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete activity.', response.status, errorData);
  }
};

export interface ActivityRegistration {
  id: number;
  activity_id: number;
  user_id: number;
  level: string;
  medical_certificate: string;
  extra_insurance: boolean;
  emergency_contact: string | null;
  comments: string | null;
  status: 'pending' | 'approved' | 'rejected';
  registered_at: string;
  payment_status?: 'pending' | 'submitted' | 'validated' | 'rejected';
  payment_method?: 'cash' | 'baridimob' | 'card' | null;
  payment_proof?: string | null;
  payment_amount?: number | null;
  payment_reference?: string | null;
  payment_date?: string | null;
  admin_notes?: string | null;
}

export interface NewActivityRegistrationData {
  level: string;
  medicalCertificate: string;
  extraInsurance: boolean;
  emergencyContact: string;
  comments: string;
}

export const registerForActivity = async ({
  activityId,
  registrationData,
  token,
}: {
  activityId: number;
  registrationData: NewActivityRegistrationData;
  token: string;
}): Promise<ActivityRegistration> => {
  const response = await fetch(`/api/activities/${activityId}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(registrationData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || "Erreur lors de l'inscription à l'activité.", response.status, errorData);
  }
  return response.json();
};

export const getMyActivityRegistrations = async (token: string): Promise<ActivityRegistration[]> => {
  const response = await fetch('/api/activities/registrations/my', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch user activity registrations', response.status);
  }
  return response.json();
};

export const getAllActivityRegistrations = async (token: string): Promise<ActivityRegistration[]> => {
  const response = await fetch('/api/activities/registrations/all', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch all activity registrations', response.status);
  }
  return response.json();
};

export const updateActivityRegistrationStatus = async ({
  registrationId,
  status,
  token,
}: {
  registrationId: number;
  status: 'pending' | 'approved' | 'rejected';
  token: string;
}): Promise<ActivityRegistration> => {
  const response = await fetch(`/api/activities/registrations/${registrationId}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update registration status.', response.status, errorData);
  }
  return response.json();
};

export const submitRegistrationPayment = async ({
  registrationId,
  paymentMethod,
  paymentProof,
  paymentAmount,
  paymentReference,
  token,
}: {
  registrationId: number;
  paymentMethod: 'cash' | 'baridimob' | 'card';
  paymentProof?: string | null;
  paymentAmount?: number;
  paymentReference?: string;
  token: string;
}): Promise<ActivityRegistration> => {
  const response = await fetch(`/api/activities/registrations/${registrationId}/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({
      payment_method: paymentMethod,
      payment_proof: paymentProof,
      payment_amount: paymentAmount,
      payment_reference: paymentReference,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Échec de la soumission du paiement.', response.status, errorData);
  }
  return response.json();
};

export const validateRegistrationPayment = async ({
  registrationId,
  status,
  paymentStatus,
  adminNotes,
  token,
}: {
  registrationId: number;
  status: 'pending' | 'approved' | 'rejected';
  paymentStatus: 'pending' | 'submitted' | 'validated' | 'rejected';
  adminNotes?: string;
  token: string;
}): Promise<ActivityRegistration> => {
  const response = await fetch(`/api/activities/registrations/${registrationId}/validate-payment`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({
      status,
      payment_status: paymentStatus,
      admin_notes: adminNotes,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Échec de la validation du paiement.', response.status, errorData);
  }
  return response.json();
};

export const sendRegistrationPaymentReminder = async ({
  registrationId,
  customNote,
  token,
}: {
  registrationId: number;
  customNote?: string;
  token: string;
}): Promise<any> => {
  const response = await fetch(`/api/activity-registrations/${registrationId}/send-reminder`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({
      customNote,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Échec de l\'envoi du rappel de paiement.', response.status, errorData);
  }
  return response.json();
};

export const triggerOverduePaymentsCheck = async (token: string): Promise<any> => {
  const response = await fetch('/api/admin/trigger-overdue-check', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Échec de l\'exécution du contrôle des impayés.', response.status, errorData);
  }
  return response.json();
};