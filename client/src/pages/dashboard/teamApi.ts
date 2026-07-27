import { HttpError } from "./HttpError";

export interface Team {
  id: number;
  name: string;
  description: string | null;
  category?: string | null;
  coach_name?: string | null;
  schedule?: string | null;
  division?: string | null;
  max_members?: number | null;
  gender?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewTeamData {
  name: string;
  description: string | null;
  category?: string | null;
  coach_name?: string | null;
  schedule?: string | null;
  division?: string | null;
  max_members?: number | null;
  gender?: string | null;
}

/**
 * Fetches all teams.
 */
export const getTeams = async (token: string): Promise<Team[]> => {
  const response = await fetch('/api/teams', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch teams', response.status);
  }
  return response.json();
};

/**
 * Creates a new team.
 */
export const createTeam = async ({ teamData, token }: { teamData: NewTeamData; token: string }): Promise<Team> => {
  const response = await fetch('/api/teams', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(teamData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create team.', response.status, errorData);
  }
  return response.json();
};

/**
 * Updates an existing team.
 */
export const updateTeam = async ({ teamId, teamData, token }: { teamId: number; teamData: NewTeamData; token: string }): Promise<Team> => {
  const response = await fetch(`/api/teams/${teamId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(teamData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update team.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes a team.
 */
export const deleteTeam = async ({ teamId, token }: { teamId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/teams/${teamId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete team.', response.status, errorData);
  }
};
