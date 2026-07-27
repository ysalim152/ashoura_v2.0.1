import { useAuth } from '../../hooks/useAuth';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAppSettings, saveAppSettings, AppSettings } from './settingsApi';
import { AuditLog } from './AuditLog';
import toast from 'react-hot-toast';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Globe,
  FileText,
  Clock,
  CreditCard,
  UserCheck,
  Trophy,
  Wrench,
  ShieldCheck,
  AlertTriangle,
  Save,
  RotateCcw,
  Sliders,
  Check,
  Loader,
  Bell,
  Eye,
  Lock,
  Server,
  User,
  Camera,
  Upload,
  Trash2,
  History
} from 'lucide-react';

const DEFAULT_SETTINGS: AppSettings = {
  associationName: "AppAss - Association Sportive",
  supportEmail: "contact@appass.fr",
  phone: "+33 1 23 45 67 89",
  address: "12 Rue de la Paix, 75002 Paris",
  website: "https://www.appass.fr",
  siret: "12345678900012",
  maxSessionsPerUser: 5,
  cancellationWindow: 24,
  allowGuests: true,
  annualFee: 150,
  enableTournaments: true,
  enableEquipments: true,
  enableEmailNotifications: true,
  publicSchedule: true,
  maintenanceMode: false,
  maintenanceMessage: "Le site est actuellement en maintenance pour mise à jour.",
  openRegistration: true,
  logRetentionDays: 90,
  adminRegistrationCode: "ADMIN123",
  coachRegistrationCode: "COACH123",
  memberRegistrationCode: ""
};

