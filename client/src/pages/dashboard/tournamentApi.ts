import { HttpError } from "./HttpError";

export interface Tournament {
  id: number;
  name: string;
  description: string | null;
  activity_id: number;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  format: string; // 'Elimination directe' or 'Championnat (Round Robin)'
  max_participants: number | null;
  status: string; // 'Inscriptions', 'En cours', 'Terminé', 'Annulé'
  location: string | null;
  price_info: string | null;
  rules: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TournamentParticipant {
  id: number;
  tournament_id: number;
  user_id: number | null;
  player_name: string;
  registered_at: string;
}

export interface TournamentMatch {
  id: number;
  tournament_id: number;
  round: number;
  match_index: number;
  player1_id: number | null;
  player2_id: number | null;
  player1_name: string | null;
  player2_name: string | null;
  score1: number | null;
  score2: number | null;
  winner_id: number | null;
  status: string; // 'A venir', 'En cours', 'Terminé'
  scheduled_at: string | null;
}

export interface NewTournamentData {
  name: string;
  description: string | null;
  activity_id: number;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  format: string;
  max_participants: number | null;
  status: string;
  location: string | null;
  price_info: string | null;
  rules: string | null;
}

export const getTournaments = async (token: string): Promise<Tournament[]> => {
  const response = await fetch('/api/tournaments', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch tournaments', response.status);
  }
  return response.json();
};

export const createTournament = async ({ tournamentData, token }: { tournamentData: NewTournamentData; token: string }): Promise<Tournament> => {
  const response = await fetch('/api/tournaments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(tournamentData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create tournament.', response.status, errorData);
  }
  return response.json();
};

export const updateTournament = async ({ tournamentId, tournamentData, token }: { tournamentId: number; tournamentData: NewTournamentData; token: string }): Promise<Tournament> => {
  const response = await fetch(`/api/tournaments/${tournamentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(tournamentData),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update tournament.', response.status, errorData);
  }
  return response.json();
};

export const deleteTournament = async ({ tournamentId, token }: { tournamentId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/tournaments/${tournamentId}`, {
    method: 'DELETE',
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete tournament.', response.status, errorData);
  }
};

export const getTournamentParticipants = async (tournamentId: number, token: string): Promise<TournamentParticipant[]> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/participants`, {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch tournament participants', response.status);
  }
  return response.json();
};

export const registerParticipant = async ({ tournamentId, user_id, player_name, token }: { tournamentId: number; user_id?: number | null; player_name?: string; token: string }): Promise<TournamentParticipant> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/participants`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ user_id, player_name }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to register participant.', response.status, errorData);
  }
  return response.json();
};

export const unregisterParticipant = async ({ participantId, token }: { participantId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/tournaments/participants/${participantId}`, {
    method: 'DELETE',
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to unregister participant.', response.status, errorData);
  }
};

export const getTournamentMatches = async (tournamentId: number, token: string): Promise<TournamentMatch[]> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/matches`, {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch tournament matches', response.status);
  }
  return response.json();
};

export const generateTournamentMatches = async ({ tournamentId, token }: { tournamentId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/generate-matches`, {
    method: 'POST',
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to generate matches.', response.status, errorData);
  }
};

export const generateNextRound = async ({ tournamentId, token }: { tournamentId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/generate-next-round`, {
    method: 'POST',
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to generate next round.', response.status, errorData);
  }
};

export const updateMatchScore = async ({ tournamentId, matchId, score1, score2, status, token }: { tournamentId: number; matchId: number; score1: number | null; score2: number | null; status?: string; token: string }): Promise<TournamentMatch> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/matches/${matchId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ score1, score2, status }),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update match score.', response.status, errorData);
  }
  return response.json();
};

export const getAllTournamentParticipants = async (token: string): Promise<TournamentParticipant[]> => {
  const response = await fetch('/api/tournaments/all-participants', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch all tournament participants', response.status);
  }
  return response.json();
};

export const getAllTournamentMatches = async (token: string): Promise<TournamentMatch[]> => {
  const response = await fetch('/api/tournaments/all-matches', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch all tournament matches', response.status);
  }
  return response.json();
};

export interface SendRemindersPayload {
  alertType: 'match_date' | 'registration_deadline';
  targetAudience: 'all_members' | 'participants';
  channels: ('email' | 'push')[];
  customMessage: string;
}

export interface SendRemindersResponse {
  success: boolean;
  count: number;
  alertType: string;
  targetAudience: string;
  channels: string[];
  notifiedUsers: {
    user_id: number;
    name: string;
    email: string;
    dispatched: string[];
  }[];
}

export const sendTournamentReminders = async (
  tournamentId: number,
  payload: SendRemindersPayload,
  token: string
): Promise<SendRemindersResponse> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/send-reminders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to dispatch tournament reminders.', response.status, errorData);
  }
  return response.json();
};

export interface BulkInvitePayload {
  leaderIds: number[];
  customMessage: string;
  channels: ('email' | 'push')[];
}

export interface BulkInviteResponse {
  success: boolean;
  count: number;
  channels: string[];
  notifiedLeaders: {
    user_id: number;
    name: string;
    email: string;
    dispatched: string[];
  }[];
}

export const sendTournamentBulkInvite = async (
  tournamentId: number,
  payload: BulkInvitePayload,
  token: string
): Promise<BulkInviteResponse> => {
  const response = await fetch(`/api/tournaments/${tournamentId}/bulk-invite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to send bulk invitations.', response.status, errorData);
  }
  return response.json();
};
