import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import toast from 'react-hot-toast';
import {
  Calendar,
  Users,
  Clock,
  Plus,
  Check,
  X,
  FileText,
  Trash2,
  UserCheck,
  Search,
  CheckSquare,
  MessageSquare,
  Percent,
  Activity,
  Award,
  ChevronRight,
  TrendingUp,
  History,
  Download
} from 'lucide-react';
import {
  getAvailableSessions,
  getSessionParticipants,
  updateAttendance,
  createSession,
  updateSession,
  deleteSession,
  NewSessionData
} from './sessionApi';
import { getActivities } from './activityApi';
import { SessionFeedbackModal } from './SessionFeedbackModal';
import { MemberAttendanceHistoryModal } from './MemberAttendanceHistoryModal';
import { exportAttendancePdfReport } from '../../utils/pdfReport';

export function CoachDashboard() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();

  // Search and status filters
  const [sessionSearch, setSessionSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'past'>('all');

  // Modals & Panels state
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [isPlanningModalOpen, setIsPlanningModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackModalSessionId, setFeedbackModalSessionId] = useState<number | null>(null);
  const [feedbackModalUserId, setFeedbackModalUserId] = useState<number | null>(null);
  const [historyMember, setHistoryMember] = useState<{ id: number; name: string; email?: string } | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<number | null>(null);

  const handleExportSessionPdf = async (session: any, existingParticipants?: any[]) => {
    try {
      setIsExportingPdf(session.id);
      let partsList = existingParticipants;
      if (!partsList && token) {
        partsList = await getSessionParticipants(session.id, token);
      }
      exportAttendancePdfReport(session, partsList || []);
      toast.success('Rapport PDF de présence généré avec succès !');
    } catch (err: any) {
      toast.error('Erreur lors de la génération du rapport PDF.');
    } finally {
      setIsExportingPdf(null);
    }
  };

  // Form State for Session Planning
  const [newSession, setNewSession] = useState<Partial<NewSessionData>>({
    activityId: 0,
    title: '',
    description: '',
    sessionDate: '',
    durationMinutes: 90,
    location: '',
    maxParticipants: 20,
    level: 'Tous niveaux',
    status: 'Planifiée'
  });

  // Form State for Editing Notes/Feedback
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [sessionNotes, setSessionNotes] = useState('');

  // 1. Data Fetching
  const { data: allSessions, isLoading: loadingSessions } = useQuery({
    queryKey: ['coach-sessions'],
    queryFn: () => getAvailableSessions(token || undefined, true), // include past sessions
    enabled: !!token
  });

  const { data: activities } = useQuery({
    queryKey: ['coach-activities'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token
  });

  // Fetch participants for the currently selected session
  const { data: participants, isLoading: loadingParticipants } = useQuery({
    queryKey: ['session-participants', selectedSessionId],
    queryFn: () => {
      if (!selectedSessionId) return Promise.resolve([]);
      return getSessionParticipants(selectedSessionId);
    },
    enabled: !!selectedSessionId
  });

  // 2. Mutations
  const attendanceMutation = useMutation({
    mutationFn: ({ sessionId, userId, status }: { sessionId: number; userId: number; status: string }) => {
      if (!token) throw new Error('No token available');
      return updateAttendance({ sessionId, userId, status, token });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session-participants', selectedSessionId] });
      queryClient.invalidateQueries({ queryKey: ['coach-sessions'] });
    }
  });

  const planSessionMutation = useMutation({
    mutationFn: (sessionData: NewSessionData) => {
      if (!token) throw new Error('No token available');
      return createSession({ sessionData, token });
    },
    onSuccess: () => {
      setIsPlanningModalOpen(false);
      setNewSession({
        activityId: 0,
        title: '',
        description: '',
        sessionDate: '',
        durationMinutes: 90,
        location: '',
        maxParticipants: 20,
        level: 'Tous niveaux',
        status: 'Planifiée'
      });
      queryClient.invalidateQueries({ queryKey: ['coach-sessions'] });
    }
  });

  const saveNotesMutation = useMutation({
    mutationFn: ({ sessionId, description }: { sessionId: number; description: string }) => {
      if (!token) throw new Error('No token available');
      return updateSession({ sessionId, sessionData: { description }, token });
    },
    onSuccess: () => {
      setIsNoteModalOpen(false);
      setEditingSessionId(null);
      setSessionNotes('');
      queryClient.invalidateQueries({ queryKey: ['coach-sessions'] });
    }
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('No token available');
      return deleteSession({ sessionId, token });
    },
    onSuccess: (_, deletedSessionId) => {
      queryClient.invalidateQueries({ queryKey: ['coach-sessions'] });
      if (selectedSessionId === deletedSessionId) {
        setSelectedSessionId(null);
      }
    }
  });

  // Filter sessions coached by the current user
  const myCoachedSessions = allSessions?.filter(s => s.coach_id === user?.id) || [];

  // Derived stats
  const totalCoachedSessions = myCoachedSessions.length;
  const totalParticipantsInCoachedSessions = myCoachedSessions.reduce((sum, s) => sum + (s.participant_count || 0), 0);

  // Handlers
  const handleAttendanceChange = (userId: number, currentStatus: string, newStatus: string) => {
    if (!selectedSessionId) return;
    const finalStatus = currentStatus === newStatus ? 'registered' : newStatus; // toggle back to registered if clicked again
    attendanceMutation.mutate({ sessionId: selectedSessionId, userId, status: finalStatus });
  };

  const handleMarkAllPresent = () => {
    if (!selectedSessionId || !participants || participants.length === 0) return;
    const eligible = participants.filter(p => p.status !== 'present');
    if (eligible.length === 0) {
      toast.error("Tous les adhérents sont déjà marqués présents.");
      return;
    }
    
    eligible.forEach(p => {
      attendanceMutation.mutate({
        sessionId: selectedSessionId,
        userId: p.id,
        status: 'present'
      });
    });
    toast.success(`${eligible.length} adhérents ont été marqués présents !`);
  };

  const handlePlanSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSession.activityId || !newSession.title || !newSession.sessionDate) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    const sessionData: NewSessionData = {
      activityId: Number(newSession.activityId),
      title: newSession.title,
      description: newSession.description || '',
      sessionDate: new Date(newSession.sessionDate).toISOString(),
      durationMinutes: newSession.durationMinutes ? Number(newSession.durationMinutes) : null,
      location: newSession.location || '',
      maxParticipants: newSession.maxParticipants ? Number(newSession.maxParticipants) : null,
      coachId: user?.id,
      level: newSession.level || 'Tous niveaux',
      status: newSession.status || 'Planifiée'
    };
    planSessionMutation.mutate(sessionData);
  };

  const handleOpenNotes = (session: any) => {
    setEditingSessionId(session.id);
    setSessionNotes(session.description || '');
    setIsNoteModalOpen(true);
  };

  const handleSaveNotes = () => {
    if (editingSessionId === null) return;
    saveNotesMutation.mutate({ sessionId: editingSessionId, description: sessionNotes });
  };

  // Filter function with upcoming/past status check
  const now = new Date();
  const upcomingSessions = myCoachedSessions.filter(s => new Date(s.session_date).getTime() >= now.getTime());
  const pastSessions = myCoachedSessions.filter(s => new Date(s.session_date).getTime() < now.getTime());
  const upcomingSessionsCount = upcomingSessions.length;
  const pastSessionsCount = pastSessions.length;

  const filteredSessions = myCoachedSessions.filter(s => {
    const sessionDate = new Date(s.session_date);
    const matchesSearch = s.title.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      s.location?.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      s.activity_name?.toLowerCase().includes(sessionSearch.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'upcoming') {
      return sessionDate.getTime() >= now.getTime();
    } else if (statusFilter === 'past') {
      return sessionDate.getTime() < now.getTime();
    }
    return true;
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-50 to-emerald-50 p-6 rounded-2xl border border-teal-100/50 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-8 h-8 text-teal-600 animate-pulse" />
            Espace Encadreur / Coach
          </h1>
          <p className="text-gray-600 mt-1">
            Bonjour, coach <span className="font-semibold text-gray-800">{user?.first_name} {user?.last_name}</span>. Gérez vos séances et effectuez l'appel des adhérents.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            onClick={() => setIsPlanningModalOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Nouveau créneau
          </Button>
          <Button
            onClick={() => {
              setFeedbackModalSessionId(selectedSessionId);
              setFeedbackModalUserId(null);
              setIsFeedbackModalOpen(true);
            }}
            variant="outline"
            className="border-teal-600 text-teal-700 hover:bg-teal-50 font-medium shadow-sm transition-all flex items-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" />
            Feedback Individuel
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        {/* Card 1: Total coached sessions */}
        <Card className="p-5 border-l-4 border-l-teal-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Séances</span>
              <Calendar className="w-5 h-5 text-teal-500" />
            </div>
            <h3 className="text-3xl font-black text-gray-900">{totalCoachedSessions}</h3>
          </div>
          <p className="text-xs text-gray-500 mt-2">Séances enregistrées à votre actif</p>
        </Card>

        {/* Card 2: Accumulation of bookings */}
        <Card className="p-5 border-l-4 border-l-indigo-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Cumul Réservations</span>
              <Users className="w-5 h-5 text-indigo-500" />
            </div>
            <h3 className="text-3xl font-black text-gray-900">{totalParticipantsInCoachedSessions}</h3>
          </div>
          <p className="text-xs text-gray-500 mt-2">Membres inscrits au cumul</p>
        </Card>

        {/* Card 3: Upcoming sessions */}
        <Card className="p-5 border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Séances à venir</span>
              <Activity className="w-5 h-5 text-emerald-500" />
            </div>
            <h3 className="text-3xl font-black text-gray-900">{upcomingSessionsCount}</h3>
          </div>
          <p className="text-xs text-gray-500 mt-2">Entraînements futurs programmés</p>
        </Card>

        {/* Card 4: Past sessions */}
        <Card className="p-5 border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Séances complétées</span>
              <Award className="w-5 h-5 text-amber-500" />
            </div>
            <h3 className="text-3xl font-black text-gray-900">{pastSessionsCount}</h3>
          </div>
          <p className="text-xs text-gray-500 mt-2">Historique d'entraînements</p>
        </Card>
      </div>

      {/* Search and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-1.5">
            <Calendar className="w-5 h-5 text-teal-600" />
            Entraînements & Émargement
          </h2>
          <p className="text-xs text-gray-500">Filtrer, organiser et faire l'appel de vos séances.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
          {/* Status Tabs Selector */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 gap-1">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Toutes ({myCoachedSessions.length})
            </button>
            <button
              onClick={() => setStatusFilter('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === 'upcoming'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              À venir ({upcomingSessionsCount})
            </button>
            <button
              onClick={() => setStatusFilter('past')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                statusFilter === 'past'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Passées ({pastSessionsCount})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher par titre, lieu ou sport..."
              value={sessionSearch}
              onChange={e => setSessionSearch(e.target.value)}
              className="pl-9 pr-4 py-2 w-full text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Main Content: List & Details Panel */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Sessions List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-800">
              Séances programmées
            </h3>
            <span className="text-xs bg-teal-50 text-teal-700 px-2 py-1 rounded-full font-semibold">
              {filteredSessions.length} séance(s)
            </span>
          </div>

          {loadingSessions ? (
            <div className="py-12 text-center text-gray-500">Chargement des séances...</div>
          ) : filteredSessions.length === 0 ? (
            <Card className="p-8 text-center text-gray-500">
              <Calendar className="w-10 h-10 mx-auto text-gray-300 mb-3" />
              <p className="font-semibold">Aucune séance trouvée</p>
              <p className="text-xs text-gray-400 mt-1">Vous n'avez pas encore planifié d'entraînements, ou votre recherche ne correspond à rien.</p>
              <Button
                onClick={() => setIsPlanningModalOpen(true)}
                variant="outline"
                className="mt-4 border-teal-500 text-teal-600 hover:bg-teal-50 text-xs font-semibold"
              >
                Planifier ma première séance
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredSessions.map(session => {
                const sessionDate = new Date(session.session_date);
                const isPast = sessionDate.getTime() < Date.now();
                const isToday = sessionDate.toDateString() === now.toDateString();
                const participantCount = session.participant_count || 0;
                const maxParticipants = session.max_participants || 20;
                const fillPercentage = Math.min(100, Math.round((participantCount / maxParticipants) * 100));

                return (
                  <Card
                    key={session.id}
                    className={`p-5 transition-all hover:shadow-md border-l-4 ${
                      selectedSessionId === session.id
                        ? 'border-l-indigo-600 bg-indigo-50/10 border-indigo-200'
                        : isPast
                        ? 'border-l-gray-400 bg-gray-50/50 opacity-90'
                        : isToday
                        ? 'border-l-teal-500 bg-teal-50/10'
                        : 'border-l-emerald-500'
                    } flex flex-col md:flex-row md:items-center justify-between gap-4`}
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                          {session.activity_name}
                        </span>
                        {session.level && (
                          <span className="text-[10px] font-bold bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded">
                            {session.level}
                          </span>
                        )}
                        {isToday && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded flex items-center gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Aujourd'hui
                          </span>
                        )}
                        {isPast ? (
                          <span className="text-[10px] font-semibold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                            Terminée
                          </span>
                        ) : !isToday && (
                          <span className="text-[10px] font-semibold bg-green-50 text-green-700 px-1.5 py-0.5 rounded">
                            Planifiée
                          </span>
                        )}
                      </div>
                      
                      <h3 className="text-lg font-bold text-gray-900 truncate">{session.title}</h3>
                      
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {sessionDate.toLocaleDateString('fr-FR', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {session.duration_minutes || 90} min
                        </span>
                        <span className="font-medium text-gray-700">
                          Lieu : {session.location || 'Terrain principal'}
                        </span>
                      </div>

                      {session.description && (
                        <p className="text-xs text-gray-600 italic line-clamp-1 mt-1 bg-gray-50 p-1.5 rounded border border-gray-100">
                          "{session.description}"
                        </p>
                      )}

                      {/* Interactive Seat Occupancy Progress Bar */}
                      <div className="pt-1.5 w-full max-w-md">
                        <div className="flex justify-between items-center text-[10px] text-gray-400 font-bold mb-1">
                          <span>Adhérents inscrits</span>
                          <span className="text-gray-700">{participantCount} / {maxParticipants} places ({fillPercentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              fillPercentage >= 95
                                ? 'bg-red-500'
                                : fillPercentage >= 75
                                ? 'bg-amber-500'
                                : 'bg-teal-500'
                            }`}
                            style={{ width: `${fillPercentage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Buttons */}
                    <div className="flex md:flex-col lg:flex-row gap-2 shrink-0 self-end md:self-center">
                      <Button
                        onClick={() => setSelectedSessionId(session.id)}
                        size="sm"
                        className={`text-xs font-semibold shadow-xs ${
                          selectedSessionId === session.id
                            ? 'bg-teal-600 hover:bg-teal-700 text-white font-bold ring-2 ring-teal-300'
                            : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/80'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5 mr-1.5 text-teal-600" />
                        Présence ({participantCount})
                      </Button>

                      <Button
                        onClick={() => handleExportSessionPdf(session)}
                        disabled={isExportingPdf === session.id}
                        size="sm"
                        variant="outline"
                        className="text-xs font-semibold hover:bg-slate-100 text-slate-700 border-slate-200/80 flex items-center gap-1.5"
                        title="Exporter le rapport d'émargement et de présence au format PDF"
                      >
                        <Download className={`w-3.5 h-3.5 text-teal-600 ${isExportingPdf === session.id ? 'animate-bounce' : ''}`} />
                        Rapport PDF
                      </Button>

                      <Button
                        onClick={() => handleOpenNotes(session)}
                        size="sm"
                        variant="outline"
                        className="text-xs font-semibold hover:border-teal-400 text-teal-700 hover:text-teal-800"
                      >
                        <FileText className="w-3.5 h-3.5 mr-1.5" />
                        Notes
                      </Button>

                      <Button
                        onClick={() => {
                          if (confirm('Êtes-vous sûr de vouloir supprimer cet entraînement ?')) {
                            deleteSessionMutation.mutate(session.id);
                          }
                        }}
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar Attendance Panel / Detail View */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
            <CheckSquare className="w-5 h-5 text-indigo-600" />
            Détail de l'Émargement
          </h3>

          {!selectedSessionId ? (
            <Card className="p-8 text-center text-gray-400 flex flex-col items-center justify-center h-96 bg-white border border-gray-100">
              <Users className="w-12 h-12 text-gray-300 mb-3" />
              <p className="font-semibold text-gray-600 text-sm">Aucune séance sélectionnée</p>
              <p className="text-xs text-gray-400 max-w-xs mt-1">
                Cliquez sur le bouton <strong>"Émargement"</strong> d'une séance à gauche pour faire l'appel en temps réel.
              </p>
            </Card>
          ) : (
            <Card className="p-5 border border-indigo-100 shadow-md space-y-4 animate-fade-in bg-white rounded-2xl">
              {/* Selected Session Header */}
              {(() => {
                const session = myCoachedSessions.find(s => s.id === selectedSessionId);
                if (!session) return null;
                const presentCount = participants?.filter(p => p.status === 'present').length || 0;
                const absentCount = participants?.filter(p => p.status === 'absent').length || 0;
                const pendingCount = participants?.filter(p => !p.status || p.status === 'registered').length || 0;
                const totalCount = participants?.length || 0;
                const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

                return (
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="min-w-0 flex-1 pr-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                          {session.activity_name}
                        </span>
                        <h3 className="font-extrabold text-gray-900 text-base mt-1 truncate">{session.title}</h3>
                        <p className="text-xs text-gray-500 font-medium">
                          {new Date(session.session_date).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'long',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedSessionId(null)}
                        className="text-gray-400 hover:text-gray-600 p-1 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Dynamic Stats Segment Bar */}
                    <div className="p-3.5 bg-gray-50/50 rounded-xl border border-gray-100 space-y-2.5">
                      <div className="flex justify-between text-xs font-bold text-gray-700">
                        <span>Taux de présence</span>
                        <span className="text-indigo-600">{attendanceRate}%</span>
                      </div>
                      
                      {/* Segmented Progress Bar */}
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
                        <div className="bg-green-500 h-full transition-all duration-300" style={{ width: `${totalCount > 0 ? (presentCount / totalCount) * 100 : 0}%` }}></div>
                        <div className="bg-red-400 h-full transition-all duration-300" style={{ width: `${totalCount > 0 ? (absentCount / totalCount) * 100 : 0}%` }}></div>
                        <div className="bg-amber-400 h-full transition-all duration-300" style={{ width: `${totalCount > 0 ? (pendingCount / totalCount) * 100 : 0}%` }}></div>
                      </div>

                      {/* Small Badges Grid */}
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
                        <div className="p-1 bg-green-50 text-green-700 rounded-lg">
                          {presentCount} Présents
                        </div>
                        <div className="p-1 bg-red-50 text-red-700 rounded-lg">
                          {absentCount} Absents
                        </div>
                        <div className="p-1 bg-amber-50 text-amber-700 rounded-lg">
                          {pendingCount} En attente
                        </div>
                      </div>
                    </div>

                    {/* Export PDF Button */}
                    <Button
                      onClick={() => handleExportSessionPdf(session, participants)}
                      disabled={isExportingPdf === session.id}
                      size="sm"
                      className="w-full bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-2xs"
                    >
                      <Download className={`w-4 h-4 ${isExportingPdf === session.id ? 'animate-bounce' : ''}`} />
                      Exporter Rapport PDF de Présence
                    </Button>

                    {/* Quick Action: Mark All Present */}
                    {pendingCount > 0 && (
                      <Button
                        onClick={handleMarkAllPresent}
                        size="sm"
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-xs"
                      >
                        <Check className="w-4 h-4" />
                        Tout marquer présent ({pendingCount})
                      </Button>
                    )}
                  </div>
                );
              })()}

              <hr className="border-gray-100" />

              {/* Participants List */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Membres inscrits ({participants?.length || 0})
                  </h4>
                  {participants && participants.length > 0 && (
                    <span className="text-[10px] text-gray-400 italic">Cliquez pour changer le statut</span>
                  )}
                </div>

                {loadingParticipants ? (
                  <div className="text-center py-12 text-gray-400 text-xs flex flex-col items-center justify-center gap-2">
                    <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                    Chargement des participants...
                  </div>
                ) : !participants || participants.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-xs italic bg-gray-50/50 rounded-xl border border-dashed border-gray-150">
                    Aucun adhérent n'est inscrit à cette séance pour le moment.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {participants.map(p => {
                      const isPresent = p.status === 'present';
                      const isAbsent = p.status === 'absent';
                      return (
                        <div
                          key={p.id}
                          className={`p-3 border rounded-xl flex items-center justify-between gap-2 transition-all ${
                            isPresent
                              ? 'bg-green-50/40 border-green-100'
                              : isAbsent
                              ? 'bg-red-50/40 border-red-100'
                              : 'bg-gray-50 border-gray-100 hover:bg-gray-100/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-800 truncate">
                              {p.first_name} {p.last_name}
                            </p>
                            <p className="text-[10px] text-gray-500 truncate font-mono">{p.email}</p>
                          </div>

                          {/* Attendance toggle and history buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                setHistoryMember({
                                  id: p.id,
                                  name: `${p.first_name} ${p.last_name}`,
                                  email: p.email
                                })
                              }
                              title="Voir l'historique de présence de ce membre"
                              className="p-1.5 rounded-lg border bg-white border-gray-200 text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 transition-all shadow-3xs"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => {
                                setFeedbackModalSessionId(selectedSessionId);
                                setFeedbackModalUserId(p.id);
                                setIsFeedbackModalOpen(true);
                              }}
                              title="Laisser un feedback privé"
                              className="p-1.5 rounded-lg border bg-white border-gray-200 text-teal-600 hover:border-teal-400 hover:bg-teal-50 transition-all shadow-3xs"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleAttendanceChange(p.id, p.status || 'registered', 'present')}
                              disabled={attendanceMutation.isPending}
                              title="Marquer Présent"
                              className={`p-1.5 rounded-lg border transition-all shadow-3xs ${
                                isPresent
                                  ? 'bg-green-500 border-green-500 text-white font-bold'
                                  : 'bg-white border-gray-200 text-gray-400 hover:border-green-400 hover:text-green-500'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 font-bold" />
                            </button>

                            <button
                              onClick={() => handleAttendanceChange(p.id, p.status || 'registered', 'absent')}
                              disabled={attendanceMutation.isPending}
                              title="Marquer Absent"
                              className={`p-1.5 rounded-lg border transition-all shadow-3xs ${
                                isAbsent
                                  ? 'bg-red-500 border-red-500 text-white font-bold'
                                  : 'bg-white border-gray-200 text-gray-400 hover:border-red-400 hover:text-red-500'
                              }`}
                            >
                              <X className="w-3.5 h-3.5 font-bold" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* MODAL 1: PLANIFIER UNE SÉANCE */}
      {isPlanningModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <Card className="bg-white p-6 max-w-lg w-full rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-1.5">
                <Plus className="w-5 h-5 text-teal-600" />
                Planifier une séance
              </h3>
              <button
                onClick={() => setIsPlanningModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePlanSessionSubmit} className="space-y-4 text-sm">
              {/* Activity select */}
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Sport / Activité *</label>
                <select
                  required
                  value={newSession.activityId}
                  onChange={e => setNewSession({ ...newSession, activityId: Number(e.target.value) })}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Sélectionner un cours / sport --</option>
                  {activities?.map(act => (
                    <option key={act.id} value={act.id}>
                      {act.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title input */}
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Titre de la Séance *</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Entraînement Tactique de Football"
                  value={newSession.title}
                  onChange={e => setNewSession({ ...newSession, title: e.target.value })}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Location */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Lieu</label>
                  <input
                    type="text"
                    placeholder="ex: Stade municipal, terrain A"
                    value={newSession.location}
                    onChange={e => setNewSession({ ...newSession, location: e.target.value })}
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Niveau</label>
                  <select
                    value={newSession.level || 'Tous niveaux'}
                    onChange={e => setNewSession({ ...newSession, level: e.target.value })}
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Tous niveaux">Tous niveaux</option>
                    <option value="Débutant">Débutant</option>
                    <option value="Intermédiaire">Intermédiaire</option>
                    <option value="Avancé / Compétition">Avancé / Compétition</option>
                  </select>
                </div>
              </div>

              {/* Date and duration */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Date & Heure *</label>
                  <input
                    type="datetime-local"
                    required
                    value={newSession.sessionDate}
                    onChange={e => setNewSession({ ...newSession, sessionDate: e.target.value })}
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Durée (minutes)</label>
                  <input
                    type="number"
                    placeholder="90"
                    value={newSession.durationMinutes || ''}
                    onChange={e => setNewSession({ ...newSession, durationMinutes: Number(e.target.value) })}
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Max participants */}
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Nombre maximum de participants</label>
                <input
                  type="number"
                  placeholder="20"
                  value={newSession.maxParticipants || ''}
                  onChange={e => setNewSession({ ...newSession, maxParticipants: Number(e.target.value) })}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Description / Training Notes */}
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Programme de l'entraînement / Consignes</label>
                <textarea
                  placeholder="Saisissez ici le contenu de la séance ou des consignes pour les adhérents..."
                  rows={3}
                  value={newSession.description}
                  onChange={e => setNewSession({ ...newSession, description: e.target.value })}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  onClick={() => setIsPlanningModalOpen(false)}
                  variant="ghost"
                  className="text-gray-500 hover:text-gray-700 font-semibold"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={planSessionMutation.isPending}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                >
                  {planSessionMutation.isPending ? 'Planification...' : 'Planifier la séance'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* MODAL 2: SEANCE NOTES / FEEDBACK */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <Card className="bg-white p-6 max-w-md w-full rounded-2xl shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-teal-600" />
                Notes de Séance & Feedback
              </h3>
              <button
                onClick={() => setIsNoteModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <p className="text-xs text-gray-500">
                Laissez des notes d'entraînement, des consignes ou un bilan de la séance pour informer les adhérents et garder un suivi.
              </p>

              <textarea
                rows={5}
                value={sessionNotes}
                onChange={e => setSessionNotes(e.target.value)}
                placeholder="Consignes tactiques, bilan physique, exercices réalisés..."
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none text-gray-800"
              />

              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => setIsNoteModalOpen(false)}
                  variant="ghost"
                  className="text-gray-500 font-semibold"
                >
                  Fermer
                </Button>
                <Button
                  onClick={handleSaveNotes}
                  disabled={saveNotesMutation.isPending}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                >
                  {saveNotesMutation.isPending ? 'Sauvegarde...' : 'Sauvegarder les notes'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL 3: PRIVATE FEEDBACK PER ATTENDEE */}
      <SessionFeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        sessions={myCoachedSessions}
        initialSessionId={feedbackModalSessionId}
        initialUserId={feedbackModalUserId}
      />

      {/* MODAL 4: MEMBER ATTENDANCE & PARTICIPATION HISTORY */}
      <MemberAttendanceHistoryModal
        isOpen={!!historyMember}
        onClose={() => setHistoryMember(null)}
        member={historyMember}
        token={token}
        onOpenFeedback={(userId) => {
          setFeedbackModalSessionId(selectedSessionId);
          setFeedbackModalUserId(userId);
          setIsFeedbackModalOpen(true);
        }}
      />
    </div>
  );
}