export function Settings() {
  const { user, token, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const isUserAdmin = user?.role === 'admin';
  
  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'general' | 'reservations' | 'modules' | 'security' | 'preferences' | 'audit'>(
    tabFromUrl && ['general', 'reservations', 'modules', 'security', 'preferences', 'audit'].includes(tabFromUrl)
      ? (tabFromUrl as any)
      : isUserAdmin ? 'general' : 'preferences'
  );

  useEffect(() => {
    if (tabFromUrl && ['general', 'reservations', 'modules', 'security', 'preferences', 'audit'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl as any);
    }
  }, [tabFromUrl]);

  const handleTabChange = (tab: 'general' | 'reservations' | 'modules' | 'security' | 'preferences' | 'audit') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Local state for all settings form fields
  const [formData, setFormData] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Password change fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Notifications preference local state
  const [prefEmailSessions, setPrefEmailSessions] = useState(() => {
    return localStorage.getItem(`pref_email_sessions_${user?.id}`) !== 'false';
  });
  const [prefEmailTournaments, setPrefEmailTournaments] = useState(() => {
    return localStorage.getItem(`pref_email_tournaments_${user?.id}`) !== 'false';
  });
  const [prefSmsReminders, setPrefSmsReminders] = useState(() => {
    return localStorage.getItem(`pref_sms_reminders_${user?.id}`) === 'true';
  });
  const [prefMonthlyNewsletter, setPrefMonthlyNewsletter] = useState(() => {
    return localStorage.getItem(`pref_monthly_newsletter_${user?.id}`) !== 'false';
  });

  // Privacy preferences
  const [prefShareContactWithCoaches, setPrefShareContactWithCoaches] = useState(() => {
    return localStorage.getItem(`pref_share_contact_${user?.id}`) !== 'false';
  });
  const [prefAppearInDirectory, setPrefAppearInDirectory] = useState(() => {
    return localStorage.getItem(`pref_appear_directory_${user?.id}`) !== 'false';
  });
  const [prefHideAge, setPrefHideAge] = useState(() => {
    return localStorage.getItem(`pref_hide_age_${user?.id}`) === 'true';
  });

  // Interface customization preferences
  const [prefCompactMode, setPrefCompactMode] = useState(() => {
    return localStorage.getItem(`pref_compact_mode_${user?.id}`) === 'true';
  });
  const [prefDefaultCalendarView, setPrefDefaultCalendarView] = useState(() => {
    return localStorage.getItem(`pref_calendar_view_${user?.id}`) || 'list';
  });

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error("Veuillez remplir tous les champs de mot de passe.");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Le nouveau mot de passe doit comporter au moins 6 caractères.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Le nouveau mot de passe et sa confirmation ne correspondent pas.");
      return;
    }

    setChangingPassword(true);
    try {
      const response = await fetch('/api/users/profile/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token || ''
        },
        body: JSON.stringify({
          oldPassword,
          newPassword
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success("Mot de passe mis à jour avec succès !");
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        throw new Error(data.error || "Erreur lors de la mise à jour du mot de passe.");
      }
    } catch (err: any) {
      toast.error(err.message || "Impossible de mettre à jour le mot de passe.");
    } finally {
      setChangingPassword(false);
    }
  };

  // Load settings via React Query
  const { data: dbSettings, isLoading, isError } = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => {
      if (!token) throw new Error("Authentification requise");
      return getAppSettings(token);
    },
    enabled: !!token
  });

  // Sync loaded DB settings to state
  useEffect(() => {
    if (dbSettings) {
      setFormData(dbSettings);
    }
  }, [dbSettings]);

  // Mutation to save settings
  const { mutate: handleSave, isPending: isSaving } = useMutation({
    mutationFn: (newSettings: AppSettings) => {
      if (!token) throw new Error("Authentification requise");
      return saveAppSettings(token, newSettings);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['app-settings'], data);
      toast.success('Paramètres enregistrés et appliqués avec succès !');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Une erreur est survenue lors de la sauvegarde.');
    }
  });

  const handleChange = (key: keyof AppSettings, value: any) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.associationName.trim()) {
      toast.error("Le nom de l'association ne peut pas être vide.");
      return;
    }
    if (!formData.supportEmail.trim()) {
      toast.error("L'adresse email de support ne peut pas être vide.");
      return;
    }
    handleSave(formData);
  };

  const handleResetToDefaults = () => {
    if (window.confirm("Êtes-vous sûr de vouloir réinitialiser TOUS les paramètres aux valeurs d'usine par défaut ?")) {
      setFormData(DEFAULT_SETTINGS);
      toast.success("Paramètres réinitialisés dans le formulaire (cliquez sur Enregistrer pour appliquer)");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-4">
        <Loader className="animate-spin text-blue-600" size={36} />
        <span className="text-sm font-semibold text-gray-500">Chargement des configurations administratives...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-950 tracking-tight">
              Paramètres
            </h1>
            <p className="text-xs text-gray-500 font-semibold mt-0.5">
              {isUserAdmin 
                ? "Configurez l'exploitation de la plateforme et la maintenance de l'application." 
                : "Gérez vos préférences de notifications et la sécurité de votre compte."}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation panel */}
        <div className="w-full lg:w-64 shrink-0 space-y-2">
          {isUserAdmin && (
            <>
              <button
                type="button"
                onClick={() => handleTabChange('general')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'general'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Building2 size={16} />
                Association & Contact
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('reservations')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'reservations'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Clock size={16} />
                Règles & Réservations
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('modules')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'modules'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Wrench size={16} />
                Modules & Visibilité
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('security')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'security'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <ShieldCheck size={16} />
                Maintenance & Sécurité
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('audit')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'audit'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <History size={16} />
                Journal d'Audit
              </button>
            </>
          )}

          {!isUserAdmin && (
            <>
              <button
                type="button"
                onClick={() => handleTabChange('preferences')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'preferences'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Bell size={16} />
                Préférences & Notifications
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('security')}
                className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                  activeTab === 'security'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Lock size={16} />
                Sécurité & Mot de passe
              </button>
            </>
          )}
        </div>

        {/* Dynamic config form */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-6">


          {activeTab === 'preferences' && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Bell className="text-blue-600" size={18} />
                  Mes Préférences & Notifications
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Gérer les canaux de communication et types de notifications que vous souhaitez recevoir de la part de l'association.
                </p>
              </div>
              <CardContent className="p-6 space-y-6">
                {/* Section 1: Notifications */}
                <div className="space-y-4">
                  <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-1.5">
                    <Bell className="text-blue-600 w-4 h-4" />
                    Canaux de Communication
                  </h3>
                  <div className="divide-y divide-gray-100">
                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Inscriptions aux séances</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Recevoir un e-mail de confirmation lors de votre inscription ou désinscription à un entraînement ou événement.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefEmailSessions}
                          onChange={(e) => {
                            setPrefEmailSessions(e.target.checked);
                            localStorage.setItem(`pref_email_sessions_${user?.id}`, String(e.target.checked));
                            toast.success("Préférence enregistrée !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Rappels & Compétitions</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Être notifié des nouveaux tournois, modifications de matchs ou annonces de compétitions sportives de votre groupe.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefEmailTournaments}
                          onChange={(e) => {
                            setPrefEmailTournaments(e.target.checked);
                            localStorage.setItem(`pref_email_tournaments_${user?.id}`, String(e.target.checked));
                            toast.success("Préférence enregistrée !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Alertes par SMS de dernière minute</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Recevoir un SMS urgent si une séance à laquelle vous participez est annulée ou déplacée au dernier moment.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefSmsReminders}
                          onChange={(e) => {
                            setPrefSmsReminders(e.target.checked);
                            localStorage.setItem(`pref_sms_reminders_${user?.id}`, String(e.target.checked));
                            toast.success("Préférence enregistrée !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Newsletter de l'association</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Recevoir les actualités mensuelles, interviews de sportifs et comptes-rendus des événements festifs.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefMonthlyNewsletter}
                          onChange={(e) => {
                            setPrefMonthlyNewsletter(e.target.checked);
                            localStorage.setItem(`pref_monthly_newsletter_${user?.id}`, String(e.target.checked));
                            toast.success("Préférence enregistrée !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Privacy / Confidentiality */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-1.5">
                    <Lock className="text-blue-600 w-4 h-4" />
                    Confidentialité & Visibilité du Profil
                  </h3>
                  <div className="divide-y divide-gray-100">
                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Partager mes coordonnées</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Permettre aux éducateurs et entraîneurs du club de consulter mon numéro de téléphone et mon adresse de messagerie pour faciliter la coordination.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefShareContactWithCoaches}
                          onChange={(e) => {
                            setPrefShareContactWithCoaches(e.target.checked);
                            localStorage.setItem(`pref_share_contact_${user?.id}`, String(e.target.checked));
                            toast.success("Paramètre de confidentialité enregistré !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Annuaire public des membres</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Apparaître dans la liste ou l'annuaire interne des licenciés du club disponible pour les autres athlètes de l'association.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefAppearInDirectory}
                          onChange={(e) => {
                            setPrefAppearInDirectory(e.target.checked);
                            localStorage.setItem(`pref_appear_directory_${user?.id}`, String(e.target.checked));
                            toast.success("Paramètre de confidentialité enregistré !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Masquer mon âge civil</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Ne pas afficher mon âge exact ou ma date de naissance sur mon profil public ou dans les classements de tournois aux autres membres.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefHideAge}
                          onChange={(e) => {
                            setPrefHideAge(e.target.checked);
                            localStorage.setItem(`pref_hide_age_${user?.id}`, String(e.target.checked));
                            toast.success("Paramètre de confidentialité enregistré !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Interface & Display options */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider border-b border-gray-100 pb-2 flex items-center gap-1.5">
                    <Sliders className="text-blue-600 w-4 h-4" />
                    Personnalisation de l'Interface
                  </h3>
                  <div className="divide-y divide-gray-100">
                    <div className="py-3.5 flex items-center justify-between gap-6">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Mode d'affichage compact</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Réduire les espacements et les marges dans les listes de séances et tableaux de bord pour afficher plus d'informations à l'écran.
                        </p>
                      </div>
                      <div>
                        <input
                          type="checkbox"
                          checked={prefCompactMode}
                          onChange={(e) => {
                            setPrefCompactMode(e.target.checked);
                            localStorage.setItem(`pref_compact_mode_${user?.id}`, String(e.target.checked));
                            toast.success("Préférence d'affichage mise à jour !");
                          }}
                          className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="space-y-0.5">
                        <span className="font-bold text-gray-800 text-sm">Affichage par défaut du calendrier</span>
                        <p className="text-xs text-gray-400 max-w-lg">
                          Sélectionnez la vue par défaut que vous souhaitez afficher en premier lorsque vous ouvrez la réservation de créneaux.
                        </p>
                      </div>
                      <div className="w-full sm:w-48 shrink-0">
                        <select
                          value={prefDefaultCalendarView}
                          onChange={(e) => {
                            setPrefDefaultCalendarView(e.target.value);
                            localStorage.setItem(`pref_calendar_view_${user?.id}`, e.target.value);
                            toast.success("Préférence de calendrier mise à jour !");
                          }}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="list">Liste des créneaux</option>
                          <option value="weekly">Grille hebdomadaire</option>
                          <option value="monthly">Calendrier mensuel</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}



          {activeTab === 'security' && !isUserAdmin && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Lock className="text-blue-600" size={18} />
                  Sécurité & Mot de passe
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Modifiez votre mot de passe pour assurer la confidentialité et la sécurité de votre compte.
                </p>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 max-w-md">
                  <div className="space-y-1.5">
                    <Label htmlFor="oldPassword" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Ancien mot de passe
                    </Label>
                    <Input
                      id="oldPassword"
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="••••••••"
                      className="rounded-xl border-gray-200"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="newPassword" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Nouveau mot de passe
                    </Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="rounded-xl border-gray-200"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Confirmer le nouveau mot de passe
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="rounded-xl border-gray-200"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-start pt-2">
                  <Button
                    type="button"
                    onClick={handleChangePassword}
                    disabled={changingPassword}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-10 px-5 rounded-xl flex items-center gap-1.5 shadow-xs"
                  >
                    {changingPassword ? (
                      <>
                        <Loader className="animate-spin w-4 h-4" />
                        Modification en cours...
                      </>
                    ) : (
                      <>
                        <Lock size={14} />
                        Mettre à jour le mot de passe
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'general' && (
            <Card className="rounded-2xl border-gray-150 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Building2 className="text-blue-600" size={18} />
                  Fiche de l'Association Sportive
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Ces informations apparaissent sur le portail public, les reçus de cotisation et les communications.
                </p>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="associationName" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Nom officiel *
                    </Label>
                    <Input
                      id="associationName"
                      value={formData.associationName}
                      disabled={!isUserAdmin}
                      onChange={(e) => handleChange('associationName', e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="siret" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Numéro SIRET
                    </Label>
                    <Input
                      id="siret"
                      value={formData.siret}
                      disabled={!isUserAdmin}
                      onChange={(e) => handleChange('siret', e.target.value)}
                      placeholder="123 456 789 00012"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="supportEmail" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Adresse Email de Support *
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="supportEmail"
                        type="email"
                        className="pl-9"
                        value={formData.supportEmail}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('supportEmail', e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Téléphone de contact
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        className="pl-9"
                        value={formData.phone}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('phone', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="address" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Adresse du Siège Social
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="address"
                        className="pl-9"
                        value={formData.address}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('address', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="website" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Site Web de l'association
                    </Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="website"
                        type="url"
                        className="pl-9"
                        value={formData.website}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('website', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'reservations' && (
            <Card className="rounded-2xl border-gray-150 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Clock className="text-blue-600" size={18} />
                  Règles & Limites d'Inscription
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Définissez les restrictions d'accès aux séances, événements et conditions financières d'adhésion.
                </p>
              </div>
              <CardContent className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20">
                    <Label htmlFor="maxSessionsPerUser" className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                      Inscriptions simultanées max
                    </Label>
                    <p className="text-[11px] text-gray-400 mb-2 leading-relaxed">
                      Nombre maximal de réservations actives de séances qu'un membre peut détenir simultanément.
                    </p>
                    <Input
                      id="maxSessionsPerUser"
                      type="number"
                      min={1}
                      max={50}
                      value={formData.maxSessionsPerUser}
                      disabled={!isUserAdmin}
                      onChange={(e) => handleChange('maxSessionsPerUser', Number(e.target.value))}
                      required
                    />
                  </div>

                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20">
                    <Label htmlFor="cancellationWindow" className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                      Délai d'annulation limite (heures)
                    </Label>
                    <p className="text-[11px] text-gray-400 mb-2 leading-relaxed">
                      Temps requis avant une séance pour permettre à un membre de se désinscrire sans pénalité.
                    </p>
                    <Input
                      id="cancellationWindow"
                      type="number"
                      min={0}
                      max={168}
                      value={formData.cancellationWindow}
                      disabled={!isUserAdmin}
                      onChange={(e) => handleChange('cancellationWindow', Number(e.target.value))}
                      required
                    />
                  </div>

                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20">
                    <Label htmlFor="annualFee" className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                      Montant de la Cotisation Annuelle (€)
                    </Label>
                    <p className="text-[11px] text-gray-400 mb-2 leading-relaxed">
                      Cotisation standard appliquée à la création du compte adhérent.
                    </p>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="annualFee"
                        type="number"
                        min={0}
                        className="pl-9"
                        value={formData.annualFee}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('annualFee', Number(e.target.value))}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20 flex flex-col justify-between">
                    <div>
                      <Label className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                        Invités Externes
                      </Label>
                      <p className="text-[11px] text-gray-400 mb-3 leading-relaxed">
                        Autoriser les membres à inviter des non-adhérents aux événements de l'association.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                      <input
                        id="allowGuests"
                        type="checkbox"
                        checked={formData.allowGuests}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('allowGuests', e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded-sm focus:ring-blue-500"
                      />
                      <Label htmlFor="allowGuests" className="text-sm font-semibold text-gray-700 cursor-pointer">
                        Activer la réservation pour les invités
                      </Label>
                    </div>
                  </div>

                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'modules' && (
            <Card className="rounded-2xl border-gray-150 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Wrench className="text-blue-600" size={18} />
                  Activation des Modules & Visibilité
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Contrôlez les onglets actifs et les types de notifications automatisées de l'écosystème.
                </p>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="divide-y divide-gray-100">
                  
                  {/* Tournaments Module */}
                  <div className="py-4 flex items-center justify-between gap-6">
                    <div className="space-y-1">
                      <span className="font-bold text-gray-800 text-sm flex items-center gap-2">
                        <Trophy className="text-fuchsia-500" size={16} />
                        Module "Tournois"
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed max-w-lg">
                        Activer l'organisation, la planification, le tirage et l'envoi d'invitations groupées pour les compétitions sportives internes.
                      </p>
                    </div>
                    <div>
                      <input
                        type="checkbox"
                        checked={formData.enableTournaments}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('enableTournaments', e.target.checked)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Equipments Module */}
                  <div className="py-4 flex items-center justify-between gap-6">
                    <div className="space-y-1">
                      <span className="font-bold text-gray-800 text-sm flex items-center gap-2">
                        <Wrench className="text-amber-500" size={16} />
                        Module "Équipements & Inventaires"
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed max-w-lg">
                        Permettre aux entraîneurs et membres de l'administration de suivre les équipements matériels de sport, leur quantité et les inspections.
                      </p>
                    </div>
                    <div>
                      <input
                        type="checkbox"
                        checked={formData.enableEquipments}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('enableEquipments', e.target.checked)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Email alerts */}
                  <div className="py-4 flex items-center justify-between gap-6">
                    <div className="space-y-1">
                      <span className="font-bold text-gray-800 text-sm flex items-center gap-2">
                        <Bell className="text-blue-500" size={16} />
                        Notifications Email Automatiques
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed max-w-lg">
                        Déclencher l'envoi d'emails transactionnels (confirmation d'inscription, rappels, annulations de séances).
                      </p>
                    </div>
                    <div>
                      <input
                        type="checkbox"
                        checked={formData.enableEmailNotifications}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('enableEmailNotifications', e.target.checked)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Public schedule */}
                  <div className="py-4 flex items-center justify-between gap-6">
                    <div className="space-y-1">
                      <span className="font-bold text-gray-800 text-sm flex items-center gap-2">
                        <Eye className="text-cyan-500" size={16} />
                        Planning Public (Visibilité Extérieure)
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed max-w-lg">
                        Rendre le calendrier et le programme des entraînements visibles aux internautes non identifiés pour attirer de nouveaux adhérents.
                      </p>
                    </div>
                    <div>
                      <input
                        type="checkbox"
                        checked={formData.publicSchedule}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('publicSchedule', e.target.checked)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                  </div>

                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'security' && isUserAdmin && (
            <Card className="rounded-2xl border-gray-150 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <ShieldCheck className="text-blue-600" size={18} />
                  Maintenance & Sécurité d'Accès
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Verrouillez l'application ou régulez la rétention des données de sécurité de votre serveur.
                </p>
              </div>
              <CardContent className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  {/* Maintenance Mode toggle */}
                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20">
                    <div className="flex justify-between items-center">
                      <Label className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                        Mode Maintenance (Hors-ligne)
                      </Label>
                      <input
                        type="checkbox"
                        checked={formData.maintenanceMode}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('maintenanceMode', e.target.checked)}
                        className="w-4 h-4 text-rose-600 border-gray-300 rounded focus:ring-rose-500 cursor-pointer"
                      />
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
                      Une fois activé, l'accès à la plateforme sera restreint aux seuls administrateurs sportifs avec une bannière d'alerte globale.
                    </p>
                  </div>

                  {/* Open Registration */}
                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20">
                    <div className="flex justify-between items-center">
                      <Label className="font-bold text-gray-800 text-xs uppercase tracking-wider block">
                        Ouverture des inscriptions
                      </Label>
                      <input
                        type="checkbox"
                        checked={formData.openRegistration}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('openRegistration', e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
                      Autoriser ou suspendre la création de nouveaux comptes de membres sportifs via l'écran d'enregistrement public.
                    </p>
                  </div>



                  {/* Log Retention Days */}
                  <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/20 md:col-span-2">
                    <div className="flex justify-between items-center mb-1">
                      <Label htmlFor="logRetentionDays" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Rétention des logs d'audit : <span className="text-blue-600 font-extrabold">{formData.logRetentionDays} jours</span>
                      </Label>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed mb-3">
                      Durée de conservation légale des traces de sécurité avant leur purge automatique du système.
                    </p>
                    <input
                      id="logRetentionDays"
                      type="range"
                      min={30}
                      max={365}
                      step={5}
                      value={formData.logRetentionDays}
                      disabled={!isUserAdmin}
                      onChange={(e) => handleChange('logRetentionDays', Number(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 font-bold px-1">
                      <span>30 Jours</span>
                      <span>180 Jours (Recommandé)</span>
                      <span>365 Jours</span>
                    </div>
                  </div>

                  {/* Custom maintenance message */}
                  {formData.maintenanceMode && (
                    <div className="space-y-2 border border-rose-100 p-4 rounded-xl bg-rose-50/20 md:col-span-2">
                      <Label htmlFor="maintenanceMessage" className="font-bold text-rose-800 text-xs uppercase tracking-wider block">
                        Message d'alerte de maintenance personnalisé
                      </Label>
                      <textarea
                        id="maintenanceMessage"
                        className="w-full h-20 p-2.5 text-xs text-gray-800 bg-white border border-rose-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-400"
                        value={formData.maintenanceMessage}
                        disabled={!isUserAdmin}
                        onChange={(e) => handleChange('maintenanceMessage', e.target.value)}
                        placeholder="Écrivez le motif d'interruption ici..."
                      />
                    </div>
                  )}

                  {/* Gestion et Validation des Rôles */}
                  <div className="space-y-4 border border-gray-150 p-5 rounded-2xl bg-slate-50/50 md:col-span-2">
                    <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2 border-b border-gray-150 pb-2">
                      <UserCheck className="text-blue-600 w-4.5 h-4.5" />
                      Gestion des Rôles & Validation des Accès
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Configurez les codes d'invitation requis lors de la création de nouveaux comptes. Ces codes permettent de vérifier automatiquement et de valider les privilèges d'accès associés aux rôles d'administrateurs, d'entraîneurs/coachs et d'adhérents.
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="adminRegistrationCode" className="font-bold text-gray-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-indigo-500" />
                          Code Administrateur
                        </Label>
                        <Input
                          id="adminRegistrationCode"
                          type="text"
                          value={formData.adminRegistrationCode || ''}
                          disabled={!isUserAdmin}
                          onChange={(e) => handleChange('adminRegistrationCode', e.target.value)}
                          placeholder="Ex: ADMIN123"
                          className="bg-white border-gray-200 focus-visible:ring-blue-600 font-mono"
                        />
                        <p className="text-[10px] text-gray-400">Requis pour l'auto-validation du rôle Administrateur.</p>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="coachRegistrationCode" className="font-bold text-gray-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-teal-500" />
                          Code Coach / Éducateur
                        </Label>
                        <Input
                          id="coachRegistrationCode"
                          type="text"
                          value={formData.coachRegistrationCode || ''}
                          disabled={!isUserAdmin}
                          onChange={(e) => handleChange('coachRegistrationCode', e.target.value)}
                          placeholder="Ex: COACH123"
                          className="bg-white border-gray-200 focus-visible:ring-blue-600 font-mono"
                        />
                        <p className="text-[10px] text-gray-400">Requis pour l'auto-validation du rôle Éducateur / Coach.</p>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="memberRegistrationCode" className="font-bold text-gray-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-blue-500" />
                          Code Adhérent (Optionnel)
                        </Label>
                        <Input
                          id="memberRegistrationCode"
                          type="text"
                          value={formData.memberRegistrationCode || ''}
                          disabled={!isUserAdmin}
                          onChange={(e) => handleChange('memberRegistrationCode', e.target.value)}
                          placeholder="Laisser vide pour accès libre"
                          className="bg-white border-gray-200 focus-visible:ring-blue-600 font-mono"
                        />
                        <p className="text-[10px] text-gray-400">Laisser vide pour autoriser l'accès sans code.</p>
                      </div>
                    </div>
                  </div>

                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'audit' && isUserAdmin && (
            <div className="space-y-6">
              <AuditLog />
            </div>
          )}

          {/* Quick System Card */}
          {activeTab !== 'audit' && (
            <Card className="rounded-2xl border border-gray-100 overflow-hidden bg-gray-50 p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                <Server className="w-4 h-4 text-gray-400" /> Informations Système & Traces
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono text-gray-600">
                <div>
                  <span className="font-bold text-gray-900 block">Rôle de l'opérateur :</span>
                  {user?.role === 'admin' ? 'Administrateur Principal' : user?.role === 'coach' ? 'Coach / Encadrant' : 'Adhérent'}
                </div>
                <div>
                  <span className="font-bold text-gray-900 block">Infrastructure active :</span>
                  Conteneurisé (Cloud Run)
                </div>
                <div>
                  <span className="font-bold text-gray-900 block">Base de données :</span>
                  Hybride (SQLite + Firebase Audit)
                </div>
              </div>
            </Card>
          )}

          {/* Form Actions footer */}
          {activeTab !== 'profile' && activeTab !== 'audit' && isUserAdmin && (
            <div className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetToDefaults}
                disabled={isSaving}
                className="text-gray-500 hover:text-rose-600 hover:bg-rose-50 border-gray-200 hover:border-rose-100 rounded-xl text-xs h-10 px-4 font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <RotateCcw size={14} /> Réinitialiser par défaut
              </Button>

              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-10 px-5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader className="animate-spin w-4 h-4" />
                      Enregistrement en cours...
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      Enregistrer les Paramètres
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
