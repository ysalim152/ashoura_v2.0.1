import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { 
  Loader, Plus, Edit2, Trash2, Users, Search, Filter, Calendar, MapPin, Clock, Check, X, Shield, RefreshCw, AlertCircle, UserCheck, History, Download
} from 'lucide-react';
import { Session } from '../../types';
import toast from 'react-hot-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getAvailableSessions, 
  registerForSession, 
  unregisterFromSession,
  createSession,
  updateSession,
  deleteSession,
  getSessionParticipants,
  registerMemberManually,
  unregisterMemberManually,
  bulkDeleteSessions,
  updateAttendance,
  NewSessionData
} from './sessionApi';
import { getMembers } from './memberApi';
import { getActivities, getMyActivityRegistrations } from './activityApi';
import { HttpError } from './HttpError';
import { MemberAttendanceHistoryModal } from './MemberAttendanceHistoryModal';
import { exportAttendancePdfReport } from '../../utils/pdfReport';

export interface SessionsProps {
  hideHeader?: boolean;
  onSwitchToCatalog?: () => void;
  initialTab?: 'list' | 'create';
}

export function Sessions({ hideHeader = false, onSwitchToCatalog, initialTab }: SessionsProps) {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const isCoach = user?.role === 'coach';
  const isManager = isAdmin || isCoach;

  // Tabs: 'list' (or booking) / 'create'
  const [activeTab, setActiveTab] = useState<'list' | 'create'>(initialTab || 'list');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Interactive filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [coachFilter, setCoachFilter] = useState('');
  const [includePast, setIncludePast] = useState(false);

  // Modal states
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [deletingSession, setDeletingSession] = useState<Session | null>(null);
  const [managingParticipantsSession, setManagingParticipantsSession] = useState<Session | null>(null);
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

  // Manual participant search inside the modal
  const [memberSearch, setMemberSearch] = useState('');

  // Bulk selection states
  const [selectedSessionIds, setSelectedSessionIds] = useState<number[]>([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // 1. Queries
  const { data: sessions, isLoading: isLoadingSessions } = useQuery({
    queryKey: ['sessions', includePast],
    queryFn: () => getAvailableSessions(token, includePast),
    enabled: !!token,
  });

  const { data: mySessions } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAvailableSessions(token, true); // Get all sessions, we can check registrations on frontend
    },
    enabled: !!token,
  });

  const { data: activities } = useQuery({
    queryKey: ['activities'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token,
  });

  const { data: myActivityRegistrations } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMyActivityRegistrations(token);
    },
    enabled: !!token,
  });

  const { data: membersData } = useQuery({
    queryKey: ['members-coaches-list'],
    queryFn: () => {
      if (!token) return Promise.resolve({ members: [], totalPages: 1, currentPage: 1 });
      return getMembers(token, 1, 100);
    },
    enabled: !!token && isManager,
  });

  // Query for session participants
  const { 
    data: participants, 
    refetch: refetchParticipants, 
    isLoading: isLoadingParticipants 
  } = useQuery({
    queryKey: ['session-participants', managingParticipantsSession?.id],
    queryFn: () => {
      if (!managingParticipantsSession) return Promise.resolve([]);
      return getSessionParticipants(managingParticipantsSession.id);
    },
    enabled: !!managingParticipantsSession,
  });

  // Query for searching members to manually register them
  const { data: searchedMembersData } = useQuery({
    queryKey: ['members-search-manual', memberSearch],
    queryFn: () => {
      if (!token) return Promise.resolve({ members: [], totalPages: 1, currentPage: 1 });
      return getMembers(token, 1, 10, memberSearch);
    },
    enabled: !!token && !!managingParticipantsSession && memberSearch.trim().length > 1,
  });

  // 2. Mutations
  const { mutate: handleRegister, isPending: isRegistering } = useMutation({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return registerForSession({ sessionId, token });
    },
    onSuccess: () => {
      toast.success('Inscription réussie !');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    },
    onError: (err) => {
      if (err instanceof HttpError && err.status === 409) {
        toast.error("Vous êtes déjà inscrit à cette séance.");
      } else {
        toast.error(err.message || "Une erreur est survenue lors de l'inscription.");
      }
    }
  });

  const { mutate: handleUnregister, isPending: isUnregistering } = useMutation({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return unregisterFromSession({ sessionId, token });
    },
    onSuccess: () => {
      toast.success('Désinscription réussie !');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    },
    onError: (err) => {
      toast.error(err.message || "Une erreur est survenue.");
    }
  });

  // Create session mutation
  const [createFormData, setCreateFormData] = useState({
    activityId: '',
    title: '',
    description: '',
    sessionDate: '',
    durationMinutes: '',
    location: '',
    maxParticipants: '',
    coachId: '',
    level: 'Tous niveaux',
    status: 'Planifiée',
    recurrenceWeeks: '1'
  });

  const { mutate: handleCreateSession, isPending: isCreating } = useMutation({
    mutationFn: (sessionData: NewSessionData) => {
      if (!token) throw new Error('Authentication token is missing.');
      return createSession({ sessionData, token });
    },
    onSuccess: () => {
      toast.success('Séance créée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setActiveTab('list');
      setCreateFormData({
        activityId: '',
        title: '',
        description: '',
        sessionDate: '',
        durationMinutes: '',
        location: '',
        maxParticipants: '',
        coachId: '',
        level: 'Tous niveaux',
        status: 'Planifiée',
        recurrenceWeeks: '1'
      });
    },
    onError: (error) => {
      toast.error(error.message || 'Erreur lors de la création');
    },
  });

  // Edit session mutation
  const [editFormData, setEditFormData] = useState({
    activityId: '',
    title: '',
    description: '',
    sessionDate: '',
    durationMinutes: '',
    location: '',
    maxParticipants: '',
    coachId: '',
    level: 'Tous niveaux',
    status: 'Planifiée'
  });

  const { mutate: handleUpdateSession, isPending: isUpdating } = useMutation({
    mutationFn: ({ sessionId, sessionData }: { sessionId: number; sessionData: Partial<NewSessionData> }) => {
      if (!token) throw new Error('Authentication token is missing.');
      return updateSession({ sessionId, sessionData, token });
    },
    onSuccess: () => {
      toast.success('Séance modifiée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setEditingSession(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erreur lors de la modification');
    },
  });

  // Delete session mutation
  const { mutate: handleDeleteSession, isPending: isDeleting } = useMutation({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return deleteSession({ sessionId, token });
    },
    onSuccess: () => {
      toast.success('Séance supprimée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setDeletingSession(null);
    },
    onError: (error) => {
      toast.error(error.message || 'Erreur lors de la suppression');
    },
  });

  // Bulk delete mutation
  const { mutate: handleBulkDelete, isPending: isBulkDeleting } = useMutation({
    mutationFn: (sessionIds: number[]) => {
      if (!token) throw new Error('Authentication token is missing.');
      return bulkDeleteSessions({ sessionIds, token });
    },
    onSuccess: (data) => {
      toast.success(`${data.count} séance(s) supprimée(s) avec succès !`);
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setSelectedSessionIds([]);
      setShowBulkDeleteConfirm(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Erreur lors de la suppression groupée');
    },
  });

  // Manual register mutation
  const { mutate: handleManualRegister, isPending: isRegisteringManually } = useMutation({
    mutationFn: (userId: number) => {
      if (!token || !managingParticipantsSession) throw new Error('Parameters missing.');
      return registerMemberManually({ sessionId: managingParticipantsSession.id, userId, token });
    },
    onSuccess: () => {
      toast.success('Membre inscrit avec succès !');
      refetchParticipants();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setMemberSearch('');
    },
    onError: (error) => {
      toast.error(error.message || "Erreur lors de l'inscription");
    },
  });

  // Manual unregister mutation
  const { mutate: handleManualUnregister, isPending: isUnregisteringManually } = useMutation({
    mutationFn: (userId: number) => {
      if (!token || !managingParticipantsSession) throw new Error('Parameters missing.');
      return unregisterMemberManually({ sessionId: managingParticipantsSession.id, userId, token });
    },
    onSuccess: () => {
      toast.success('Membre désinscrit avec succès !');
      refetchParticipants();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Erreur lors de la désinscription');
    },
  });

  // Attendance mutation
  const attendanceMutation = useMutation({
    mutationFn: async ({ sessionId, userId, status }: { sessionId: number; userId: number; status: string }) => {
      if (!token) throw new Error('Authentification requise.');
      return updateAttendance({ sessionId, userId, status, token });
    },
    onSuccess: () => {
      toast.success('Statut de présence mis à jour !');
      refetchParticipants();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors de la mise à jour de la présence.');
    },
  });

  // Form submit handlers
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createFormData.activityId || !createFormData.title || !createFormData.sessionDate) {
      toast.error('Veuillez remplir les champs obligatoires.');
      return;
    }

    const sessionData: NewSessionData = {
      activityId: Number(createFormData.activityId),
      title: createFormData.title,
      description: createFormData.description,
      sessionDate: new Date(createFormData.sessionDate).toISOString(),
      durationMinutes: createFormData.durationMinutes ? Number(createFormData.durationMinutes) : null,
      location: createFormData.location,
      maxParticipants: createFormData.maxParticipants ? Number(createFormData.maxParticipants) : null,
      coachId: createFormData.coachId ? Number(createFormData.coachId) : null,
      level: createFormData.level,
      status: createFormData.status,
      recurrenceWeeks: createFormData.recurrenceWeeks ? Number(createFormData.recurrenceWeeks) : 1
    };

    handleCreateSession(sessionData);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession) return;

    const sessionData: Partial<NewSessionData> = {
      activityId: Number(editFormData.activityId),
      title: editFormData.title,
      description: editFormData.description,
      sessionDate: new Date(editFormData.sessionDate).toISOString(),
      durationMinutes: editFormData.durationMinutes ? Number(editFormData.durationMinutes) : null,
      location: editFormData.location,
      maxParticipants: editFormData.maxParticipants ? Number(editFormData.maxParticipants) : null,
      coachId: editFormData.coachId ? Number(editFormData.coachId) : null,
      level: editFormData.level,
      status: editFormData.status
    };

    handleUpdateSession({ sessionId: editingSession.id, sessionData });
  };

  const openEditModal = (session: Session) => {
    setEditingSession(session);
    
    // Format ISO date to yyyy-MM-ddThh:mm for datetime-local input
    const dateObj = new Date(session.session_date);
    const tzOffset = dateObj.getTimezoneOffset() * 60000;
    const localISOTime = new Date(dateObj.getTime() - tzOffset).toISOString().slice(0, 16);

    setEditFormData({
      activityId: String(session.activity_id),
      title: session.title,
      description: session.description || '',
      sessionDate: localISOTime,
      durationMinutes: session.duration_minutes ? String(session.duration_minutes) : '',
      location: session.location || '',
      maxParticipants: session.max_participants ? String(session.max_participants) : '',
      coachId: session.coach_id ? String(session.coach_id) : '',
      level: session.level || 'Tous niveaux',
      status: session.status || 'Planifiée'
    });
  };

  // Filter coaches and admins from loaded members list
  const coachesAndAdmins = membersData?.members?.filter(m => m.role === 'coach' || m.role === 'admin') || [];

  // Filter sessions for list display
  const filteredSessions = sessions?.filter(session => {
    const matchesSearch = session.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (session.description && session.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (session.coach_first_name && session.coach_first_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (session.coach_last_name && session.coach_last_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesActivity = activityFilter === '' || Number(session.activity_id) === Number(activityFilter);
    const matchesStatus = statusFilter === '' || session.status === statusFilter;
    const matchesLevel = levelFilter === '' || session.level === levelFilter;
    const matchesCoach = coachFilter === '' || Number(session.coach_id) === Number(coachFilter);

    return matchesSearch && matchesActivity && matchesStatus && matchesLevel && matchesCoach;
  }) || [];

  const getLevelBadgeStyles = (level: string) => {
    switch(level) {
      case 'Débutant':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Intermédiaire':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Avancé':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const getStatusBadgeStyles = (status: string) => {
    switch(status) {
      case 'Annulée':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Terminée':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      default:
        return 'bg-green-50 text-green-700 border-green-200';
    }
  };

  if (isLoadingSessions) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-4">
        <Loader className="animate-spin w-10 h-10 text-indigo-600" />
        <p className="text-gray-500 font-medium">Chargement des séances indispensables...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto px-4 md:px-0">
      
      {/* Header */}
      {!hideHeader ? (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Calendar className="w-8 h-8 text-indigo-600" />
              {isManager ? 'Gérer les séances' : 'S\'inscrire aux séances'}
            </h1>
            <p className="text-gray-500 mt-1">
              {isManager 
                ? 'Planifiez, modifiez, supprimez et gérez les inscriptions des adhérents de votre club.' 
                : 'Trouvez, réservez et annulez vos participations aux séances programmées.'}
            </p>
          </div>

          {isManager && (
            <div className="flex bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'list' 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Séances du Club
              </button>
              <button
                onClick={() => setActiveTab('create')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'create' 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Plus className="w-4 h-4" />
                Planifier une séance
              </button>
            </div>
          )}
        </div>
      ) : (
        isManager && (
          <div className="flex justify-end">
            <div className="flex bg-gray-100 p-1 rounded-xl shadow-sm">
              <button
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'list' 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Séances du Club
              </button>
              <button
                onClick={() => setActiveTab('create')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'create' 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Plus className="w-4 h-4" />
                Planifier une séance
              </button>
            </div>
          </div>
        )
      )}

      {activeTab === 'list' ? (
        <>
          {/* Advanced Filters */}
          <Card className="p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-5 h-5 text-indigo-600" />
              <h2 className="text-md font-bold text-gray-800">Filtrer et rechercher des séances</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Search input */}
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-gray-400" />
                <Input
                  placeholder="Rechercher par titre, animateur, mot-clé..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm border-gray-200"
                />
              </div>

              {/* Activity select */}
              <div>
                <select
                  value={activityFilter}
                  onChange={(e) => setActivityFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 bg-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 h-[38px]"
                >
                  <option value="">Toutes les activités</option>
                  {activities?.map(activity => (
                    <option key={activity.id} value={activity.id}>{activity.name}</option>
                  ))}
                </select>
              </div>

              {/* Level select */}
              <div>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 bg-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 h-[38px]"
                >
                  <option value="">Tous les niveaux</option>
                  <option value="Tous niveaux">Tous niveaux</option>
                  <option value="Débutant">Débutant</option>
                  <option value="Intermédiaire">Intermédiaire</option>
                  <option value="Avancé">Avancé</option>
                </select>
              </div>

              {/* Status filter (Admins/Coaches only) */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 bg-white rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 h-[38px]"
                >
                  <option value="">Tous les statuts</option>
                  <option value="Planifiée">Planifiée</option>
                  <option value="Annulée">Annulée</option>
                  <option value="Terminée">Terminée</option>
                </select>
              </div>
            </div>

            {/* Past Sessions Toggle & Coach Filter */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mt-4 pt-4 border-t border-gray-50 gap-4">
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={includePast}
                    onChange={(e) => setIncludePast(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 border-gray-300"
                  />
                  Inclure les séances passées
                </label>
              </div>

              {isManager && coachesAndAdmins.length > 0 && (
                <div className="flex items-center gap-2 text-sm w-full md:w-auto">
                  <span className="font-semibold text-gray-600 shrink-0">Éducateur :</span>
                  <select
                    value={coachFilter}
                    onChange={(e) => setCoachFilter(e.target.value)}
                    className="px-3 py-1.5 border border-gray-200 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 h-[34px] text-xs font-semibold"
                  >
                    <option value="">Tous</option>
                    {coachesAndAdmins.map(coach => (
                      <option key={coach.id} value={coach.id}>{coach.first_name} {coach.last_name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </Card>
          
          {/* Bulk Selection Action Bar for Administrators/Coaches */}
          {isManager && filteredSessions.length > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center bg-indigo-50 border border-indigo-100 p-4 rounded-xl gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedSessionIds.length === filteredSessions.length && filteredSessions.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedSessionIds(filteredSessions.map(s => s.id));
                    } else {
                      setSelectedSessionIds([]);
                    }
                  }}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 border-gray-300 cursor-pointer"
                />
                <span className="text-sm font-semibold text-indigo-900">
                  {selectedSessionIds.length} / {filteredSessions.length} séance(s) sélectionnée(s)
                </span>
              </div>
              {selectedSessionIds.length > 0 && (
                <Button
                  onClick={() => setShowBulkDeleteConfirm(true)}
                  variant="destructive"
                  size="sm"
                  className="flex items-center gap-1.5 font-semibold text-xs py-1.5 h-9 bg-red-600 hover:bg-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  Supprimer la sélection ({selectedSessionIds.length})
                </Button>
              )}
            </div>
          )}

          {/* Sessions Grid */}
          {filteredSessions.length === 0 ? (
            <Card className="p-16 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center">
              <Calendar className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Aucune séance ne correspond à vos critères de recherche.</p>
              {(searchQuery || activityFilter || statusFilter || levelFilter || coachFilter) && (
                <Button 
                  onClick={() => {
                    setSearchQuery('');
                    setActivityFilter('');
                    setStatusFilter('');
                    setLevelFilter('');
                    setCoachFilter('');
                  }}
                  variant="outline" 
                  size="sm" 
                  className="mt-4"
                >
                  Réinitialiser les filtres
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSessions.map((session) => {
                const isFull = session.max_participants && session.participant_count >= session.max_participants;
                const isPast = new Date(session.session_date) < new Date();
                
                // Check if user is registered using mySessions local array
                const isRegistered = mySessions?.some(s => s.id === session.id) || false;

                // Check registration status for the activity (for members)
                const activityReg = myActivityRegistrations?.find(r => Number(r.activity_id) === Number(session.activity_id));
                const isActivityApproved = activityReg?.status === 'approved';
                const isActivityPending = activityReg?.status === 'pending';

                return (
                  <Card 
                    key={session.id} 
                    className={`p-6 border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all relative ${
                      isPast ? 'bg-gray-50/50 opacity-90' : 'bg-white'
                    }`}
                  >
                    {/* Level badge and selection checkbox */}
                    <div className="flex justify-between items-start mb-3 gap-2">
                      <div className="flex items-center gap-2">
                        {isManager && (
                          <input
                            type="checkbox"
                            checked={selectedSessionIds.includes(session.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSessionIds(prev => [...prev, session.id]);
                              } else {
                                setSelectedSessionIds(prev => prev.filter(id => id !== session.id));
                              }
                            }}
                            className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 border-gray-300 cursor-pointer"
                          />
                        )}
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getLevelBadgeStyles(session.level || 'Tous niveaux')}`}>
                          {session.level || 'Tous niveaux'}
                        </span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeStyles(session.status || 'Planifiée')}`}>
                        {session.status || 'Planifiée'}
                      </span>
                    </div>

                    <div className="mb-4">
                      <h3 className="text-lg font-extrabold text-gray-900 tracking-tight leading-snug">{session.title}</h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <p className="text-indigo-600 text-xs font-bold tracking-wide uppercase">
                          {session.activity_name}
                        </p>
                        {!isManager && (
                          <>
                            {isActivityApproved ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded-md font-bold">
                                <Check className="w-2.5 h-2.5" /> Adhésion Validée
                              </span>
                            ) : isActivityPending ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded-md font-bold animate-pulse">
                                <Clock className="w-2.5 h-2.5" /> En attente de validation
                              </span>
                            ) : activityReg?.status === 'rejected' ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded-md font-bold">
                                <X className="w-2.5 h-2.5" /> Adhésion Refusée
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[10px] bg-gray-100 text-gray-700 border border-gray-200 px-1.5 py-0.5 rounded-md font-bold">
                                <AlertCircle className="w-2.5 h-2.5 text-gray-500" /> Adhésion Requise
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {session.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {session.description}
                      </p>
                    )}

                    {/* Metadata details */}
                    <div className="space-y-2 border-t border-b border-gray-50 py-3 mb-4 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-800">
                          {new Date(session.session_date).toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      
                      {session.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span>Lieu : <span className="font-semibold text-gray-700">{session.location}</span></span>
                        </div>
                      )}

                      {session.duration_minutes && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span>Durée : <span className="font-semibold text-gray-700">{session.duration_minutes} minutes</span></span>
                        </div>
                      )}

                      {/* Coach name */}
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-gray-400" />
                        <span>Éducateur : <span className="font-semibold text-gray-800">
                          {session.coach_first_name 
                            ? `${session.coach_first_name} ${session.coach_last_name}` 
                            : 'Non assigné'}
                        </span></span>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <Users className="w-4 h-4 text-indigo-500" />
                        <span className="font-semibold text-gray-700">
                          {session.participant_count} / {session.max_participants || '∞'} inscrits
                        </span>
                        {isFull && <span className="text-red-500 font-bold ml-1 text-[10px] uppercase tracking-wider">Complet</span>}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 pt-2">
                      {isManager ? (
                        <div className="flex flex-wrap gap-2 w-full">
                          <Button 
                            onClick={() => openEditModal(session)}
                            variant="outline" 
                            size="sm" 
                            className="flex-1 text-xs"
                          >
                            <Edit2 className="w-3.5 h-3.5 mr-1" />
                            Modifier
                          </Button>
                          <Button 
                            onClick={() => setManagingParticipantsSession(session)}
                            variant="outline" 
                            size="sm" 
                            className="flex-1 text-xs border-teal-200 bg-teal-50/50 hover:bg-teal-100 text-teal-800 font-semibold"
                          >
                            <UserCheck className="w-3.5 h-3.5 mr-1 text-teal-600" />
                            Présence ({session.participant_count})
                          </Button>
                          <Button 
                            onClick={() => handleExportSessionPdf(session)}
                            disabled={isExportingPdf === session.id}
                            variant="outline" 
                            size="sm" 
                            className="text-xs border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold flex items-center gap-1"
                            title="Exporter Rapport PDF"
                          >
                            <Download className={`w-3.5 h-3.5 text-teal-600 ${isExportingPdf === session.id ? 'animate-bounce' : ''}`} />
                            PDF
                          </Button>
                          <Button 
                            onClick={() => setDeletingSession(session)}
                            variant="ghost" 
                            size="sm" 
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        // Standard User Booking
                        <div className="w-full space-y-2">
                          {!isActivityApproved ? (
                            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                              <span className="flex items-center gap-1 font-bold text-amber-950">
                                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                {isActivityPending ? "Adhésion en cours d'examen" : "Adhésion requise à la discipline"}
                              </span>
                              <p className="text-[11px] leading-relaxed text-amber-800">
                                {isActivityPending 
                                  ? "Votre dossier d'inscription à cette discipline sportive est en cours de validation par l'administration." 
                                  : "Vous devez adhérer à cette discipline sportive et soumettre votre certificat médical pour pouvoir réserver cette séance."}
                              </p>
                              {onSwitchToCatalog && !isActivityPending && (
                                <button
                                  type="button"
                                  onClick={onSwitchToCatalog}
                                  className="text-left font-bold text-indigo-700 hover:text-indigo-900 underline mt-1 block hover:scale-101 transition-all"
                                >
                                  S'inscrire à l'activité {session.activity_name} →
                                </button>
                              )}
                            </div>
                          ) : null}

                          {isRegistered ? (
                            <Button
                              onClick={() => handleUnregister(session.id)}
                              variant="destructive"
                              className="w-full text-xs font-semibold"
                              disabled={isPast || isUnregistering}
                            >
                              <X className="w-4 h-4 mr-1" />
                              Annuler ma réservation
                            </Button>
                          ) : (
                            <Button
                              onClick={() => handleRegister(session.id)}
                              disabled={!isActivityApproved || isFull || isPast || isRegistering || session.status === 'Annulée'}
                              className={`w-full text-xs font-semibold ${
                                isActivityApproved 
                                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white' 
                                  : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                              }`}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              {session.status === 'Annulée' 
                                ? 'Séance Annulée' 
                                : isPast 
                                  ? 'Séance Passée' 
                                  : isFull 
                                    ? 'Séance Complète' 
                                    : !isActivityApproved
                                      ? 'Adhésion requise'
                                      : 'Réserver ma place'}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Create Session Form (Admins/Coaches only) */
        <Card className="p-8 border border-gray-100 shadow-sm max-w-3xl mx-auto">
          <h2 className="text-xl font-extrabold mb-6 flex items-center gap-2 border-b pb-4">
            <Plus className="w-6 h-6 text-indigo-600" />
            Créer une nouvelle séance
          </h2>

          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="activityId" className="font-semibold text-gray-700">Activité <span className="text-red-500">*</span></Label>
                <select
                  id="activityId"
                  name="activityId"
                  value={createFormData.activityId}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, activityId: e.target.value }))}
                  className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  required
                >
                  <option value="">Sélectionnez l'activité</option>
                  {activities?.map(activity => (
                    <option key={activity.id} value={activity.id}>{activity.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="title" className="font-semibold text-gray-700">Nom de la séance <span className="text-red-500">*</span></Label>
                <Input
                  id="title"
                  placeholder="ex: HIIT Cardio Matinal"
                  value={createFormData.title}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="mt-1.5"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description" className="font-semibold text-gray-700">Description / Objectifs</Label>
              <textarea
                id="description"
                placeholder="Décrivez les objectifs, le déroulement de la séance ou le matériel à apporter..."
                value={createFormData.description}
                onChange={(e) => setCreateFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sessionDate" className="font-semibold text-gray-700">Date & Heure de début <span className="text-red-500">*</span></Label>
                <Input
                  id="sessionDate"
                  type="datetime-local"
                  value={createFormData.sessionDate}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, sessionDate: e.target.value }))}
                  className="mt-1.5"
                  required
                />
              </div>

              <div>
                <Label htmlFor="coachId" className="font-semibold text-gray-700">Éducateur / Coach</Label>
                <select
                  id="coachId"
                  value={createFormData.coachId}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, coachId: e.target.value }))}
                  className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                >
                  <option value="">Utilisateur actuel ({user?.first_name} {user?.last_name})</option>
                  {coachesAndAdmins.map(coach => (
                    <option key={coach.id} value={coach.id}>{coach.first_name} {coach.last_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="durationMinutes" className="font-semibold text-gray-700">Durée (minutes)</Label>
                <Input
                  id="durationMinutes"
                  type="number"
                  placeholder="60"
                  value={createFormData.durationMinutes}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, durationMinutes: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="maxParticipants" className="font-semibold text-gray-700">Participants Max</Label>
                <Input
                  id="maxParticipants"
                  type="number"
                  placeholder="ex: 15 (vide pour illimité)"
                  value={createFormData.maxParticipants}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="level" className="font-semibold text-gray-700">Niveau ciblé</Label>
                <select
                  id="level"
                  value={createFormData.level}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, level: e.target.value }))}
                  className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                >
                  <option value="Tous niveaux">Tous niveaux</option>
                  <option value="Débutant">Débutant</option>
                  <option value="Intermédiaire">Intermédiaire</option>
                  <option value="Avancé">Avancé</option>
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="location" className="font-semibold text-gray-700">Lieu / Salle / Terrain</Label>
                <Input
                  id="location"
                  placeholder="ex: Salle Omnisports, Dojo, Courriel extérieur..."
                  value={createFormData.location}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="status" className="font-semibold text-gray-700">Statut initial</Label>
                <select
                  id="status"
                  value={createFormData.status}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                >
                  <option value="Planifiée">Planifiée</option>
                  <option value="Annulée">Annulée</option>
                  <option value="Terminée">Terminée</option>
                </select>
              </div>
            </div>

            {/* Recurrence generator (highly indispensable feature!) */}
            <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
              <Label htmlFor="recurrenceWeeks" className="font-bold text-indigo-900 block">
                Créer une récurrence hebdomadaire ?
              </Label>
              <p className="text-xs text-indigo-700 mt-1 mb-3">
                Générez automatiquement la même séance chaque semaine à la même heure pendant plusieurs semaines consécutives.
              </p>
              <select
                id="recurrenceWeeks"
                value={createFormData.recurrenceWeeks}
                onChange={(e) => setCreateFormData(prev => ({ ...prev, recurrenceWeeks: e.target.value }))}
                className="w-full md:w-1/2 px-3 py-2 border border-indigo-200 bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
              >
                <option value="1">Séance unique (Pas de récurrence)</option>
                <option value="2">Générer sur 2 semaines consécutives</option>
                <option value="4">Générer sur 4 semaines consécutives</option>
                <option value="8">Générer sur 8 semaines consécutives</option>
                <option value="12">Générer sur 12 semaines (un trimestre entier)</option>
              </select>
            </div>

            <div className="flex gap-4 pt-4 border-t border-gray-100">
              <Button 
                type="submit" 
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                disabled={isCreating}
              >
                {isCreating ? 'Création de la séance...' : 'Créer la séance'}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setActiveTab('list')}
                disabled={isCreating}
              >
                Annuler
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* EDIT MODAL DIALOG */}
      {editingSession && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4 overflow-y-auto">
          <Card className="p-6 w-full max-w-2xl bg-white shadow-2xl rounded-2xl animate-scale-up my-8">
            <div className="flex justify-between items-center border-b pb-4 mb-6">
              <h2 className="text-xl font-extrabold text-gray-900 flex items-center gap-1.5">
                <Edit2 className="w-5 h-5 text-indigo-600" />
                Modifier la séance
              </h2>
              <button 
                onClick={() => setEditingSession(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editActivityId" className="font-semibold text-gray-700">Activité</Label>
                  <select
                    id="editActivityId"
                    value={editFormData.activityId}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, activityId: e.target.value }))}
                    className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    required
                  >
                    {activities?.map(activity => (
                      <option key={activity.id} value={activity.id}>{activity.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="editTitle" className="font-semibold text-gray-700">Nom de la séance</Label>
                  <Input
                    id="editTitle"
                    value={editFormData.title}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="mt-1.5"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="editDescription" className="font-semibold text-gray-700">Description</Label>
                <textarea
                  id="editDescription"
                  value={editFormData.description}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="editSessionDate" className="font-semibold text-gray-700">Date & Heure de début</Label>
                  <Input
                    id="editSessionDate"
                    type="datetime-local"
                    value={editFormData.sessionDate}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, sessionDate: e.target.value }))}
                    className="mt-1.5"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="editCoachId" className="font-semibold text-gray-700">Éducateur / Coach</Label>
                  <select
                    id="editCoachId"
                    value={editFormData.coachId}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, coachId: e.target.value }))}
                    className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                  >
                    <option value="">Non assigné</option>
                    {coachesAndAdmins.map(coach => (
                      <option key={coach.id} value={coach.id}>{coach.first_name} {coach.last_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="editDurationMinutes" className="font-semibold text-gray-700">Durée (minutes)</Label>
                  <Input
                    id="editDurationMinutes"
                    type="number"
                    value={editFormData.durationMinutes}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, durationMinutes: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="editMaxParticipants" className="font-semibold text-gray-700">Participants Max</Label>
                  <Input
                    id="editMaxParticipants"
                    type="number"
                    placeholder="Illimité"
                    value={editFormData.maxParticipants}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="editLevel" className="font-semibold text-gray-700">Niveau ciblé</Label>
                  <select
                    id="editLevel"
                    value={editFormData.level}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, level: e.target.value }))}
                    className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                  >
                    <option value="Tous niveaux">Tous niveaux</option>
                    <option value="Débutant">Débutant</option>
                    <option value="Intermédiaire">Intermédiaire</option>
                    <option value="Avancé">Avancé</option>
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="editLocation" className="font-semibold text-gray-700">Lieu / Salle</Label>
                  <Input
                    id="editLocation"
                    value={editFormData.location}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="editStatus" className="font-semibold text-gray-700">Statut de la séance</Label>
                  <select
                    id="editStatus"
                    value={editFormData.status}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, status: e.target.value }))}
                    className="w-full mt-1.5 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm h-[38px]"
                  >
                    <option value="Planifiée">Planifiée</option>
                    <option value="Annulée">Annulée</option>
                    <option value="Terminée">Terminée</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-gray-100">
                <Button 
                  type="submit" 
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                  disabled={isUpdating}
                >
                  {isUpdating ? 'Mise à jour...' : 'Sauvegarder les modifications'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditingSession(null)}
                  disabled={isUpdating}
                >
                  Annuler
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* PARTICIPANTS MANAGEMENT MODAL */}
      {managingParticipantsSession && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4 overflow-y-auto">
          <Card className="p-6 w-full max-w-2xl bg-white shadow-2xl rounded-2xl animate-scale-up my-8 max-h-[90vh] flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex justify-between items-center border-b pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-600" />
                    Gérer les participants
                  </h2>
                  <p className="text-xs text-indigo-600 font-bold uppercase mt-0.5">
                    {managingParticipantsSession.title} ({managingParticipantsSession.activity_name})
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setManagingParticipantsSession(null);
                    setMemberSearch('');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Add member section */}
              <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 mb-6">
                <Label className="font-bold text-indigo-900 flex items-center gap-1">
                  Inscrire manuellement un adhérent du club
                </Label>
                <p className="text-xs text-indigo-700 mt-0.5 mb-2">
                  Recherchez l'adhérent par son nom, son prénom ou son adresse e-mail pour l'ajouter à cette séance.
                </p>

                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Saisissez au moins 2 caractères..."
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    className="pl-9 text-sm border-indigo-200 bg-white"
                  />

                  {/* Manual search dropdown list */}
                  {memberSearch.trim().length > 1 && searchedMembersData && (
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 shadow-lg rounded-lg max-h-48 overflow-y-auto z-50">
                      {searchedMembersData.members.length === 0 ? (
                        <div className="p-3 text-sm text-gray-500 text-center">Aucun membre trouvé</div>
                      ) : (
                        searchedMembersData.members.map(member => {
                          const alreadyIn = participants?.some(p => p.id === member.id);
                          return (
                            <div 
                              key={member.id} 
                              className="p-2.5 hover:bg-indigo-50 flex justify-between items-center border-b border-gray-50 text-xs transition-colors"
                            >
                              <div>
                                <p className="font-bold text-gray-800">{member.first_name} {member.last_name}</p>
                                <p className="text-gray-500">{member.email}</p>
                              </div>
                              <Button
                                size="xs"
                                variant={alreadyIn ? "ghost" : "default"}
                                onClick={() => !alreadyIn && handleManualRegister(member.id)}
                                disabled={alreadyIn || isRegisteringManually}
                                className="text-[10px] py-1 h-7"
                              >
                                {alreadyIn ? (
                                  <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                                    <Check className="w-3.5 h-3.5" /> Déjà inscrit
                                  </span>
                                ) : (
                                  'Inscrire'
                                )}
                              </Button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Roster list header with PDF Export Button */}
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1">
                  Liste des inscrits ({participants?.length || 0})
                </h3>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => handleExportSessionPdf(managingParticipantsSession, participants)}
                  disabled={isExportingPdf === managingParticipantsSession.id}
                  className="border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-bold flex items-center gap-1"
                >
                  <Download className={`w-3.5 h-3.5 text-teal-600 ${isExportingPdf === managingParticipantsSession.id ? 'animate-bounce' : ''}`} />
                  Exporter Rapport PDF
                </Button>
              </div>

              <div className="overflow-y-auto max-h-[30vh] border border-gray-100 rounded-lg">
                {isLoadingParticipants ? (
                  <div className="flex justify-center items-center py-10">
                    <Loader className="animate-spin text-indigo-600 w-6 h-6" />
                  </div>
                ) : !participants || participants.length === 0 ? (
                  <p className="text-center py-10 text-xs text-gray-500">Aucun participant inscrit à cette séance pour le moment.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {participants.map((participant) => {
                      const isPresent = participant.status === 'present';
                      const isAbsent = participant.status === 'absent';

                      return (
                        <div key={participant.id} className="p-3 hover:bg-gray-50 flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-xs transition-all">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-gray-900">{participant.first_name} {participant.last_name}</p>
                              {isPresent ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  Présent
                                </span>
                              ) : isAbsent ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200">
                                  Absent
                                </span>
                              ) : (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                  Inscrit
                                </span>
                              )}
                            </div>
                            <p className="text-gray-500 font-mono text-[11px]">{participant.email}</p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                setHistoryMember({
                                  id: participant.id,
                                  name: `${participant.first_name} ${participant.last_name}`,
                                  email: participant.email
                                })
                              }
                              title="Historique de présence"
                              className="p-1.5 rounded-lg border bg-white border-gray-200 text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 transition-all shadow-3xs"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() =>
                                attendanceMutation.mutate({
                                  sessionId: managingParticipantsSession.id,
                                  userId: participant.id,
                                  status: 'present'
                                })
                              }
                              disabled={attendanceMutation.isPending}
                              title="Marquer Présent"
                              className={`p-1.5 rounded-lg border transition-all shadow-3xs ${
                                isPresent
                                  ? 'bg-emerald-500 border-emerald-500 text-white font-bold'
                                  : 'bg-white border-gray-200 text-gray-400 hover:border-emerald-400 hover:text-emerald-500'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 font-bold" />
                            </button>

                            <button
                              onClick={() =>
                                attendanceMutation.mutate({
                                  sessionId: managingParticipantsSession.id,
                                  userId: participant.id,
                                  status: 'absent'
                                })
                              }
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

                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => handleManualUnregister(participant.id)}
                              disabled={isUnregisteringManually}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 text-[10px] h-7 py-1 ml-1"
                            >
                              Désinscrire
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t pt-4 mt-6 flex justify-end">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  setManagingParticipantsSession(null);
                  setMemberSearch('');
                }}
              >
                Fermer
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* CONFIRMATION DELETE DIALOG */}
      {deletingSession && (
        <ConfirmationDialog
          title="Supprimer la séance"
          message={`Êtes-vous absolument sûr de vouloir supprimer la séance "${deletingSession.title}" ? Cette action annulera également toutes les inscriptions des participants.`}
          onConfirm={() => handleDeleteSession(deletingSession.id)}
          onCancel={() => setDeletingSession(null)}
          isPending={isDeleting}
        />
      )}

      {/* CONFIRMATION BULK DELETE DIALOG */}
      {showBulkDeleteConfirm && (
        <ConfirmationDialog
          title="Supprimer les séances sélectionnées"
          message={`Êtes-vous absolument sûr de vouloir supprimer les ${selectedSessionIds.length} séances sélectionnées ? Cette action est irréversible et annulera toutes les inscriptions associées.`}
          onConfirm={() => handleBulkDelete(selectedSessionIds)}
          onCancel={() => setShowBulkDeleteConfirm(false)}
          isPending={isBulkDeleting}
        />
      )}

      {/* MEMBER ATTENDANCE & PARTICIPATION HISTORY MODAL */}
      <MemberAttendanceHistoryModal
        isOpen={!!historyMember}
        onClose={() => setHistoryMember(null)}
        member={historyMember}
        token={token}
      />

    </div>
  );
}
