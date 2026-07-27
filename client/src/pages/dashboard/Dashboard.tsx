import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Navigate, Link } from 'react-router-dom';
import { CoachDashboard } from './CoachDashboard';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Calendar,
  Users,
  Users2,
  Dumbbell,
  Zap,
  Settings,
  History,
  TrendingUp,
  Shield,
  Loader,
  AlertCircle,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MapPin,
  Sparkles,
  XCircle,
  FileText,
  ShieldCheck,
  Compass,
  ArrowRight,
  X,
  Lock,
  Mail,
  Cake,
  Heart,
  User,
  Info,
  Trophy,
  StickyNote
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area
} from 'recharts';

// API Imports
import { getAllMembers } from './memberApi';
import { getTeams } from './teamApi';
import { getEquipments } from './equipmentApi';
import { getActivities, getMyActivityRegistrations } from './activityApi';
import { getAvailableSessions, getMySessions, unregisterFromSession, getFeedbackForAttendee } from './sessionApi';
import { getAuditLogs } from './auditLogApi';
import { getTournaments } from './tournamentApi';
import { TournamentsSummary } from './TournamentsSummary';
import { AdminNotesWidget } from './AdminNotesWidget';

export function Dashboard() {
  const { user, token } = useAuth();

  if (!user) {
    return <Navigate to="/login" />;
  }

  const isAdmin = user.role === 'admin';
  const isCoach = user.role === 'coach';

  // React Queries (Only execute if token is available and user is Admin)
  const { data: members, isLoading: loadingMembers } = useQuery({
    queryKey: ['admin-members'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllMembers(token);
    },
    enabled: !!token && isAdmin,
  });

  const { data: teams, isLoading: loadingTeams } = useQuery({
    queryKey: ['admin-teams'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTeams(token);
    },
    enabled: !!token && isAdmin,
  });

  const isMember = !isAdmin && !isCoach;
  const queryClient = useQueryClient();

  const [memberTab, setMemberTab] = useState<'sessions' | 'activities'>('sessions');
  const [memberSessionFilter, setMemberSessionFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');

  const { data: equipments, isLoading: loadingEquipments } = useQuery({
    queryKey: ['admin-equipments'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getEquipments(token);
    },
    enabled: !!token && isAdmin,
  });

  const { data: activities, isLoading: loadingActivities } = useQuery({
    queryKey: ['admin-activities'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token && (isAdmin || isMember),
  });

  const { data: sessions, isLoading: loadingSessions } = useQuery({
    queryKey: ['admin-sessions'],
    queryFn: () => getAvailableSessions(),
    enabled: isAdmin || isCoach,
  });

  const { data: auditData, isLoading: loadingAudit } = useQuery({
    queryKey: ['admin-dashboard-audit'],
    queryFn: () => {
      if (!token) return Promise.resolve({ logs: [] });
      return getAuditLogs(token, 1, 5);
    },
    enabled: !!token && isAdmin,
  });

  const { data: tournaments = [], isLoading: loadingTournaments } = useQuery({
    queryKey: ['admin-tournaments'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTournaments(token);
    },
    enabled: !!token && isAdmin,
  });

  // --- Member Queries ---
  const { data: memberSessions, isLoading: loadingMemberSessions } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMySessions(token);
    },
    enabled: !!token && isMember,
  });

  const { data: memberFeedbacks } = useQuery({
    queryKey: ['my-feedbacks'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getFeedbackForAttendee(token);
    },
    enabled: !!token && isMember,
  });

  const { data: memberRegistrations, isLoading: loadingMemberRegistrations } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMyActivityRegistrations(token);
    },
    enabled: !!token && isMember,
  });

  const { mutate: handleCancelReservation, isPending: isCancelling, variables: cancellingId } = useMutation<
    void, Error, number, { previousSessions: any[] | undefined }
  >({
    mutationFn: (sessionId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return unregisterFromSession({ sessionId, token });
    },
    onMutate: async (sessionId: number) => {
      await queryClient.cancelQueries({ queryKey: ['my-sessions'] });
      const previousSessions = queryClient.getQueryData<any[]>(['my-sessions']);

      queryClient.setQueryData<any[]>(['my-sessions'], (oldData) => {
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

  const isLoadingAdminData =
    loadingMembers ||
    loadingTeams ||
    loadingEquipments ||
    loadingActivities ||
    loadingSessions ||
    loadingTournaments ||
    loadingAudit;

  // Render for Administrators
  if (isAdmin) {
    // 1. Calculate stats breakdowns
    const totalMembersCount = members?.length || 0;
    const coachCount = members?.filter(m => m.role === 'coach').length || 0;
    const adminCount = members?.filter(m => m.role === 'admin').length || 0;
    const standardMemberCount = totalMembersCount - coachCount - adminCount;

    const totalTeamsCount = teams?.length || 0;
    
    const totalEquipmentItems = equipments?.reduce((sum, eq) => sum + (eq.quantity || 0), 0) || 0;
    const equipmentTypeCount = equipments?.length || 0;
    const eqDisponible = equipments?.filter(eq => eq.status === 'Disponible').reduce((sum, eq) => sum + (eq.quantity || 0), 0) || 0;
    const eqMaintenance = equipments?.filter(eq => eq.status === 'En maintenance').reduce((sum, eq) => sum + (eq.quantity || 0), 0) || 0;
    const eqHorsService = equipments?.filter(eq => eq.status === 'Hors service').reduce((sum, eq) => sum + (eq.quantity || 0), 0) || 0;

    const totalActivitiesCount = activities?.length || 0;
    const totalUpcomingSessions = sessions?.length || 0;

    // 2. Prepare Recharts Data
    const roleData = [
      { name: 'Adhérents', value: standardMemberCount, color: '#f59e0b' },
      { name: 'Éducateurs', value: coachCount, color: '#10b981' },
      { name: 'Administrateurs', value: adminCount, color: '#3b82f6' }
    ].filter(item => item.value > 0);

    const equipmentStatusData = [
      { name: 'Disponible', Quantité: eqDisponible, fill: '#22c55e' },
      { name: 'En maintenance', Quantité: eqMaintenance, fill: '#f59e0b' },
      { name: 'Hors service', Quantité: eqHorsService, fill: '#ef4444' }
    ];

    const getActionBadgeColor = (action: string) => {
      if (action.includes('CREATE')) return 'bg-green-100 text-green-800 border-green-200';
      if (action.includes('UPDATE')) return 'bg-blue-100 text-blue-800 border-blue-200';
      if (action.includes('DELETE')) return 'bg-red-100 text-red-800 border-red-200';
      return 'bg-gray-100 text-gray-800 border-gray-200';
    };

    return (
      <div className="space-y-8 animate-fade-in">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100/50 shadow-sm">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Shield className="w-8 h-8 text-blue-600" />
              Espace Administrateur
            </h1>
            <p className="text-gray-600 mt-1">
              Bonjour, <span className="font-semibold text-gray-800">{user.first_name} {user.last_name}</span>. Voici l'état de l'activité du club en temps réel.
            </p>
          </div>
        </div>

        {/* Loading Indicator */}
        {isLoadingAdminData ? (
          <div className="flex flex-col justify-center items-center py-24 space-y-4">
            <Loader className="animate-spin w-12 h-12 text-blue-600" />
            <p className="text-gray-500 text-sm font-medium animate-pulse">Chargement des données indispensables...</p>
          </div>
        ) : (
          <>
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {/* Card 1: Members */}
              <Card className="p-5 border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Membres</span>
                    <Users className="w-5 h-5 text-amber-500" />
                  </div>
                  <h3 className="text-3xl font-black text-gray-900">{totalMembersCount}</h3>
                </div>
                <div className="text-xs text-gray-500 mt-2 flex justify-between">
                  <span>{coachCount} Éduc.</span>
                  <span>{adminCount} Admin</span>
                </div>
              </Card>

              {/* Card 2: Teams */}
              <Card className="p-5 border-l-4 border-l-indigo-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Équipes</span>
                    <Users2 className="w-5 h-5 text-indigo-600" />
                  </div>
                  <h3 className="text-3xl font-black text-gray-900">{totalTeamsCount}</h3>
                </div>
                <p className="text-xs text-gray-500 mt-2">Équipes de club gérées</p>
              </Card>

              {/* Card 3: Equipments */}
              <Card className="p-5 border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Équipements</span>
                    <Dumbbell className="w-5 h-5 text-emerald-500" />
                  </div>
                  <h3 className="text-3xl font-black text-gray-900">{totalEquipmentItems}</h3>
                </div>
                <p className="text-xs text-gray-500 mt-2">{equipmentTypeCount} types de matériel</p>
              </Card>

              {/* Card 4: Activities */}
              <Card className="p-5 border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Activités</span>
                    <Zap className="w-5 h-5 text-blue-500" />
                  </div>
                  <h3 className="text-3xl font-black text-gray-900">{totalActivitiesCount}</h3>
                </div>
                <p className="text-xs text-gray-500 mt-2">Sports / Cours actifs</p>
              </Card>

              {/* Card 5: Sessions */}
              <Card className="p-5 border-l-4 border-l-rose-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between col-span-2 md:col-span-1">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Séances</span>
                    <Calendar className="w-5 h-5 text-rose-500" />
                  </div>
                  <h3 className="text-3xl font-black text-gray-900">{totalUpcomingSessions}</h3>
                </div>
                <p className="text-xs text-gray-500 mt-2">Séances à venir</p>
              </Card>
            </div>

            {/* Responsive Grid Section: Quick Notes & Tournament Summary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-gray-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <StickyNote className="w-5 h-5 text-amber-500" />
                  <h2 className="text-lg font-black text-gray-900 tracking-tight">
                    Bloc-Notes Bureau & Synthèse des Tournois
                  </h2>
                </div>
                <Link
                  to="/dashboard/tournaments"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
                >
                  Espace tournois <ArrowRight size={13} />
                </Link>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Left Column: Tournament Summary Cards */}
                <div className="xl:col-span-5 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-indigo-600" /> Résumé des Compétitions
                    </span>
                  </div>
                  <TournamentsSummary
                    tournaments={tournaments}
                    className="grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-4"
                  />
                </div>

                {/* Right Column: Quick Notes / Rappels Bureau */}
                <div className="xl:col-span-7 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                      <StickyNote className="w-4 h-4 text-amber-500" /> Rappels & Consignes
                    </span>
                  </div>
                  <AdminNotesWidget />
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Chart 1: Role Distribution */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-gray-800">Répartition des comptes membres</h2>
                </div>
                <div className="h-64">
                  {roleData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={roleData}
                          cx="50%"
                          cy="45%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {roleData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value} membre(s)`, 'Effectif']} />
                        <Legend verticalAlign="bottom" height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                      Aucune donnée de membre disponible.
                    </div>
                  )}
                </div>
              </Card>

              {/* Chart 2: Equipment Status */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Dumbbell className="w-5 h-5 text-emerald-500" />
                  <h2 className="text-lg font-bold text-gray-800">État du parc matériel (exemplaires)</h2>
                </div>
                <div className="h-64">
                  {totalEquipmentItems > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={equipmentStatusData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip formatter={(value) => [`${value} pièce(s)`, 'Quantité']} cursor={{ fill: '#f3f4f6' }} />
                        <Bar dataKey="Quantité" radius={[4, 4, 0, 0]}>
                          {equipmentStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                      Aucun équipement enregistré dans le système.
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Detailed Content: Audit logs & Sessions */}
            <div className="grid md:grid-cols-3 gap-6">
              {/* Audit Logs / Activity Feed */}
              <Card className="p-6 md:col-span-2">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-lg font-bold text-gray-800">Activités Récentes / Audit Log</h2>
                  </div>
                  <Link to="/dashboard/audit-log">
                    <Button size="sm" variant="ghost" className="text-indigo-600 hover:text-indigo-700 font-medium">
                      Voir tout
                    </Button>
                  </Link>
                </div>

                <div className="space-y-4">
                  {auditData && auditData.logs && auditData.logs.length > 0 ? (
                    <div className="relative border-l border-gray-200 pl-4 space-y-4 ml-2">
                      {auditData.logs.map((log: any) => (
                        <div key={log.id} className="relative">
                          {/* Timeline dot */}
                          <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 bg-indigo-600 rounded-full border-2 border-white shadow-sm flex items-center justify-center" />
                          <div className="flex flex-col space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-gray-900">{log.user_name}</span>
                              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${getActionBadgeColor(log.action_type)}`}>
                                {log.action_type.replace('_', ' ')}
                              </span>
                              <span className="text-xs text-gray-400 font-mono ml-auto">
                                {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium text-gray-700">{log.target_type} :</span> {log.target_descriptor}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-400 text-sm">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      Aucune activité enregistrée pour le moment.
                    </div>
                  )}
                </div>
              </Card>

              {/* Next Sessions Widget */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-rose-500" />
                    <h2 className="text-lg font-bold text-gray-800">Prochaines Séances</h2>
                  </div>
                  <Link to="/dashboard/activity-signup">
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:text-rose-700 font-medium">
                      Réserver
                    </Button>
                  </Link>
                </div>

                <div className="space-y-3">
                  {sessions && sessions.length > 0 ? (
                    sessions.slice(0, 4).map((session: any) => (
                      <div key={session.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                        <div className="flex justify-between items-start">
                          <h4 className="font-semibold text-sm text-gray-900 line-clamp-1">{session.title}</h4>
                          <span className="text-[10px] font-medium bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded shrink-0">
                            {session.duration_minutes || session.durationMinutes ? `${session.duration_minutes || session.durationMinutes} min` : 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{new Date(session.session_date || session.sessionDate).toLocaleDateString()}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Lieu : <span className="font-medium text-gray-700">{session.location || 'Non spécifié'}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400 text-sm">
                      <Calendar className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      Aucune séance planifiée.
                    </div>
                  )}
                </div>
              </Card>
            </div>


          </>
        )}
      </div>
    );
  }

  if (isCoach) {
    return <CoachDashboard />;
  }

  // --- Calculate standard member dashboard info ---
  const memberNow = new Date();
  const memberUpcomingSessions = (memberSessions || []).filter(s => new Date(s.session_date) >= memberNow);
  const memberPastSessions = (memberSessions || []).filter(s => new Date(s.session_date) < memberNow);
  const memberTotalTrainedMinutes = memberPastSessions.reduce((acc, s) => acc + (s.duration_minutes || s.durationMinutes || 60), 0);
  const memberTotalTrainedHours = Math.round((memberTotalTrainedMinutes / 60) * 10) / 10;

  const memberApprovedDisciplines = (memberRegistrations || []).filter(r => r.status === 'approved');
  const memberPendingDisciplines = (memberRegistrations || []).filter(r => r.status === 'pending');

  const memberDisplayedSessions = (memberSessions || []).filter(session => {
    const isUpcoming = new Date(session.session_date) >= memberNow;
    if (memberSessionFilter === 'upcoming') return isUpcoming;
    if (memberSessionFilter === 'past') return !isUpcoming;
    return true;
  }).sort((a, b) => {
    const timeA = new Date(a.session_date).getTime();
    const timeB = new Date(b.session_date).getTime();
    if (memberSessionFilter === 'past') return timeB - timeA;
    return timeA - timeB;
  });

  const memberActivitySessionsData = (memberRegistrations || [])
    .filter(r => r.status === 'approved')
    .map(r => {
      const act = activities?.find(a => Number(a.id) === Number(r.activity_id));
      const sessCount = (memberSessions || []).filter(s => Number(s.activity_id) === Number(r.activity_id)).length;
      return {
        name: act?.name || 'Section',
        'Séances réservées': sessCount,
      };
    });

  // Render for Standard Members / Adhérents
  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-lg border border-indigo-800">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-500 rounded-full blur-3xl opacity-20 pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 -mb-10 w-48 h-48 bg-indigo-500 rounded-full blur-3xl opacity-15 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <span className="bg-indigo-500/35 border border-indigo-400/30 text-indigo-300 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              Espace Athlète • Adhérent ASH
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Bonjour, {user.first_name} 👋
            </h1>
            <p className="text-indigo-200 text-sm sm:text-base max-w-2xl leading-relaxed">
              Bienvenue sur votre espace personnel de l'Association Sportive Houra. Suivez vos activités, gérez vos séances d'entraînement et visualisez vos bilans de progression.
            </p>
          </div>

          {/* Quick Profile Parameters in Header */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 shrink-0 text-xs space-y-2 min-w-[240px]">
            <h4 className="font-bold text-white/90 border-b border-white/10 pb-1.5 uppercase tracking-wider text-[10px]">Paramètres Indispensables</h4>
            <div className="flex justify-between">
              <span className="text-indigo-200 font-medium">Adresse email:</span>
              <span className="text-white font-semibold truncate max-w-[130px]">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-indigo-200 font-medium">Date de naissance:</span>
              <span className="text-white font-semibold">
                {user.birth_date || user.birthDate 
                  ? new Date(user.birth_date || user.birthDate).toLocaleDateString('fr-FR')
                  : 'Non spécifiée'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-indigo-200 font-medium">Niveau d'assurance:</span>
              <span className="text-white font-bold bg-indigo-500/30 px-1.5 py-0.5 rounded text-[10px]">Garantie de base</span>
            </div>
          </div>
        </div>
      </div>

      {/* Core KPI Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-150 shadow-sm flex items-center space-x-3.5 rounded-2xl hover:shadow-md transition-all">
          <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Séances à venir</p>
            <h4 className="text-xl font-black text-gray-900">{memberUpcomingSessions.length}</h4>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-150 shadow-sm flex items-center space-x-3.5 rounded-2xl hover:shadow-md transition-all">
          <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Entraînements passés</p>
            <h4 className="text-xl font-black text-gray-900">{memberPastSessions.length}</h4>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-150 shadow-sm flex items-center space-x-3.5 rounded-2xl hover:shadow-md transition-all">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Volume d'effort</p>
            <h4 className="text-xl font-black text-gray-900">{memberTotalTrainedHours}h <span className="text-xs font-normal text-gray-500">cumulées</span></h4>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-150 shadow-sm flex items-center space-x-3.5 rounded-2xl hover:shadow-md transition-all">
          <div className="p-2.5 bg-violet-50 text-violet-700 rounded-xl">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Disciplines validées</p>
            <h4 className="text-xl font-black text-gray-900">{memberApprovedDisciplines.length} <span className="text-xs font-normal text-gray-500">/ {(memberRegistrations || []).length}</span></h4>
          </div>
        </Card>
      </div>

      {/* Visual Activity Graph Section */}
      {memberApprovedDisciplines.length > 0 && memberActivitySessionsData.some(d => d['Séances réservées'] > 0) && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-gray-800">Fréquence d'entraînement par Discipline</h2>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={memberActivitySessionsData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [`${value} séance(s) réservée(s)`, 'Séances']} cursor={{ fill: '#f3f4f6' }} />
                <Bar dataKey="Séances réservées" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Sub-tabs Selection */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setMemberTab('sessions')}
          className={`pb-4 px-6 font-bold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 ${
            memberTab === 'sessions' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Mes Séances Réservées
          {memberUpcomingSessions.length > 0 && (
            <span className="ml-1.5 bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {memberUpcomingSessions.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setMemberTab('activities')}
          className={`pb-4 px-6 font-bold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 ${
            memberTab === 'activities' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Activity className="w-4 h-4" />
          Mes Disciplines & Adhésions
          {memberPendingDisciplines.length > 0 ? (
            <span className="ml-1.5 bg-amber-500 text-amber-950 text-[10px] px-1.5 py-0.5 rounded-full font-bold animate-pulse">
              {memberPendingDisciplines.length} en attente
            </span>
          ) : memberApprovedDisciplines.length > 0 ? (
            <span className="ml-1.5 bg-emerald-500/20 text-emerald-700 text-[10px] px-1.5 py-0.5 rounded-full font-bold border border-emerald-500/30">
              {memberApprovedDisciplines.length} validée(s)
            </span>
          ) : null}
        </button>
      </div>

      {/* TAB 1: SESSIONS */}
      {memberTab === 'sessions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex bg-gray-100 p-1 rounded-xl space-x-1 self-start shadow-inner border border-gray-200/50">
              <button
                onClick={() => setMemberSessionFilter('upcoming')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                  memberSessionFilter === 'upcoming' 
                    ? 'bg-white text-indigo-950 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-950'
                }`}
              >
                À venir ({memberUpcomingSessions.length})
              </button>
              <button
                onClick={() => setMemberSessionFilter('past')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                  memberSessionFilter === 'past' 
                    ? 'bg-white text-indigo-950 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-950'
                }`}
              >
                Historique ({memberPastSessions.length})
              </button>
              <button
                onClick={() => setMemberSessionFilter('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 ${
                  memberSessionFilter === 'all' 
                    ? 'bg-white text-indigo-950 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-950'
                }`}
              >
                Toutes ({memberSessions?.length || 0})
              </button>
            </div>

            <Link to="/dashboard/activity-signup">
              <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold gap-1.5 shadow-sm text-xs w-full sm:w-auto">
                <Compass className="w-4 h-4" />
                Réserver un nouveau créneau →
              </Button>
            </Link>
          </div>

          {loadingMemberSessions ? (
            <div className="flex justify-center items-center py-12">
              <Loader className="animate-spin text-indigo-600" size={24} />
            </div>
          ) : !memberDisplayedSessions || memberDisplayedSessions.length === 0 ? (
            <Card className="p-12 text-center rounded-2xl border border-dashed border-gray-300 bg-white space-y-4">
              <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-gray-800 font-bold text-sm">Aucune séance trouvée</p>
                <p className="text-gray-500 text-xs max-w-sm mx-auto">
                  {memberSessionFilter === 'upcoming' 
                    ? "Vous n'avez pas de séance planifiée prochainement. Trouvez vos créneaux et commencez à vous entraîner !" 
                    : "Votre historique d'entraînement est vide pour le moment."}
                </p>
              </div>
              {memberSessionFilter === 'upcoming' && (
                <Link to="/dashboard/activity-signup">
                  <Button size="sm" variant="outline" className="mt-2 text-xs font-semibold rounded-xl text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                    Consulter les créneaux disponibles
                  </Button>
                </Link>
              )}
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {memberDisplayedSessions.map((session) => {
                const myFeedback = memberFeedbacks?.find(
                  (f) => Number(f.session_id) === Number(session.id)
                );
                const isUpcoming = new Date(session.session_date) >= memberNow;

                return (
                  <Card key={session.id} className="p-5 bg-white border border-gray-100 shadow-sm rounded-2xl relative overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-indigo-500"></div>

                    <div className="space-y-4">
                      {/* Title & Cancel button */}
                      <div className="flex justify-between items-start pl-1.5">
                        <div className="space-y-1">
                          <span className="inline-block text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2 py-0.5 rounded-full">
                            {session.activity_name || 'Section'}
                          </span>
                          <h3 className="text-base font-extrabold text-gray-900 leading-snug">{session.title}</h3>
                        </div>
                        
                        {isUpcoming ? (
                          <Button
                            onClick={() => {
                              if (window.confirm(`Êtes-vous sûr de vouloir annuler votre réservation pour la séance : "${session.title}" ?`)) {
                                handleCancelReservation(session.id);
                              }
                            }}
                            variant="ghost"
                            size="icon"
                            disabled={isCancelling && cancellingId === session.id}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl h-8 w-8 transition-colors shrink-0"
                            title="Annuler ma réservation"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        ) : (
                          <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md shrink-0">
                            Séance Passée
                          </span>
                        )}
                      </div>

                      {/* Detail list */}
                      <div className="grid grid-cols-2 gap-2 pl-1.5 text-xs text-gray-600 py-1 bg-gray-50/50 rounded-xl p-2.5">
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
                            <p className="font-semibold text-gray-800 truncate max-w-[130px]" title={session.location || "Non spécifié"}>
                              {session.location || "Halle des sports"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <div>
                            <p className="text-[10px] text-gray-400 font-medium">Durée</p>
                            <p className="font-semibold text-gray-800">{session.duration_minutes || session.durationMinutes || 60} min</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <div>
                            <p className="text-[10px] text-gray-400 font-medium">Encadrant</p>
                            <p className="font-semibold text-gray-800 truncate max-w-[130px]" title={session.coach_name || "Coach Club"}>
                              {session.coach_name || "Coach Club"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Instructions */}
                      {session.description ? (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-150 pl-1.5 text-xs">
                          <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-slate-700 mb-0.5 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5 text-slate-500" />
                            Programme & Consignes :
                          </h4>
                          <p className="text-gray-600 leading-relaxed font-medium">
                            {session.description}
                          </p>
                        </div>
                      ) : null}

                      {/* Personal Feedback */}
                      {myFeedback ? (
                        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 pl-1.5 space-y-0.5 text-xs">
                          <h4 className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                            Bilan Personnalisé du Coach :
                          </h4>
                          <p className="italic leading-relaxed text-indigo-950 font-medium">
                            "{myFeedback.feedback}"
                          </p>
                        </div>
                      ) : null}
                    </div>

                    {!session.description && !myFeedback && (
                      <p className="text-[10px] text-gray-400 italic pl-1.5 mt-2.5">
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

      {/* TAB 2: DISCIPLINES */}
      {memberTab === 'activities' && (
        <div className="space-y-6">
          <Card className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl flex items-start space-x-3 text-blue-950">
            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-bold text-blue-900">Fonctionnement des Adhésions Sportives</p>
              <p className="leading-relaxed text-blue-800">
                L'adhésion à une section sportive (discipline) est obligatoire pour réserver des séances individuelles de ce sport. Pour chaque discipline sportive, vous devez soumettre un certificat médical d'aptitude. Vos documents sont ensuite examinés et validés par les administrateurs du club.
              </p>
            </div>
          </Card>

          {loadingMemberRegistrations ? (
            <div className="flex justify-center items-center py-12">
              <Loader className="animate-spin text-indigo-600" size={24} />
            </div>
          ) : !memberRegistrations || memberRegistrations.length === 0 ? (
            <Card className="p-12 text-center rounded-2xl border border-dashed border-gray-300 bg-white space-y-4">
              <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                <Activity className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-gray-800 font-bold text-sm">Aucune adhésion en cours</p>
                <p className="text-gray-500 text-xs max-w-sm mx-auto">
                  Vous n'avez pas encore demandé à adhérer à une section de l'AS Houra. Soumettez un certificat médical et choisissez votre discipline pour commencer !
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
              {memberRegistrations.map((reg) => {
                const activityDetails = activities?.find(a => Number(a.id) === Number(reg.activity_id));
                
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
                          Réfusé / À corriger
                        </span>
                      );
                    case 'pending':
                    default:
                      return (
                        <span className="inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full font-bold animate-pulse">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                          En cours d'examen
                        </span>
                      );
                  }
                };

                return (
                  <Card key={reg.id} className="p-6 bg-white border border-gray-150 shadow-sm rounded-2xl relative overflow-hidden flex flex-col justify-between">
                    <div 
                      className="absolute top-0 left-0 right-0 h-1.5" 
                      style={{ backgroundColor: activityDetails?.color || '#4f46e5' }}
                    />

                    <div className="space-y-4">
                      {/* Title & Status */}
                      <div className="flex justify-between items-start gap-2 pt-1">
                        <div>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                            {activityDetails?.category || 'Sport'}
                          </p>
                          <h3 className="text-lg font-extrabold text-gray-900 tracking-tight leading-snug">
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

                      {/* Parameters Table */}
                      <div className="space-y-2 pt-2 border-t border-gray-100 text-xs">
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-gray-500 font-medium">Niveau déclaré</span>
                          <span className="font-bold text-gray-800 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                            {reg.level || 'Intermédiaire'}
                          </span>
                        </div>

                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5 text-gray-400" />
                            Certificat médical
                          </span>
                          <span className="font-medium text-gray-800 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            Fourni : <span className="font-bold max-w-[120px] truncate" title={reg.medical_certificate}>{reg.medical_certificate || 'certificat.pdf'}</span>
                          </span>
                        </div>

                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
                            Assurance complémentaire
                          </span>
                          <span className="font-bold text-gray-800">
                            {reg.extra_insurance ? (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Souscrite (+10€)</span>
                            ) : (
                              <span className="text-gray-500 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">Non souscrite</span>
                            )}
                          </span>
                        </div>

                        {reg.emergency_contact && (
                          <div className="flex justify-between items-center py-0.5">
                            <span className="text-gray-500 font-medium flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 text-gray-400" />
                              Contact d'urgence
                            </span>
                            <span className="font-bold text-gray-800 truncate max-w-[150px]" title={reg.emergency_contact}>
                              {reg.emergency_contact}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Status Advice banner */}
                      {reg.status === 'pending' && (
                        <div className="p-3 bg-amber-50/50 border border-amber-200/50 rounded-xl text-[11px] text-amber-900 space-y-0.5">
                          <span className="font-bold flex items-center gap-1 text-amber-950">
                            <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            Instruction administrative
                          </span>
                          <p className="text-amber-800 leading-normal">
                            Dès que votre certificat sera validé, les réservations de créneaux d'entraînement vous seront ouvertes dans l'onglet <strong>Mes Séances Réservées</strong>.
                          </p>
                        </div>
                      )}

                      {reg.status === 'rejected' && (
                        <div className="p-3 bg-red-50/50 border border-red-200/50 rounded-xl text-[11px] text-red-900 space-y-0.5">
                          <span className="font-bold flex items-center gap-1 text-red-950">
                            <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            Pièce jugée non conforme
                          </span>
                          <p className="text-red-800 leading-normal">
                            Veuillez recharger un certificat médical d'aptitude sportive valide au format PDF dans la section inscription pour débloquer votre dossier.
                          </p>
                        </div>
                      )}

                      {reg.status === 'approved' && (
                        <div className="p-3 bg-emerald-50/55 border border-emerald-200/50 rounded-xl text-[11px] text-emerald-950 space-y-0.5 flex items-start gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block text-emerald-950">Autorisation d'accès accordée !</span>
                            <p className="text-emerald-800 leading-normal">
                              Votre dossier est conforme. Vous pouvez planifier et participer à l'ensemble des cours programmés pour cette discipline.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {reg.status === 'approved' && (
                      <div className="pt-3 border-t border-gray-100 mt-4 flex justify-end">
                        <Button 
                          onClick={() => {
                            setMemberTab('sessions');
                            setMemberSessionFilter('upcoming');
                          }}
                          variant="ghost" 
                          size="sm" 
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg py-1 h-auto px-2"
                        >
                          Réserver un cours <ArrowRight className="w-3 h-3 ml-1" />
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

      {/* InformationalNotice Board / Club rules card */}
      <Card className="p-6 bg-slate-50 border border-slate-250 rounded-2xl">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-3">
          <Shield className="w-5 h-5 text-indigo-600" />
          Charte & Directives Générales de l'AS Houra
        </h3>
        <div className="grid md:grid-cols-3 gap-6 text-xs text-gray-600 leading-relaxed">
          <div className="space-y-1.5">
            <h4 className="font-bold text-gray-800">1. Présentation des pièces</h4>
            <p>La présentation d'un certificat médical d'absence de contre-indication de moins de 1 an est légalement requise pour l'octroi d'une licence sportive associative active.</p>
          </div>
          <div className="space-y-1.5">
            <h4 className="font-bold text-gray-800">2. Respect des réservations</h4>
            <p>Les places par créneaux étant limitées pour assurer la qualité pédagogique de l'encadrement, merci de procéder à votre annulation de réservation au moins 2 heures en avance.</p>
          </div>
          <div className="space-y-1.5">
            <h4 className="font-bold text-gray-800">3. Support & Secrétariat</h4>
            <p>Pour toute question relative aux frais d'adhésion, au contrat d'assurance ou à la mise à jour de vos données civiles, contactez le bureau via <strong>contact@association-houra.dz</strong>.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
