import { Session } from '../../types';
import { HttpError } from './HttpError';

/**
 * Fetches all available sessions.
 */
export const getAvailableSessions = async (token?: string, includePast = false): Promise<Session[]> => {
  const url = `/api/sessions?includePast=${includePast}`;
  const headers: Record<string, string> = {};
  if (token) {
    headers['x-auth-token'] = token;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new HttpError('Network response was not ok', response.status);
  }
  return response.json();
};

/**
 * Fetches the sessions for the currently authenticated user.
 */
export const getMySessions = async (token: string): Promise<Session[]> => {
  const response = await fetch('/api/sessions', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Network response was not ok', response.status);
  }
  return response.json();
};

/**
 * Registers the current user for a specific session.
 */
export const registerForSession = async ({ sessionId, token }: { sessionId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/register`, {
    method: 'POST',
    headers: { 'x-auth-token': token },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to register.', response.status, errorData);
  }
};

/**
 * Unregisters the current user from a specific session.
 */
export const unregisterFromSession = async ({ sessionId, token }: { sessionId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/register`, {
    method: 'DELETE',
    headers: { 'x-auth-token': token },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to unregister.', response.status, errorData);
  }
};

export interface NewSessionData {
  activityId: number;
  title: string;
  description: string;
  sessionDate: string;
  durationMinutes: number | null;
  location: string;
  maxParticipants: number | null;
  coachId?: number | null;
  level?: string | null;
  status?: string | null;
  recurrenceWeeks?: number | null;
}

/**
 * Creates a new session.
 */
export const createSession = async ({ sessionData, token }: { sessionData: NewSessionData; token: string }): Promise<Session> => {
  const response = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(sessionData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create session.', response.status, errorData);
  }
  return response.json(); // Assuming the API returns the created session
};

/**
 * Updates an existing session.
 */
export const updateSession = async ({ sessionId, sessionData, token }: { sessionId: number; sessionData: Partial<NewSessionData>; token: string }): Promise<Session> => {
  const response = await fetch(`/api/sessions/${sessionId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(sessionData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update session.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes a session.
 */
export const deleteSession = async ({ sessionId, token }: { sessionId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete session.', response.status, errorData);
  }
};

export interface SessionParticipant {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  registered_at: string;
  status?: string;
}

/**
 * Updates the attendance status of a participant in a session.
 */
export const updateAttendance = async ({ sessionId, userId, status, token }: { sessionId: number; userId: number; status: string; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/attendance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ userId, status }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update attendance.', response.status, errorData);
  }
};

/**
 * Fetches the participants of a session.
 */
export const getSessionParticipants = async (sessionId: number, token?: string): Promise<SessionParticipant[]> => {
  const headers: Record<string, string> = {};
  if (token) headers['x-auth-token'] = token;
  const response = await fetch(`/api/sessions/${sessionId}/participants`, { headers });
  if (!response.ok) {
    throw new HttpError('Failed to fetch participants', response.status);
  }
  return response.json();
};

/**
 * Registers a member manually to a session.
 */
export const registerMemberManually = async ({ sessionId, userId, token }: { sessionId: number; userId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/register-member`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to register member.', response.status, errorData);
  }
};

/**
 * Unregisters a member manually from a session.
 */
export const unregisterMemberManually = async ({ sessionId, userId, token }: { sessionId: number; userId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/unregister-member`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to unregister member.', response.status, errorData);
  }
};

/**
 * Bulk deletes multiple sessions.
 */
export const bulkDeleteSessions = async ({ sessionIds, token }: { sessionIds: number[]; token: string }): Promise<{ success: boolean; count: number; titles: string[] }> => {
  const response = await fetch('/api/sessions/bulk-delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ sessionIds }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete sessions.', response.status, errorData);
  }
  return response.json();
};

export interface SessionFeedback {
  id: string | number;
  session_id: string | number;
  user_id: string | number;
  coach_id: string | number;
  feedback: string;
  created_at: string;
  updated_at: string;
}

/**
 * Fetches feedback for a specific session.
 * For coaches/admins: returns all feedback for this session.
 * For members: returns their own feedback for this session.
 */
export const getSessionFeedback = async (sessionId: number, token: string): Promise<SessionFeedback[]> => {
  const response = await fetch(`/api/sessions/${sessionId}/feedback`, {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch session feedback.', response.status);
  }
  return response.json();
};

/**
 * Saves (creates/updates) individual feedback for a participant in a session.
 */
export const saveSessionFeedback = async ({
  sessionId,
  userId,
  feedback,
  token,
}: {
  sessionId: number;
  userId: number;
  feedback: string;
  token: string;
}): Promise<void> => {
  const response = await fetch(`/api/sessions/${sessionId}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify({ userId, feedback }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to save feedback.', response.status, errorData);
  }
};

/**
 * Fetches all feedback for a specific attendee.
 */
export const getFeedbackForAttendee = async (token: string, userId?: number): Promise<SessionFeedback[]> => {
  const url = userId ? `/api/members/feedback?userId=${userId}` : '/api/members/feedback';
  const response = await fetch(url, {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch attendee feedback.', response.status);
  }
  return response.json();
};

export interface MemberAttendanceRecord {
  session_id: number;
  title: string;
  activity_name: string;
  session_date: string;
  location?: string;
  coach_name?: string;
  status: string;
  registered_at?: string;
}

/**
 * Fetches attendance participation history for a specific member across all sessions.
 */
export const getMemberAttendanceHistory = async (token: string, userId: number): Promise<MemberAttendanceRecord[]> => {
  const response = await fetch(`/api/members/${userId}/attendance-history`, {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Échec de la récupération de l\'historique de présence.', response.status);
  }
  return response.json();
};