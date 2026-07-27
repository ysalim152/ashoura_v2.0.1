import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { 
  getTournaments, 
  getAllTournamentParticipants, 
  getAllTournamentMatches,
  Tournament,
  TournamentMatch,
  TournamentParticipant
} from './tournamentApi';
import { Card, CardContent } from '../../components/ui/card';
import { 
  Trophy, 
  Calendar, 
  Users, 
  TrendingUp, 
  Activity, 
  Clock, 
  UserPlus, 
  AlertCircle
} from 'lucide-react';

interface TournamentsSummaryProps {
  tournaments: Tournament[];
  className?: string;
}

export function TournamentsSummary({ tournaments, className }: TournamentsSummaryProps) {
  const { token } = useAuth();

  // Queries for participants and matches
  const { data: allParticipants, isLoading: loadingParticipants } = useQuery<TournamentParticipant[]>({
    queryKey: ['all-tournament-participants'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllTournamentParticipants(token);
    },
    enabled: !!token,
  });

  const { data: allMatches, isLoading: loadingMatches } = useQuery<TournamentMatch[]>({
    queryKey: ['all-tournament-matches'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllTournamentMatches(token);
    },
    enabled: !!token,
  });

  if (loadingParticipants || loadingMatches) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-32 bg-gray-100 rounded-2xl border border-gray-100" />
        ))}
      </div>
    );
  }

  const participants = allParticipants || [];
  const matches = allMatches || [];

  // --- Calculations ---

  // 1. Total Active Tournaments
  // Active means status is 'Inscriptions' or 'En cours'
  const activeTournaments = tournaments.filter(t => t.status === 'Inscriptions' || t.status === 'En cours');
  const totalActive = activeTournaments.length;
  const inscriptionsCount = tournaments.filter(t => t.status === 'Inscriptions').length;
  const ongoingCount = tournaments.filter(t => t.status === 'En cours').length;

  // 2. Upcoming matches this week
  // Let's assume matches with status 'A venir' or 'En cours' that are scheduled within the next 7 days
  const today = new Date();
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const upcomingMatchesThisWeek = matches.filter(m => {
    if (m.status === 'Terminé') return false;
    
    // If there's a scheduled date, check if it's within the next 7 days
    if (m.scheduled_at) {
      const matchDate = new Date(m.scheduled_at);
      return matchDate >= today && matchDate <= nextWeek;
    }
    
    // If no scheduled date, check if the parent tournament is active / ongoing (default to true for current active matches)
    const parentTournament = tournaments.find(t => t.id === m.tournament_id);
    return parentTournament?.status === 'En cours';
  });

  const upcomingCount = upcomingMatchesThisWeek.length;

  // 3. Registration completion rate
  // Only calculate for tournaments with max_participants limit and in 'Inscriptions' or 'En cours' state
  const registrationTournaments = tournaments.filter(t => t.status === 'Inscriptions' && t.max_participants && t.max_participants > 0);
  
  let totalMaxParticipants = 0;
  let totalRegisteredInOpenTournaments = 0;

  registrationTournaments.forEach(t => {
    const tParts = participants.filter(p => p.tournament_id === t.id);
    totalMaxParticipants += t.max_participants || 0;
    totalRegisteredInOpenTournaments += tParts.length;
  });

  const overallCompletionRate = totalMaxParticipants > 0 
    ? Math.round((totalRegisteredInOpenTournaments / totalMaxParticipants) * 100)
    : 0;

  const totalParticipantsCount = participants.length;

  // Simple next matches list for upcoming preview
  const nextMatchesPreview = upcomingMatchesThisWeek
    .slice(0, 2)
    .map(m => {
      const parentT = tournaments.find(t => t.id === m.tournament_id);
      return {
        id: m.id,
        tournamentName: parentT?.name || 'Tournoi',
        player1: m.player1_name || 'TBD',
        player2: m.player2_name || 'TBD',
        time: m.scheduled_at ? new Date(m.scheduled_at).toLocaleDateString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : 'Non planifié'
      };
    });

  return (
    <div className={`grid gap-4 animate-fade-in ${className || 'grid-cols-1 md:grid-cols-3 gap-6'}`}>
      
      {/* Metric 1: Active Tournaments */}
      <Card className="border border-indigo-100/50 bg-gradient-to-br from-white to-indigo-50/20 shadow-xs rounded-2xl overflow-hidden relative group transition-all duration-300 hover:shadow-md">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600" />
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Compétitions Actives
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-gray-900">{totalActive}</span>
                <span className="text-xs text-gray-400 font-medium">en cours / inscriptions</span>
              </div>
            </div>
            <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span className="text-gray-600 font-medium">Inscriptions : <strong className="text-gray-900">{inscriptionsCount}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
              <span className="text-gray-600 font-medium">Matchs actifs : <strong className="text-gray-900">{ongoingCount}</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metric 2: Upcoming Matches */}
      <Card className="border border-amber-100/50 bg-gradient-to-br from-white to-amber-50/20 shadow-xs rounded-2xl overflow-hidden relative group transition-all duration-300 hover:shadow-md">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Matchs Cette Semaine
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-gray-900">{upcomingCount}</span>
                <span className="text-xs text-gray-400 font-medium">rencontres prévues</span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl text-amber-500 group-hover:scale-110 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
          </div>

          {/* Quick Match Previews */}
          <div className="mt-4 pt-3 border-t border-gray-100 space-y-1.5">
            {nextMatchesPreview.length === 0 ? (
              <p className="text-xs text-gray-500 italic flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-gray-400" />
                Aucun match programmé cette semaine
              </p>
            ) : (
              nextMatchesPreview.map((m, idx) => (
                <div key={m.id || idx} className="flex justify-between items-center text-[10px] bg-white px-2 py-1 rounded border border-gray-50 shadow-xs">
                  <span className="font-semibold text-gray-700 truncate max-w-[120px]">
                    {m.player1} vs {m.player2}
                  </span>
                  <span className="text-gray-400 font-mono text-[9px] shrink-0">
                    {m.time}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Metric 3: Registration Completion */}
      <Card className="border border-emerald-100/50 bg-gradient-to-br from-white to-emerald-50/20 shadow-xs rounded-2xl overflow-hidden relative group transition-all duration-300 hover:shadow-md">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1 flex-1">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Remplissage des Tournois
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-gray-900">
                  {overallCompletionRate}%
                </span>
                <span className="text-xs text-gray-400 font-medium">taux de remplissage moyen</span>
              </div>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          {/* Completion Bar */}
          <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${overallCompletionRate}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-gray-500 font-medium">
              <span>Membres uniques inscrits : <strong>{totalParticipantsCount}</strong></span>
              <span>{totalRegisteredInOpenTournaments}/{totalMaxParticipants} places</span>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
