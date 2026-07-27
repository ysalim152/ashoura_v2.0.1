import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Link } from 'react-router-dom';
import { 
  Loader, 
  X, 
  MessageSquare, 
  Sparkles, 
  Calendar, 
  Activity as ActivityIcon, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  TrendingUp, 
  FileText, 
  ShieldCheck, 
  User, 
  Compass,
  ArrowRight,
  Info
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Session } from '../../types';
import toast from 'react-hot-toast';
import { getMySessions, unregisterFromSession, getFeedbackForAttendee } from './sessionApi';
import { getActivities, getMyActivityRegistrations } from './activityApi';
import PullToRefresh from 'react-pull-to-refresh';

export function Planning() {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();

  // Sub-tabs state: 'sessions' (Mes Séances) or 'activities' (Mes Disciplines)
  const [activeSubTab, setActiveSubTab] = useState<'sessions' | 'activities'>('sessions');
  // Sessions filter: 'all' | 'upcoming' | 'past'
  const [sessionFilter, setSessionFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');

  // Fetch all user booked sessions
  const { data: sessions, isLoading: isSessionsLoading, refetch: refetchSessions } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMySessions(token);
    },
    enabled: !!token,
  });

  // Fetch all coach feedbacks
  const { data: feedbacks } = useQuery({
    queryKey: ['my-feedbacks'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getFeedbackForAttendee(token);
    },
    enabled: !!token,
  });

  // Fetch all activities available in club
  const { data: activities } = useQuery({
    queryKey: ['activities-list'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token,
  });

  // Fetch user's registered disciplines / activities
  const { data: myActivityRegistrations, isLoading: isRegistrationsLoading, refetch: refetchRegistrations } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMyActivityRegistrations(token);
    },
    enabled: !!token,
  });

  // Mutation to cancel a booked session
  const { mutate: handleUnregister, isPending: isRemoving, variables: removingId } = useMutation<
    void, Error, number, { previousSessions: Session[] | undefined }
  >({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return unregisterFromSession({ sessionId, token });
    },
    onMutate: async (sessionId: number) => {
      await queryClient.cancelQueries({ queryKey: ['my-sessions'] });
      const previousSessions = queryClient.getQueryData<Session[]>(['my-sessions']);

      // Optimistic update: temporarily remove session from list
      queryClient.setQueryData<Session[]>(['my-sessions'], (oldData) => {
        if (!oldData) return [];
        return oldData.filter(session => session.id !== sessionId);
      });

      return { previousSessions };
    },
    onError: (err, variables, context) => {
      toast.error(err.message);
      if (context?.previousSessions) {
        queryClient.setQueryData(['my-sessions'], context.previousSessions);
      }
    },
    onSuccess: () => {
      toast.success('Désinscription réussie !');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    }
  });

  const handleRefresh = async () => {
    await Promise.all([
      refetchSessions(),
      refetchRegistrations()
    ]);
  };

  const isLoading = isSessionsLoading || isRegistrationsLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  // Calculate statistics for user
  const now = new Date();
  const upcomingSessions = sessions?.filter(s => new Date(s.session_date) >= now) || [];
  const pastSessions = sessions?.filter(s => new Date(s.session_date) < now) || [];
  const totalTrainedMinutes = pastSessions.reduce((acc, s) => acc + (s.duration_minutes || 0), 0);
  const totalTrainedHours = Math.round((totalTrainedMinutes / 60) * 10) / 10;

  const approvedDisciplines = myActivityRegistrations?.filter(r => r.status === 'approved') || [];
  const pendingDisciplines = myActivityRegistrations?.filter(r => r.status === 'pending') || [];

  // Filter user booked sessions for display
  const displayedSessions = (sessions || []).filter(session => {
    const isUpcoming = new Date(session.session_date) >= now;
    if (sessionFilter === 'upcoming') return isUpcoming;
    if (sessionFilter === 'past') return !isUpcoming;
    return true;
  }).sort((a, b) => {
    // Sort upcoming from nearest to furthest, past from newest to oldest
    const timeA = new Date(a.session_date).getTime();
    const timeB = new Date(b.session_date).getTime();
    if (sessionFilter === 'past') return timeB - timeA; // newer past sessions first
    return timeA - timeB; // nearest upcoming sessions first
  });

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="space-y-6 max-w-6xl mx-auto pb-10">
        
        {/* Module Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-lg border border-indigo-800">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-500 rounded-full blur-3xl opacity-20 pointer-events-none"></div>
          <div className="absolute bottom-0 left-1/3 -mb-10 w-48 h-48 bg-indigo-500 rounded-full blur-3xl opacity-15 pointer-events-none"></div>
          
          <div className="relative z-10 space-y-2">
            <span className="bg-indigo-500/35 border border-indigo-400/30 text-indigo-300 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              Espace Athlète
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Mes Activités & Séances
            </h1>
            <p className="text-indigo-200 text-sm sm:text-base max-w-2xl leading-relaxed">
              Consultez l'historique et l'état de validation de vos adhésions sportives d'une part, et gérez vos réservations de créneaux de séances d'autre part.
            </p>
          </div>

          {/* Sub-tabs Selection */}
          <div className="flex flex-col gap-2 mt-6 border-t border-white/10 pt-5">
            <Button
              onClick={() => setActiveSubTab('sessions')}
              variant={activeSubTab === 'sessions' ? 'default' : 'ghost'}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 w-full justify-start ${
                activeSubTab === 'sessions' 
                  ? 'bg-white text-indigo-950 hover:bg-gray-100 shadow-md' 
                  : 'text-indigo-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4 mr-2 shrink-0" />
              <span>Mes Séances Réservées</span>
              {upcomingSessions.length > 0 && (
                <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {upcomingSessions.length}
                </span>
              )}
            </Button>
            
            <Button
              onClick={() => setActiveSubTab('activities')}
              variant={activeSubTab === 'activities' ? 'default' : 'ghost'}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 w-full justify-start ${
                activeSubTab === 'activities' 
                  ? 'bg-white text-indigo-950 hover:bg-gray-100 shadow-md' 
                  : 'text-indigo-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ActivityIcon className="w-4 h-4 mr-2 shrink-0" />
              <span>Mes Adhésions aux Disciplines</span>
              {pendingDisciplines.length > 0 ? (
                <span className="ml-auto bg-amber-500 text-indigo-950 text-[10px] px-1.5 py-0.5 rounded-full font-bold animate-pulse">
                  {pendingDisciplines.length} en attente
                </span>
              ) : approvedDisciplines.length > 0 ? (
                <span className="ml-auto bg-emerald-500/20 text-emerald-300 text-[10px] px-1.5 py-0.5 rounded-full font-bold border border-emerald-500/30">
                  {approvedDisciplines.length} validée(s)
                </span>
              ) : null}
            </Button>
          </div>
        </div>

        {/* --- STATS GRID --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-white border border-gray-100 shadow-xs flex items-center space-x-3.5 rounded-2xl">
            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">Séances à venir</p>
              <h4 className="text-xl font-black text-gray-900">{upcomingSessions.length}</h4>
            </div>
          </Card>

          <Card className="p-4 bg-white border border-gray-100 shadow-xs flex items-center space-x-3.5 rounded-2xl">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">Entraînements passés</p>
              <h4 className="text-xl font-black text-gray-900">{pastSessions.length}</h4>
            </div>
          </Card>

          <Card className="p-4 bg-white border border-gray-100 shadow-xs flex items-center space-x-3.5 rounded-2xl">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">Volume d'effort</p>
              <h4 className="text-xl font-black text-gray-900">{totalTrainedHours}h <span className="text-xs font-normal text-gray-500">cumulées</span></h4>
            </div>
          </Card>

          <Card className="p-4 bg-white border border-gray-100 shadow-xs flex items-center space-x-3.5 rounded-2xl">
            <div className="p-2.5 bg-violet-50 text-violet-700 rounded-xl">
              <ActivityIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">Disciplines validées</p>
              <h4 className="text-xl font-black text-gray-900">{approvedDisciplines.length} <span className="text-xs font-normal text-gray-500">/ {(myActivityRegistrations || []).length}</span></h4>
            </div>
          </Card>
        </div>

        {/* --- TAB 1: BOOKED SESSIONS --- */}
        {activeSubTab === 'sessions' && (
          <div className="space-y-6">
            
            {/* Filter segments & Navigation Link */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex bg-gray-100 p-1.5 rounded-xl space-x-1.5 self-start shadow-inner border border-gray-200/50">
                <button
                  onClick={() => setSessionFilter('upcoming')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                    sessionFilter === 'upcoming' 
                      ? 'bg-white text-indigo-950 shadow-xs' 
                      : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  À venir ({upcomingSessions.length})
                </button>
                <button
                  onClick={() => setSessionFilter('past')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                    sessionFilter === 'past' 
                      ? 'bg-white text-indigo-950 shadow-xs' 
                      : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  Historique ({pastSessions.length})
                </button>
                <button
                  onClick={() => setSessionFilter('all')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                    sessionFilter === 'all' 
                      ? 'bg-white text-indigo-950 shadow-xs' 
                      : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  Toutes ({sessions?.length || 0})
                </button>
              </div>

              <Link to="/dashboard/activity-signup">
                <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold gap-1.5 shadow-sm text-xs w-full sm:w-auto">
                  <Compass className="w-4 h-4" />
                  Réserver un nouveau créneau →
                </Button>
              </Link>
            </div>

            {/* Booked Sessions List */}
            {!displayedSessions || displayedSessions.length === 0 ? (
              <Card className="p-12 text-center rounded-2xl border border-dashed border-gray-300 bg-white space-y-4">
                <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                  <Calendar className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-gray-800 font-bold">Aucune séance trouvée</p>
                  <p className="text-gray-500 text-sm max-w-sm mx-auto">
                    {sessionFilter === 'upcoming' 
                      ? "Vous n'avez aucune séance de planifiée prochainement. N'hésitez pas à vous inscrire !" 
                      : "Vous n'avez pas encore d'historique de séances enregistrées."}
                  </p>
                </div>
                {sessionFilter === 'upcoming' && (
                  <Link to="/dashboard/activity-signup">
                    <Button size="sm" variant="outline" className="mt-2 text-xs font-semibold rounded-xl text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                      Consulter les créneaux disponibles
                    </Button>
                  </Link>
                )}
              </Card>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {displayedSessions.map((session) => {
                  const myFeedback = feedbacks?.find(
                    (f) => Number(f.session_id) === Number(session.id)
                  );
                  const isUpcoming = new Date(session.session_date) >= now;

                  return (
                    <Card key={session.id} className="p-5 bg-white border border-gray-100 shadow-sm rounded-2xl relative overflow-hidden flex flex-col justify-between">
                      {/* Left border accent colored by activity */}
                      <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-indigo-500"></div>

                      <div className="space-y-4">
                        {/* Header details */}
                        <div className="flex justify-between items-start pl-1.5">
                          <div className="space-y-1">
                            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2 py-0.5 rounded-full">
                              {session.activity_name}
                            </span>
                            <h3 className="text-lg font-extrabold text-gray-900 leading-snug">{session.title}</h3>
                          </div>
                          
                          {/* Cancel Booking Button - Only for upcoming sessions */}
                          {isUpcoming ? (
                            <Button
                              onClick={() => {
                                if (window.confirm(`Êtes-vous sûr de vouloir annuler votre réservation pour la séance : "${session.title}" ?`)) {
                                  handleUnregister(session.id);
                                }
                              }}
                              variant="ghost"
                              size="icon"
                              disabled={isRemoving && removingId === session.id}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl h-8 w-8 transition-colors shrink-0"
                              title="Annuler ma réservation"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          ) : (
                            <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md shrink-0">
                              Séance Passée
                            </span>
                          )}
                        </div>

                        {/* Session details row */}
                        <div className="grid grid-cols-2 gap-3 pl-1.5 text-xs text-gray-600 py-1 bg-gray-50/50 rounded-xl p-2.5">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-gray-400 font-medium">Date & Heure</p>
                              <p className="font-semibold text-gray-800">
                                {new Date(session.session_date).toLocaleDateString('fr-FR', {
                                  weekday: 'short',
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-gray-400 font-medium">Lieu</p>
                              <p className="font-semibold text-gray-850 truncate max-w-[140px]" title={session.location || "Non spécifié"}>
                                {session.location || "Halle des sports"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <TrendingUp className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-gray-400 font-medium">Durée</p>
                              <p className="font-semibold text-gray-800">{session.duration_minutes || 60} mins</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-[10px] text-gray-400 font-medium">Encadrant</p>
                              <p className="font-semibold text-gray-800 truncate max-w-[140px]" title={session.coach_name || "Coach Club"}>
                                {session.coach_name || "Coach Club"}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Session Description & Notes */}
                        {session.description ? (
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-150 pl-1.5">
                            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1">
                              <Info className="w-3.5 h-3.5 text-slate-500" />
                              Programme & Instructions :
                            </h4>
                            <p className="text-xs text-gray-600 leading-relaxed font-medium">
                              {session.description}
                            </p>
                          </div>
                        ) : null}

                        {/* Private individual feedback block */}
                        {myFeedback ? (
                          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 pl-1.5 space-y-1">
                            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                              Conseil Personnel & Bilan Coach :
                            </h4>
                            <p className="text-xs italic leading-relaxed text-indigo-950 font-medium">
                              "{myFeedback.feedback}"
                            </p>
                          </div>
                        ) : null}
                      </div>

                      {/* Coach Note Prompt - If neither programme nor feedback is there */}
                      {!session.description && !myFeedback && (
                        <p className="text-[11px] text-gray-400 italic pl-1.5 mt-3">
                          Aucun bilan ou consigne de préparation saisis pour ce créneau.
                        </p>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- TAB 2: MEMBERSHIPS / DISCIPLINES --- */}
        {activeSubTab === 'activities' && (
          <div className="space-y-6">
            
            {/* Explanatory Info Card */}
            <Card className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl flex items-start space-x-3 text-blue-950">
              <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-blue-900">Fonctionnement des Adhésions Sportives</p>
                <p className="leading-relaxed text-blue-800">
                  L'adhésion à une section sportive (discipline) est obligatoire d'une part, pour que vous puissiez réserver des séances individuelles. Pour chaque discipline sportive, vous devez soumettre un <strong>certificat médical d'aptitude</strong> en cours de validité. Vos documents sont ensuite examinés et approuvés par les gestionnaires du club.
                </p>
              </div>
            </Card>

            {/* List of User Memberships */}
            {!myActivityRegistrations || myActivityRegistrations.length === 0 ? (
              <Card className="p-12 text-center rounded-2xl border border-dashed border-gray-300 bg-white space-y-4">
                <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                  <ActivityIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-gray-800 font-bold">Aucune adhésion en cours</p>
                  <p className="text-gray-500 text-sm max-w-sm mx-auto">
                    Vous n'avez pas encore demandé à adhérer à une section de l'AS Houra. Vous devez être membre d'une discipline pour réserver vos cours.
                  </p>
                </div>
                <Link to="/dashboard/activity-signup">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold">
                    Adhérer à ma première discipline
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {myActivityRegistrations.map((reg) => {
                  // Find full activity details
                  const activityDetails = activities?.find(a => Number(a.id) === Number(reg.activity_id));
                  
                  // Status badge styling helper
                  const getStatusBadge = (status: string) => {
                    switch (status) {
                      case 'approved':
                        return (
                          <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            Dossier Validé
                          </span>
                        );
                      case 'rejected':
                        return (
                          <span className="inline-flex items-center gap-1.5 text-xs bg-red-50 text-red-800 border border-red-200 px-3 py-1 rounded-full font-bold">
                            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                            Dossier Refusé / À corriger
                          </span>
                        );
                      case 'pending':
                      default:
                        return (
                          <span className="inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full font-bold animate-pulse">
                            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                            En attente d'approbation
                          </span>
                        );
                    }
                  };

                  return (
                    <Card key={reg.id} className="p-6 bg-white border border-gray-150 shadow-sm rounded-2xl relative overflow-hidden flex flex-col justify-between">
                      {/* Top Accent Strip with Activity's Color */}
                      <div 
                        className="absolute top-0 left-0 right-0 h-1.5" 
                        style={{ backgroundColor: activityDetails?.color || '#4f46e5' }}
                      />

                      <div className="space-y-4">
                        {/* Title & Status */}
                        <div className="flex justify-between items-start gap-2 pt-1">
                          <div>
                            <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                              {activityDetails?.category || 'Sport'}
                            </p>
                            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight leading-snug">
                              {activityDetails?.name || 'Section Sportive'}
                            </h3>
                          </div>
                          {getStatusBadge(reg.status)}
                        </div>

                        {activityDetails?.description && (
                          <p className="text-xs text-gray-600 leading-relaxed truncate-2-lines">
                            {activityDetails.description}
                          </p>
                        )}

                        {/* Dossier parameter list */}
                        <div className="space-y-2.5 pt-2 border-t border-gray-100 text-xs">
                          <div className="flex justify-between items-center py-1">
                            <span className="text-gray-500 font-medium">Niveau déclaré</span>
                            <span className="font-bold text-gray-800 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                              {reg.level || 'Non précisé'}
                            </span>
                          </div>

                          <div className="flex justify-between items-center py-1">
                            <span className="text-gray-500 font-medium flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-gray-400" />
                              Certificat médical
                            </span>
                            <span className="font-medium text-gray-800 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              Fourni : <span className="font-bold max-w-[120px] truncate" title={reg.medical_certificate}>{reg.medical_certificate || 'Certificat_Medical.pdf'}</span>
                            </span>
                          </div>

                          <div className="flex justify-between items-center py-1">
                            <span className="text-gray-500 font-medium flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
                              Assurance Complémentaire
                            </span>
                            <span className="font-bold text-gray-800">
                              {reg.extra_insurance ? (
                                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">Souscrite (+10€)</span>
                              ) : (
                                <span className="text-gray-500 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">Non souscrite</span>
                              )}
                            </span>
                          </div>

                          {reg.emergency_contact && (
                            <div className="flex justify-between items-center py-1">
                              <span className="text-gray-500 font-medium flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-gray-400" />
                                Contact d'urgence
                              </span>
                              <span className="font-bold text-gray-750 truncate max-w-[160px]" title={reg.emergency_contact}>
                                {reg.emergency_contact}
                              </span>
                            </div>
                          )}

                          {reg.comments && (
                            <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-xl space-y-1 mt-1 text-[11px]">
                              <span className="text-gray-400 font-semibold block uppercase tracking-wider text-[9px]">Votre Commentaire :</span>
                              <p className="text-gray-600 leading-relaxed italic">"{reg.comments}"</p>
                            </div>
                          )}
                        </div>

                        {/* Dossier status detailed guidance */}
                        {reg.status === 'pending' && (
                          <div className="p-3 bg-amber-50/45 border border-amber-200/50 rounded-xl text-[11px] text-amber-900 space-y-1">
                            <span className="font-bold flex items-center gap-1 text-amber-950">
                              <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              Instruction en cours
                            </span>
                            <p className="text-amber-800 leading-relaxed">
                              L'équipe administrative examine votre certificat médical. Dès sa validation, vous pourrez réserver vos places de séances directement dans l'onglet <strong>Mes Séances Réservées</strong> !
                            </p>
                          </div>
                        )}

                        {reg.status === 'rejected' && (
                          <div className="p-3 bg-red-50/50 border border-red-200/50 rounded-xl text-[11px] text-red-900 space-y-1">
                            <span className="font-bold flex items-center gap-1 text-red-950">
                              <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              Action requise
                            </span>
                            <p className="text-red-800 leading-relaxed">
                              Le dossier ou certificat médical a été jugé non conforme. Veuillez contacter le secrétariat de l'AS Houra ou soumettre à nouveau vos pièces.
                            </p>
                          </div>
                        )}

                        {reg.status === 'approved' && (
                          <div className="p-3 bg-emerald-50/45 border border-emerald-200/50 rounded-xl text-[11px] text-emerald-950 space-y-1 flex items-start gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold block text-emerald-950">Accès autorisé aux séances !</span>
                              <p className="text-emerald-800 leading-relaxed">
                                Votre dossier est complet. Vous pouvez réserver n'importe quelle séance programmée de cette discipline.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Redirect CTA to check sessions of this activity */}
                      {reg.status === 'approved' && (
                        <div className="pt-4 border-t border-gray-100 mt-4 flex justify-end">
                          <Button 
                            onClick={() => {
                              setActiveSubTab('sessions');
                              setSessionFilter('upcoming');
                            }}
                            variant="ghost" 
                            size="sm" 
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg py-1 h-auto px-2"
                          >
                            Voir les séances de cette discipline <ArrowRight className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
