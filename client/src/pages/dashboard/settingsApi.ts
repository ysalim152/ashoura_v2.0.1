export interface AppSettings {
  associationName: string;
  supportEmail: string;
  phone: string;
  address: string;
  website: string;
  siret: string;
  maxSessionsPerUser: number;
  cancellationWindow: number;
  allowGuests: boolean;
  annualFee: number;
  enableTournaments: boolean;
  enableEquipments: boolean;
  enableEmailNotifications: boolean;
  publicSchedule: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  openRegistration: boolean;
  logRetentionDays: number;
  adminRegistrationCode?: string;
  coachRegistrationCode?: string;
  memberRegistrationCode?: string;
}

/**
 * Fetch application-wide settings
 */
export async function getAppSettings(token: string): Promise<AppSettings> {
  const response = await fetch('/api/settings', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new Error('Impossible de charger les paramètres');
  }
  return response.json();
}

/**
 * Save application-wide settings
 */
export async function saveAppSettings(token: string, settings: AppSettings): Promise<AppSettings> {
  const response = await fetch('/api/settings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(settings),
  });
  if (!response.ok) {
    throw new Error('Impossible de sauvegarder les paramètres');
  }
  return response.json();
}
