import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getActivities, 
  registerForActivity, 
  getMyActivityRegistrations, 
  getAllActivityRegistrations, 
  updateActivityRegistrationStatus,
  Activity,
  ActivityRegistration
} from './activityApi';
import { getAllMembers, Member } from './memberApi';
import { 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  FileText, 
  ShieldAlert, 
  HeartPulse, 
  Users, 
  MapPin, 
  Tag, 
  Sparkles, 
  Info, 
  X, 
  PlusCircle, 
  Plus,
  Activity as ActivityIcon,
  Search,
  Filter,
  Calendar,
  ClipboardList,
  CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { Sessions } from './Sessions';

export function ActivitySignup() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const isCoach = user?.role === 'coach';
  const isManager = isAdmin || isCoach;

  // Tab state for all users (fused modules)
  const [activeTab, setActiveTab] = useState<'catalog' | 'sessions' | 'admin_registrations'>('catalog');
  const [sessionsTab, setSessionsTab] = useState<'list' | 'create'>('list');

  // Search/Filters for admin view
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>('all');

  // Registration modal state
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [formState, setFormState] = useState({
    level: 'Débutant',
    medicalCertificate: 'Fourni',
    extraInsurance: false,
    emergencyContact: '',
    comments: '',
    termsAccepted: false
  });

  // 1. Queries
  const { data: activities, isLoading: loadingActivities } = useQuery({
    queryKey: ['activities'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token,
  });

  const { data: myRegistrations, isLoading: loadingMyRegistrations } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getMyActivityRegistrations(token);
    },
    enabled: !!token,
  });

  const { data: allRegistrations, isLoading: loadingAllRegistrations } = useQuery({
    queryKey: ['all-activity-registrations'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllActivityRegistrations(token);
    },
    enabled: !!token && isManager,
  });

  const { data: allMembers } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllMembers(token);
    },
    enabled: !!token && isManager,
  });

  // 2. Mutations
  const registerMutation = useMutation({
    mutationFn: ({ activityId, data }: { activityId: number; data: any }) => {
      if (!token) throw new Error('Authentification requise.');
      return registerForActivity({ activityId, registrationData: data, token });
    },
    onSuccess: () => {
      toast.success('Votre demande d\'inscription a été soumise avec succès !');
      queryClient.invalidateQueries({ queryKey: ['my-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['all-activity-registrations'] });
      setSelectedActivity(null);
      setFormState({
        level: 'Débutant',
        medicalCertificate: 'Fourni',
        extraInsurance: false,
        emergencyContact: '',
        comments: '',
        termsAccepted: false
      });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Une erreur est survenue lors de l\'inscription.');
    }
  });

  const statusMutation = useMutation({
    mutationFn: ({ registrationId, status }: { registrationId: number; status: 'pending' | 'approved' | 'rejected' }) => {
      if (!token) throw new Error('Authentification requise.');
      return updateActivityRegistrationStatus({ registrationId, status, token });
    },
    onSuccess: (_, variables) => {
      const FrenchStatus = variables.status === 'approved' ? 'validée' : 'refusée';
      toast.success(`Inscription ${FrenchStatus} avec succès !`);
      queryClient.invalidateQueries({ queryKey: ['all-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-activity-registrations'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Une erreur est survenue lors du changement de statut.');
    }
  });

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) return;
    if (!formState.termsAccepted) {
      toast.error('Vous devez accepter le règlement intérieur.');
      return;
    }
    registerMutation.mutate({
      activityId: selectedActivity.id,
      data: {
        level: formState.level,
        medicalCertificate: formState.medicalCertificate,
        extraInsurance: formState.extraInsurance,
        emergencyContact: formState.emergencyContact,
        comments: formState.comments
      }
    });
  };

  const activeActivities = activities?.filter(a => a.status !== 'Inactif') || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 p-6 sm:p-8 rounded-3xl border border-blue-900 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-12">
          <ActivityIcon className="w-96 h-96" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-3xl">
            <span className="bg-blue-500/25 border border-blue-400/30 text-blue-300 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              Adhésions & Réservations
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Inscriptions & Séances
            </h1>
            <p className="text-blue-200 text-sm sm:text-base leading-relaxed">
              Gérez vos adhésions aux disciplines du club, soumettez vos certificats médicaux d'une part, et planifiez/réservez vos créneaux de séances d'autre part.
            </p>
          </div>
        </div>

        {/* Unified navigation tabs for all users (fusing activities and sessions) */}
        <div className="flex flex-wrap gap-2 mt-6 border-t border-white/10 pt-4 relative z-10">
          <Button
            onClick={() => {
              setSessionsTab('list');
              setActiveTab('catalog');
            }}
            variant={activeTab === 'catalog' ? 'default' : 'ghost'}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              activeTab === 'catalog' ? 'bg-white text-blue-950 hover:bg-gray-100' : 'text-blue-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ActivityIcon className="w-4 h-4 mr-2" />
            {isManager ? 'Catalogue des Disciplines' : '1. Adhérer à une Activité'}
          </Button>

          <Button
            onClick={() => {
              setSessionsTab('list');
              setActiveTab('sessions');
            }}
            variant={activeTab === 'sessions' ? 'default' : 'ghost'}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              activeTab === 'sessions' ? 'bg-white text-blue-950 hover:bg-gray-100' : 'text-blue-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4 mr-2" />
            {isManager ? 'Gestion des Séances' : '2. Réserver une Séance'}
          </Button>

          {isManager && (
            <Button
              onClick={() => {
                setSessionsTab('list');
                setActiveTab('admin_registrations');
              }}
              variant={activeTab === 'admin_registrations' ? 'default' : 'ghost'}
              className={`rounded-xl px-4 py-2 text-sm font-semibold relative ${
                activeTab === 'admin_registrations' ? 'bg-white text-blue-950 hover:bg-gray-100' : 'text-blue-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 mr-2" />
              Dossiers d'Inscription
              {allRegistrations?.filter(r => r.status === 'pending').length ? (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] h-4 w-4 rounded-full flex items-center justify-center font-bold animate-pulse">
                  {allRegistrations.filter(r => r.status === 'pending').length}
                </span>
              ) : null}
            </Button>
          )}
        </div>
      </div>

      {/* Catalog & Signup View */}
      {activeTab === 'catalog' && (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Catalog Col */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-blue-800" />
                Disciplines Actives & Licences
              </h2>
              <span className="text-xs font-semibold text-gray-500">
                {activeActivities.length} activités disponibles
              </span>
            </div>

            {loadingActivities ? (
              <div className="flex justify-center items-center py-16">
                <Clock className="w-8 h-8 text-blue-800 animate-spin" />
              </div>
            ) : activeActivities.length === 0 ? (
              <Card className="p-8 text-center text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="font-semibold">Aucune activité n'est disponible pour le moment.</p>
                <p className="text-sm">Veuillez repasser plus tard ou contacter un administrateur.</p>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {activeActivities.map((activity) => {
                  // Check if user is already registered for this activity
                  const userReg = myRegistrations?.find(r => Number(r.activity_id) === Number(activity.id));

                  return (
                    <Card 
                      key={activity.id} 
                      className="p-5 border border-gray-200/80 bg-white shadow-xs rounded-2xl flex flex-col justify-between hover:shadow-md transition-all relative overflow-hidden"
                    >
                      {/* Left vertical border representation */}
                      <div className="absolute top-0 left-0 w-2 h-full" style={{ backgroundColor: activity.color || '#3b82f6' }} />

                      <div className="pl-2 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full mb-1">
                              {activity.category || 'Tous publics'}
                            </span>
                            <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{activity.name}</h3>
                          </div>
                          <span className="text-sm font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded shrink-0 font-mono">
                            {activity.price_info || 'Inclus'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                          {activity.description || 'Pas de description supplémentaire pour le moment.'}
                        </p>

                        <div className="space-y-2 pt-2 border-t border-gray-50 text-xs text-gray-500">
                          {activity.location && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-gray-400" />
                              <span className="truncate">{activity.location}</span>
                            </div>
                          )}
                          {activity.requirements && (
                            <div className="flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-gray-400" />
                              <span className="truncate">Prérequis : <strong className="text-gray-700">{activity.requirements}</strong></span>
                            </div>
                          )}
                        </div>

                        <div className="pt-2">
                          {userReg ? (
                            <div className="w-full flex items-center justify-between p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs">
                              <div className="flex items-center gap-1.5">
                                {userReg.status === 'approved' ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    <span className="font-semibold text-emerald-800">Dossier Validé</span>
                                  </>
                                ) : userReg.status === 'rejected' ? (
                                  <>
                                    <X className="w-4 h-4 text-red-600" />
                                    <span className="font-semibold text-red-800">Dossier Refusé</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                                    <span className="font-semibold text-amber-800">En cours de validation</span>
                                  </>
                                )}
                              </div>
                              <span className="text-[10px] text-gray-400 font-mono">
                                {new Date(userReg.registered_at).toLocaleDateString()}
                              </span>
                            </div>
                          ) : (
                            <Button 
                              onClick={() => setSelectedActivity(activity)}
                              className="w-full bg-blue-800 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold py-2.5 shadow-sm"
                            >
                              S'inscrire à cette activité
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Member Subscriptions Col */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-blue-800" />
              Mes Inscriptions ({myRegistrations?.length || 0})
            </h2>

            {loadingMyRegistrations ? (
              <div className="flex justify-center items-center py-8">
                <Clock className="w-6 h-6 text-blue-800 animate-spin" />
              </div>
            ) : !myRegistrations || myRegistrations.length === 0 ? (
              <Card className="p-6 text-center text-gray-500 bg-gray-50 border border-gray-200 border-dashed rounded-2xl">
                <Info className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-semibold">Aucune inscription active.</p>
                <p className="text-xs text-gray-400 mt-1">Choisissez une discipline sportive à gauche pour rejoindre le club.</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {myRegistrations.map((reg) => {
                  const act = activities?.find(a => Number(a.id) === Number(reg.activity_id));
                  return (
                    <Card key={reg.id} className="p-4 border border-gray-200/80 bg-white rounded-2xl shadow-xs space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-gray-900 text-sm">{act?.name || `Activité #${reg.activity_id}`}</h4>
                          <p className="text-[11px] text-gray-500">Inscrit le {new Date(reg.registered_at).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          reg.status === 'approved' 
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-100'
                            : reg.status === 'rejected'
                            ? 'bg-red-50 text-red-800 border-red-100'
                            : 'bg-amber-50 text-amber-800 border-amber-100 animate-pulse'
                        }`}>
                          {reg.status === 'approved' ? 'Validé' : reg.status === 'rejected' ? 'Refusé' : 'Attente'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs border-t border-gray-50 pt-2.5 text-gray-600">
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold">Niveau</p>
                          <p className="font-semibold text-gray-800 mt-0.5">{reg.level}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold">Certificat Médical</p>
                          <p className="font-semibold text-gray-800 mt-0.5">{reg.medical_certificate}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-gray-400 text-[10px] uppercase font-bold">Assurance Corporelle</p>
                          <p className="font-semibold text-gray-800 mt-0.5">
                            {reg.extra_insurance ? '✅ Oui (Souscrite)' : '❌ Non'}
                          </p>
                        </div>
                        {reg.emergency_contact && (
                          <div className="col-span-2 border-t border-gray-50 pt-1.5">
                            <p className="text-gray-400 text-[10px] uppercase font-bold">Urgence</p>
                            <p className="font-medium text-gray-800 mt-0.5">{reg.emergency_contact}</p>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-gray-100">
                        <Link to="/dashboard/payment">
                          <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-xs">
                            <CreditCard className="w-3.5 h-3.5" />
                            {reg.payment_status === 'validated' ? 'Voir le statut du paiement' : 'Payer ma cotisation & Reçu'}
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin/Coach Manage View */}
      {activeTab === 'admin_registrations' && isManager && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-indigo-700" />
              Dossiers d'Inscriptions à Valider
            </h2>

            {/* Filter controls */}
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher un membre..."
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  className="pl-9 w-60 text-xs h-9"
                />
              </div>
              <select
                value={adminStatusFilter}
                onChange={(e) => setAdminStatusFilter(e.target.value)}
                className="bg-white border border-gray-300 rounded-lg text-xs px-3 h-9 text-gray-700"
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">⏳ En attente</option>
                <option value="approved">✅ Validés</option>
                <option value="rejected">❌ Refusés</option>
              </select>
            </div>
          </div>

          {loadingAllRegistrations ? (
            <div className="flex justify-center items-center py-16">
              <Clock className="w-8 h-8 text-indigo-700 animate-spin" />
            </div>
          ) : !allRegistrations || allRegistrations.length === 0 ? (
            <Card className="p-8 text-center text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="font-semibold">Aucun dossier d'inscription reçu.</p>
              <p className="text-sm">Les dossiers soumis par les membres s'afficheront ici.</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {allRegistrations
                .filter(reg => {
                  const m = allMembers?.find(user => Number(user.id) === Number(reg.user_id));
                  const matchesSearch = m ? `${m.first_name} ${m.last_name} ${m.email}`.toLowerCase().includes(adminSearch.toLowerCase()) : true;
                  const matchesStatus = adminStatusFilter === 'all' ? true : reg.status === adminStatusFilter;
                  return matchesSearch && matchesStatus;
                })
                .map((reg) => {
                  const m = allMembers?.find(user => Number(user.id) === Number(reg.user_id));
                  const act = activities?.find(a => Number(a.id) === Number(reg.activity_id));

                  return (
                    <Card key={reg.id} className="p-5 border border-gray-200 bg-white rounded-2xl shadow-xs">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-gray-900">
                              {m ? `${m.first_name} ${m.last_name}` : `Utilisateur #${reg.user_id}`}
                            </h4>
                            <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                              {m?.email || 'N/A'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">
                            Inscrit à l'activité : <strong className="text-blue-800">{act?.name || `Activité #${reg.activity_id}`}</strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${
                            reg.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-100'
                              : reg.status === 'rejected'
                              ? 'bg-red-50 text-red-800 border-red-100'
                              : 'bg-amber-50 text-amber-800 border-amber-100 animate-pulse'
                          }`}>
                            {reg.status === 'approved' ? 'Validé' : reg.status === 'rejected' ? 'Refusé' : 'En attente'}
                          </span>
                          <span className="text-[11px] text-gray-400 font-mono">
                            Reçu le {new Date(reg.registered_at).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Details & Metadata Grid */}
                      <div className="grid md:grid-cols-4 gap-4 py-4 text-xs text-gray-700">
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold mb-0.5">Niveau sportif</p>
                          <p className="font-semibold text-gray-900">{reg.level}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold mb-0.5">Certificat Médical</p>
                          <p className="font-semibold text-gray-900">{reg.medical_certificate}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold mb-0.5">Assurance Corporelle</p>
                          <p className="font-semibold text-gray-900">
                            {reg.extra_insurance ? '✅ Souscrite (+10€/an)' : '❌ Non'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400 text-[10px] uppercase font-bold mb-0.5">Contact Urgence</p>
                          <p className="font-semibold text-gray-900">{reg.emergency_contact || 'Non spécifié'}</p>
                        </div>
                        {reg.comments && (
                          <div className="md:col-span-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                            <p className="text-gray-400 text-[10px] uppercase font-bold mb-1">Commentaires et Informations médicales</p>
                            <p className="italic text-gray-600 leading-relaxed">"{reg.comments}"</p>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      {reg.status === 'pending' && (
                        <div className="flex justify-end gap-2 pt-2 border-t border-gray-50">
                          <Button
                            onClick={() => statusMutation.mutate({ registrationId: reg.id, status: 'rejected' })}
                            variant="outline"
                            size="sm"
                            className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                            disabled={statusMutation.isPending}
                          >
                            <X className="w-3.5 h-3.5 mr-1" />
                            Refuser l'adhésion
                          </Button>
                          <Button
                            onClick={() => statusMutation.mutate({ registrationId: reg.id, status: 'approved' })}
                            size="sm"
                            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={statusMutation.isPending}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Valider l'adhésion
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

      {/* Sessions View (Fused Module) */}
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          <Sessions hideHeader={true} onSwitchToCatalog={() => setActiveTab('catalog')} initialTab={sessionsTab} />
        </div>
      )}

      {/* Subscription Modal Form */}
      <AnimatePresence>
        {selectedActivity && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-lg w-full max-h-[90vh] overflow-y-auto flex flex-col"
            >
              <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-2xl">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Formulaire d'Inscription</h3>
                  <p className="text-xs text-gray-500">Pour l'activité <span className="font-bold text-blue-800">{selectedActivity.name}</span></p>
                </div>
                <button 
                  onClick={() => setSelectedActivity(null)}
                  className="text-gray-400 hover:text-gray-600 p-1 bg-white border border-gray-200 rounded-lg"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleRegisterSubmit} className="p-6 space-y-5 flex-1">
                {/* Practice Level */}
                <div className="space-y-1.5">
                  <Label htmlFor="level" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                    Niveau de pratique sportive
                  </Label>
                  <select
                    id="level"
                    value={formState.level}
                    onChange={(e) => setFormState(prev => ({ ...prev, level: e.target.value }))}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500 sm:text-sm text-gray-950"
                  >
                    <option value="Débutant">Débutant (Loisir / Découverte)</option>
                    <option value="Intermédiaire">Intermédiaire (Pratique régulière)</option>
                    <option value="Confirmé">Confirmé (Perfectionnement)</option>
                    <option value="Compétition">Compétition (Inscrit en tournoi / match)</option>
                  </select>
                </div>

                {/* Medical Certificate */}
                <div className="space-y-1.5">
                  <Label htmlFor="medicalCertificate" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                    Certificat Médical de non-contre-indication
                  </Label>
                  <select
                    id="medicalCertificate"
                    value={formState.medicalCertificate}
                    onChange={(e) => setFormState(prev => ({ ...prev, medicalCertificate: e.target.value }))}
                    className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500 sm:text-sm text-gray-950"
                  >
                    <option value="Fourni">Fourni (Déposé au secrétariat / format numérique)</option>
                    <option value="À fournir sous 15 jours">À fournir sous 15 jours (Engagement de remise)</option>
                    <option value="Non requis (Loisir sans compétition)">Non requis (Pratique loisir sans certificat)</option>
                  </select>
                  <p className="text-[10px] text-gray-500 italic mt-1 leading-normal">
                    La législation exige un certificat de moins de 3 ans pour toute participation à des compétitions ou matchs.
                  </p>
                </div>

                {/* Extra Insurance Option */}
                <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="extraInsurance"
                    checked={formState.extraInsurance}
                    onChange={(e) => setFormState(prev => ({ ...prev, extraInsurance: e.target.checked }))}
                    className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <div>
                    <Label htmlFor="extraInsurance" className="font-bold text-blue-950 text-xs select-none cursor-pointer">
                      Souscrire à l'Assurance Corporelle Complémentaire (+10€)
                    </Label>
                    <p className="text-[10px] text-blue-800/80 leading-normal mt-0.5">
                      Garantit une indemnisation forfaitaire supplémentaire des frais médicaux et d'invalidité en cas de sinistre ou d'accident corporel durant l'entraînement.
                    </p>
                  </div>
                </div>

                {/* Emergency contact */}
                <div className="space-y-1.5">
                  <Label htmlFor="emergencyContact" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                    Contact en cas d'urgence *
                  </Label>
                  <Input
                    id="emergencyContact"
                    placeholder="Ex: Sophie Martin (Épouse) - 06 12 34 56 78"
                    value={formState.emergencyContact}
                    onChange={(e) => setFormState(prev => ({ ...prev, emergencyContact: e.target.value }))}
                    required
                    className="rounded-xl"
                  />
                </div>

                {/* Comments */}
                <div className="space-y-1.5">
                  <Label htmlFor="comments" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                    Remarques, contre-indications ou allergies éventuelles
                  </Label>
                  <textarea
                    id="comments"
                    rows={2}
                    placeholder="Indiquez ici tout problème de santé, allergies importantes ou consignes particulières dont l'entraîneur doit être averti..."
                    value={formState.comments}
                    onChange={(e) => setFormState(prev => ({ ...prev, comments: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs text-gray-950"
                  />
                </div>

                {/* Terms agreement */}
                <div className="flex items-start gap-2 pt-2 border-t border-gray-100">
                  <input
                    type="checkbox"
                    id="termsAccepted"
                    checked={formState.termsAccepted}
                    onChange={(e) => setFormState(prev => ({ ...prev, termsAccepted: e.target.checked }))}
                    required
                    className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <Label htmlFor="termsAccepted" className="text-[11px] text-gray-600 select-none cursor-pointer leading-normal">
                    Je certifie l'exactitude des informations fournies et m'engage à respecter le règlement intérieur et la charte d'éthique de l'Association Sportive Houra.
                  </Label>
                </div>

                {/* Form Buttons */}
                <div className="flex gap-3 justify-end pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedActivity(null)}
                    className="rounded-xl text-xs font-semibold px-4"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={registerMutation.isPending}
                    className="bg-blue-800 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold px-6 shadow-sm"
                  >
                    {registerMutation.isPending ? 'Inscription...' : 'Valider l\'inscription'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
