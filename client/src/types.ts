export interface Session {
  id: number;
  title: string;
  description: string | null;
  session_date: string;
  duration_minutes: number | null;
  location: string | null;
  max_participants: number | null;
  level?: string | null;
  status?: string | null;
  activity_name: string;
  activity_id: number;
  coach_id?: number | null;
  coach_first_name?: string | null;
  coach_last_name?: string | null;
  participant_count: number;
}
