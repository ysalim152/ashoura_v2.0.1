import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getActivities, 
  getMyActivityRegistrations, 
  getAllActivityRegistrations, 
  submitRegistrationPayment,
  validateRegistrationPayment,
  sendRegistrationPaymentReminder,
  Activity,
  ActivityRegistration
} from './activityApi';
import { getAllMembers, Member } from './memberApi';
import { 
  CreditCard, 
  Wallet, 
  Building2, 
  Download, 
  Upload, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileText, 
  Eye, 
  X, 
  Search, 
  Filter, 
  ShieldCheck, 
  QrCode, 
  Printer, 
  Sparkles, 
  ArrowRight,
  RefreshCw,
  Check,
  Zap,
  Info,
  Bell,
  Send,
  MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';

export function PaymentPage() {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';
  const isCoach = user?.role === 'coach';
  const isManager = isAdmin || isCoach;

  // View state
  const [viewMode, setViewMode] = useState<'my_payments' | 'admin_queue'>(isManager ? 'admin_queue' : 'my_payments');
  
  // Selected registration for payment workflow
  const [selectedRegId, setSelectedRegId] = useState<number | null>(null);

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'baridimob' | 'card'>('baridimob');
  const [paymentProofFile, setPaymentProofFile] = useState<string | null>(null);
  const [paymentProofName, setPaymentProofName] = useState<string>('');
  
  // Card form simulation state
  const [cardHolder, setCardHolder] = useState(`${user?.first_name || ''} ${user?.last_name || ''}`);
  const [cardNumber, setCardNumber] = useState('6359 8812 3456 7890');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvc, setCardCvc] = useState('888');
  const [isProcessingCard, setIsProcessingCard] = useState(false);

  // Modals & previews
  const [showReceiptModal, setShowReceiptModal] = useState<ActivityRegistration | null>(null);
  const [showProofPreviewModal, setShowProofPreviewModal] = useState<string | null>(null);
  const [rejectModalReg, setRejectModalReg] = useState<ActivityRegistration | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Reminder Modal
  const [reminderModalReg, setReminderModalReg] = useState<ActivityRegistration | null>(null);
  const [reminderNote, setReminderNote] = useState('');

  const sendReminderMutation = useMutation({
    mutationFn: sendRegistrationPaymentReminder,
    onSuccess: (data: any) => {
      const emailDetail = data?.emailNotification?.message
        ? `\n📧 ${data.emailNotification.message}`
        : '\n📧 Le rappel a été transmis à l\'adhérent par e-mail.';
      toast.success('Rappel de paiement e-mail envoyé avec succès !' + emailDetail, { duration: 6000 });
      setReminderModalReg(null);
      setReminderNote('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de l\'envoi du rappel.');
    }
  });

  const handleSendReminder = () => {
    if (!reminderModalReg || !token) return;
    sendReminderMutation.mutate({
      registrationId: reminderModalReg.id,
      customNote: reminderNote.trim() || undefined,
      token
    });
  };

  // Search/Filters for admin queue
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>('all');

  // Queries
  const { data: activities = [] } = useQuery({
    queryKey: ['activities'],
    queryFn: () => (token ? getActivities(token) : Promise.resolve([])),
    enabled: !!token,
  });

  const { data: myRegistrations = [], isLoading: loadingMyRegs } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => (token ? getMyActivityRegistrations(token) : Promise.resolve([])),
    enabled: !!token,
  });

  const { data: allRegistrations = [], isLoading: loadingAllRegs } = useQuery({
    queryKey: ['all-activity-registrations'],
    queryFn: () => (token ? getAllActivityRegistrations(token) : Promise.resolve([])),
    enabled: !!token && isManager,
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => (token ? getAllMembers(token) : Promise.resolve([])),
    enabled: !!token && isManager,
  });

  // Active selected registration object
  const currentReg = myRegistrations.find(r => r.id === selectedRegId) || myRegistrations[0] || null;
  const currentActivity = currentReg ? activities.find(a => a.id === currentReg.activity_id) : null;

  // Set default selected registration
  React.useEffect(() => {
    if (myRegistrations.length > 0 && !selectedRegId) {
      setSelectedRegId(myRegistrations[0].id);
    }
  }, [myRegistrations, selectedRegId]);

  // Handle proof upload (Base64 file reader)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La taille du fichier ne doit pas dépasser 5 Mo.');
      return;
    }

    setPaymentProofName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPaymentProofFile(reader.result as string);
      toast.success('Fichier de reçu chargé avec succès !');
    };
    reader.readAsDataURL(file);
  };

  // Submit payment mutation
  const submitPaymentMutation = useMutation({
    mutationFn: submitRegistrationPayment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['all-activity-registrations'] });
      toast.success('Preuve de paiement soumise avec succès à l\'administration !');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la soumission du paiement.');
    }
  });

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentReg || !token) return;

    if (paymentMethod === 'card') {
      setIsProcessingCard(true);
      setTimeout(() => {
        setIsProcessingCard(false);
        submitPaymentMutation.mutate({
          registrationId: currentReg.id,
          paymentMethod: 'card',
          paymentAmount: 5000,
          paymentReference: `CIB-${Date.now()}`,
          token
        });
      }, 1500);
      return;
    }

    if (!paymentProofFile) {
      toast.error('Veuillez téléverser la photo ou le PDF du reçu de paiement.');
      return;
    }

    submitPaymentMutation.mutate({
      registrationId: currentReg.id,
      paymentMethod,
      paymentProof: paymentProofFile,
      paymentAmount: 5000,
      paymentReference: `REF-${Date.now()}`,
      token
    });
  };

  // Validate payment mutation (Admin)
  const validateMutation = useMutation({
    mutationFn: validateRegistrationPayment,
    onSuccess: (data: any, variables) => {
      queryClient.invalidateQueries({ queryKey: ['all-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['finances'] });
      
      const isApproved = variables.status === 'approved';
      const emailDetail = data?.emailNotification?.message 
        ? ` (${data.emailNotification.message})` 
        : ' (Alerte e-mail transmise à l\'adhérent)';

      toast.success(
        (isApproved ? 'Paiement et inscription validés avec succès !' : 'Paiement refusé.') + emailDetail,
        { duration: 5000 }
      );
      setRejectModalReg(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la validation.');
    }
  });

  const handleAdminValidation = (regId: number, approve: boolean, customNotes?: string) => {
    if (!token) return;
    validateMutation.mutate({
      registrationId: regId,
      status: approve ? 'approved' : 'rejected',
      paymentStatus: approve ? 'validated' : 'rejected',
      adminNotes: customNotes || (approve ? 'Paiement et dossier validés par l\'administration' : 'Paiement ou documents rejetés'),
      token
    });
  };

  // Helper getters
  const getActivityName = (id: number) => activities.find(a => a.id === id)?.name || `Activité #${id}`;
  const getMemberName = (userId: number) => {
    const m = allMembers.find(mem => mem.id === userId);
    return m ? `${m.first_name} ${m.last_name}` : `Adhérent #${userId}`;
  };
  const getMember = (userId: number) => allMembers.find(mem => mem.id === userId);

  // Filtered registrations for Admin
  const filteredAdminRegs = allRegistrations.filter(r => {
    const memberName = getMemberName(r.user_id).toLowerCase();
    const actName = getActivityName(r.activity_id).toLowerCase();
    const matchesSearch = memberName.includes(adminSearch.toLowerCase()) || actName.includes(adminSearch.toLowerCase());
    
    if (adminStatusFilter === 'all') return matchesSearch;
    if (adminStatusFilter === 'submitted') return matchesSearch && (r.payment_status === 'submitted' || r.payment_proof);
    if (adminStatusFilter === 'validated') return matchesSearch && r.payment_status === 'validated';
    if (adminStatusFilter === 'pending') return matchesSearch && (!r.payment_status || r.payment_status === 'pending');
    return matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-emerald-900 via-emerald-800 to-indigo-900 text-white p-6 sm:p-8 rounded-2xl shadow-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold backdrop-blur-sm border border-emerald-400/30">
            <CreditCard className="w-4 h-4" /> Espace Règlement & Validation
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Paiement des Cotisations & Séances</h1>
          <p className="text-emerald-100/80 text-sm max-w-2xl">
            Réglez votre activité en toute simplicité (BaridiMob, Carte bancaire, Espèces), téléchargez votre bon de paiement, puis téléversez votre reçu pour validation administrative.
          </p>
        </div>

        {/* Admin toggle if applicable */}
        {isManager && (
          <div className="flex bg-emerald-950/60 p-1.5 rounded-xl border border-emerald-500/30">
            <button
              onClick={() => setViewMode('my_payments')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'my_payments'
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-emerald-200 hover:text-white'
              }`}
            >
              <CreditCard className="w-4 h-4" /> Mon Paiement
            </button>
            <button
              onClick={() => setViewMode('admin_queue')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                viewMode === 'admin_queue'
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-emerald-200 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> File Validation Admin
              {allRegistrations.filter(r => r.payment_status === 'submitted' || (r.payment_proof && r.status === 'pending')).length > 0 && (
                <span className="bg-amber-400 text-emerald-950 px-2 py-0.5 rounded-full text-[10px] font-black">
                  {allRegistrations.filter(r => r.payment_status === 'submitted' || (r.payment_proof && r.status === 'pending')).length}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* ADHÉRENT VIEW */}
      {viewMode === 'my_payments' && (
        <div className="space-y-8">
          {myRegistrations.length === 0 ? (
            <Card className="p-10 text-center space-y-4 max-w-2xl mx-auto border-dashed border-2">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <Zap className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-gray-900">Aucune inscription active enregistrée</h3>
              <p className="text-sm text-gray-500">
                Vous n'êtes actuellement inscrit à aucune activité sportive. Inscrivez-vous d'abord à une activité pour procéder au paiement.
              </p>
              <Link to="/dashboard/activity-signup">
                <Button className="bg-emerald-600 hover:bg-emerald-700 font-bold">
                  S'inscrire à une activité
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Select Registration & Steps */}
              <div className="lg:col-span-5 space-y-6">
                <Card className="p-6 space-y-5">
                  <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-600" />
                    1. Sélectionner l'activité
                  </h2>

                  <div className="space-y-3">
                    {myRegistrations.map((reg) => {
                      const act = activities.find(a => a.id === reg.activity_id);
                      const isSelected = reg.id === selectedRegId;
                      const isApproved = reg.status === 'approved' && reg.payment_status === 'validated';
                      const isSubmitted = reg.payment_status === 'submitted' || !!reg.payment_proof;

                      return (
                        <div
                          key={reg.id}
                          onClick={() => setSelectedRegId(reg.id)}
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-extrabold text-gray-900 text-sm">{act?.name || `Activité #${reg.activity_id}`}</h4>
                              <p className="text-xs text-gray-500 mt-0.5">Niveau : {reg.level}</p>
                            </div>
                            {isApproved ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Validé
                              </span>
                            ) : isSubmitted ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> En vérification
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> À payer
                              </span>
                            )}
                          </div>

                          <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center text-xs">
                            <span className="text-gray-500">Certificat médical :</span>
                            <span className="font-semibold text-gray-800">{reg.medical_certificate}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Workflow Steps Tracker */}
                <Card className="p-6 space-y-4">
                  <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider">Guide du processus</h3>
                  <div className="space-y-4 text-xs font-medium">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">1</div>
                      <div>
                        <p className="font-bold text-gray-900">Choix du mode de paiement</p>
                        <p className="text-gray-500">Sélectionnez Cash, BaridiMob ou Carte bancaire.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">2</div>
                      <div>
                        <p className="font-bold text-gray-900">Télécharger le reçu de paiement</p>
                        <p className="text-gray-500">Imprimez ou conservez votre reçu/bon officiel pré-rempli.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">3</div>
                      <div>
                        <p className="font-bold text-gray-900">Téléverser la preuve</p>
                        <p className="text-gray-500">Téléversez le reçu estampillé ou le reçu BaridiMob.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">4</div>
                      <div>
                        <p className="font-bold text-gray-900">Validation par l'Admin</p>
                        <p className="text-gray-500">L'administration confirme votre inscription et active votre pass.</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Right Column: Payment Methods & Proof Upload */}
              <div className="lg:col-span-7 space-y-6">
                {currentReg && (
                  <>
                    {/* Status Banner */}
                    <Card className={`p-6 border-l-4 ${
                      currentReg.status === 'approved' && currentReg.payment_status === 'validated'
                        ? 'bg-emerald-50/50 border-l-emerald-600 border-emerald-100'
                        : currentReg.payment_status === 'submitted' || currentReg.payment_proof
                        ? 'bg-amber-50/50 border-l-amber-500 border-amber-100'
                        : currentReg.status === 'rejected'
                        ? 'bg-rose-50/50 border-l-rose-500 border-rose-100'
                        : 'bg-indigo-50/50 border-l-indigo-600 border-indigo-100'
                    }`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Statut actuel</span>
                          <h3 className="text-lg font-black text-gray-900 mt-1">
                            {currentReg.status === 'approved' && currentReg.payment_status === 'validated'
                              ? 'Paiement Validé & Inscription Confirmée'
                              : currentReg.payment_status === 'submitted' || currentReg.payment_proof
                              ? 'Preuve téléversée - En attente de validation par l\'admin'
                              : currentReg.status === 'rejected'
                              ? 'Paiement / Inscription non validé'
                              : 'Paiement en attente de soumission'}
                          </h3>
                          <p className="text-xs text-gray-600 mt-1">
                            {currentReg.status === 'approved' && currentReg.payment_status === 'validated'
                              ? 'Félicitations ! Tous vos documents et votre règlement sont enregistrés.'
                              : currentReg.payment_status === 'submitted' || currentReg.payment_proof
                              ? 'Votre preuve de règlement a bien été reçue. Un administrateur va la vérifier sous 24h.'
                              : currentReg.admin_notes
                              ? `Remarque admin : ${currentReg.admin_notes}`
                              : 'Veuillez effectuer votre paiement puis téléverser votre reçu de virement ou ticket cash.'}
                          </p>
                        </div>

                        {currentReg.payment_proof && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowProofPreviewModal(currentReg.payment_proof!)}
                            className="shrink-0 text-xs font-bold border-gray-300"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> Voir mon reçu
                          </Button>
                        )}
                      </div>
                    </Card>

                    {/* Step 2: Payment Method Choice */}
                    <Card className="p-6 space-y-6">
                      <div className="flex justify-between items-center">
                        <div>
                          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                            <Wallet className="w-5 h-5 text-emerald-600" />
                            Mode de Règlement
                          </h2>
                          <p className="text-xs text-gray-500">Choisissez votre moyen de paiement préféré</p>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowReceiptModal(currentReg)}
                          className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-xs"
                        >
                          <Download className="w-3.5 h-3.5 mr-1.5" /> Télécharger Reçu / Bon
                        </Button>
                      </div>

                      {/* Payment Method Tabs */}
                      <div className="grid grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('baridimob')}
                          className={`p-3.5 rounded-xl border-2 text-center transition-all ${
                            paymentMethod === 'baridimob'
                              ? 'border-emerald-600 bg-emerald-50/60 font-bold text-emerald-950 shadow-sm'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <QrCode className="w-5 h-5 mx-auto mb-1.5 text-emerald-600" />
                          <span className="text-xs block font-bold">BaridiMob / CCP</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('card')}
                          className={`p-3.5 rounded-xl border-2 text-center transition-all ${
                            paymentMethod === 'card'
                              ? 'border-emerald-600 bg-emerald-50/60 font-bold text-emerald-950 shadow-sm'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <CreditCard className="w-5 h-5 mx-auto mb-1.5 text-indigo-600" />
                          <span className="text-xs block font-bold">Carte bancaire</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cash')}
                          className={`p-3.5 rounded-xl border-2 text-center transition-all ${
                            paymentMethod === 'cash'
                              ? 'border-emerald-600 bg-emerald-50/60 font-bold text-emerald-950 shadow-sm'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <Building2 className="w-5 h-5 mx-auto mb-1.5 text-amber-600" />
                          <span className="text-xs block font-bold">Espèces (Guichet)</span>
                        </button>
                      </div>

                      {/* BaridiMob Details */}
                      {paymentMethod === 'baridimob' && (
                        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-5 space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-extrabold text-emerald-950 text-sm">Coordonnées BaridiMob & CCP</h4>
                              <p className="text-xs text-emerald-800/80">Effectuez le virement sur le compte officiel de l'association</p>
                            </div>
                            <span className="px-2.5 py-1 bg-emerald-200/60 text-emerald-900 rounded font-black text-xs">RIP / CCP</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="bg-white/80 p-3 rounded-lg border border-emerald-100">
                              <span className="text-gray-500 text-[10px] uppercase font-bold block">RIP BaridiMob</span>
                              <span className="font-mono font-black text-gray-900 text-sm select-all">007 99999 0001234567 89</span>
                            </div>
                            <div className="bg-white/80 p-3 rounded-lg border border-emerald-100">
                              <span className="text-gray-500 text-[10px] uppercase font-bold block">Compte CCP / Clé</span>
                              <span className="font-mono font-black text-gray-900 text-sm select-all">1234567 Clé 89</span>
                            </div>
                          </div>

                          <div className="text-xs text-emerald-900 space-y-1 bg-white/60 p-3 rounded-lg">
                            <p className="font-bold flex items-center gap-1.5">
                              <Info className="w-4 h-4 text-emerald-600" />
                              Instruction importante :
                            </p>
                            <p className="text-emerald-800">
                              Indiquez votre nom complet (<span className="font-semibold">{user?.first_name} {user?.last_name}</span>) et le nom de l'activité (<span className="font-semibold">{currentActivity?.name}</span>) dans le motif du virement.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Cash Details */}
                      {paymentMethod === 'cash' && (
                        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-5 space-y-3 text-xs">
                          <h4 className="font-extrabold text-amber-950 text-sm flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-amber-600" /> Règlement en Espèces au Guichet du Club
                          </h4>
                          <p className="text-amber-900">
                            Présentez-vous au secrétariat du club muni de votre bon de paiement téléchargé ou de votre pièce d'identité.
                          </p>
                          <div className="bg-white p-3 rounded-lg border border-amber-100 space-y-1">
                            <p className="font-bold text-gray-900">📍 Adresse du secrétariat :</p>
                            <p className="text-gray-600">Complexe Sportif Municipal, Rue Principale, Bouzeguene / Tizi-Ouzou</p>
                            <p className="font-bold text-gray-900 mt-2">🕒 Horaires d'ouverture :</p>
                            <p className="text-gray-600">Du Dimanche au Jeudi, de 09h00 à 17h00</p>
                          </div>
                        </div>
                      )}

                      {/* Card Form Simulation */}
                      {paymentMethod === 'card' && (
                        <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-5 space-y-4">
                          <h4 className="font-extrabold text-indigo-950 text-sm flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-indigo-600" /> Paiement Sécurisé CIB / EDAHABIA
                          </h4>

                          <div className="space-y-3">
                            <div>
                              <Label className="text-xs font-bold text-gray-700">Nom du titulaire</Label>
                              <Input
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value)}
                                className="bg-white text-xs mt-1"
                              />
                            </div>

                            <div>
                              <Label className="text-xs font-bold text-gray-700">Numéro de Carte</Label>
                              <Input
                                value={cardNumber}
                                onChange={(e) => setCardNumber(e.target.value)}
                                className="bg-white font-mono text-xs mt-1"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-xs font-bold text-gray-700">Expiration</Label>
                                <Input
                                  value={cardExpiry}
                                  onChange={(e) => setCardExpiry(e.target.value)}
                                  className="bg-white text-xs mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs font-bold text-gray-700">CVC / Cryptogramme</Label>
                                <Input
                                  value={cardCvc}
                                  onChange={(e) => setCardCvc(e.target.value)}
                                  className="bg-white font-mono text-xs mt-1"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 3: Proof Upload Form */}
                      <form onSubmit={handlePaymentSubmit} className="space-y-4 pt-4 border-t border-gray-100">
                        {paymentMethod !== 'card' && (
                          <div className="space-y-2">
                            <Label className="text-xs font-bold text-gray-800 flex items-center justify-between">
                              <span>Téléverser la preuve du paiement (Reçu BaridiMob / Ticket Cash / Bordereau)</span>
                              <span className="text-emerald-600 font-semibold text-[11px]">Format Image ou PDF</span>
                            </Label>

                            <div className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-xl p-6 text-center transition-colors bg-gray-50/50 relative">
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                onChange={handleFileUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />

                              {paymentProofFile ? (
                                <div className="space-y-2">
                                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                                  <p className="font-bold text-xs text-gray-900">{paymentProofName || 'Document prêt'}</p>
                                  <p className="text-[11px] text-emerald-600">Cliquez pour remplacer le fichier</p>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                  <p className="font-bold text-xs text-gray-700">Glissez-déposez ou cliquez pour téléverser votre reçu</p>
                                  <p className="text-[11px] text-gray-400">Taille max : 5 Mo (PNG, JPG, PDF)</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <Button
                          type="submit"
                          disabled={submitPaymentMutation.isPending || isProcessingCard}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 font-black py-3 rounded-xl shadow-md text-sm text-white"
                        >
                          {isProcessingCard ? (
                            <span className="flex items-center gap-2">
                              <RefreshCw className="w-4 h-4 animate-spin" /> Traitement sécurisé en cours...
                            </span>
                          ) : submitPaymentMutation.isPending ? (
                            'Envoi en cours...'
                          ) : paymentMethod === 'card' ? (
                            'Régler en ligne maintenant'
                          ) : (
                            'Soumettre le reçu de paiement à l\'administrateur'
                          )}
                        </Button>
                      </form>
                    </Card>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADMIN QUEUE VIEW */}
      {viewMode === 'admin_queue' && isManager && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Queue de Validation des Paiements & Inscriptions
              </h2>
              <p className="text-xs text-gray-500">Vérifiez les reçus téléversés et validez l'accès aux activités</p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <Input
                  placeholder="Rechercher membre ou activité..."
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  className="pl-9 text-xs w-60 bg-gray-50"
                />
              </div>

              <select
                value={adminStatusFilter}
                onChange={(e) => setAdminStatusFilter(e.target.value)}
                className="text-xs bg-gray-50 border border-gray-200 rounded-md px-3 py-2 font-medium"
              >
                <option value="all">Tous les statuts</option>
                <option value="submitted">Preuve téléversée (À vérifier)</option>
                <option value="validated">Validés</option>
                <option value="pending">Paiement non soumis</option>
              </select>
            </div>
          </div>

          {/* Table of submissions */}
          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                  <th className="p-3.5">Adhérent</th>
                  <th className="p-3.5">Activité</th>
                  <th className="p-3.5">Mode</th>
                  <th className="p-3.5">Certificat Médical</th>
                  <th className="p-3.5">Reçu de Paiement</th>
                  <th className="p-3.5">Statut Inscription</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredAdminRegs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-400">
                      Aucune demande de paiement trouvée.
                    </td>
                  </tr>
                ) : (
                  filteredAdminRegs.map((reg) => {
                    const memberName = getMemberName(reg.user_id);
                    const actName = getActivityName(reg.activity_id);
                    const isApproved = reg.status === 'approved' && reg.payment_status === 'validated';
                    const hasProof = !!reg.payment_proof;

                    return (
                      <tr key={reg.id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="p-3.5 font-bold text-gray-900">{memberName}</td>
                        <td className="p-3.5 text-gray-800">{actName}</td>
                        <td className="p-3.5">
                          <span className="font-semibold text-gray-700 uppercase text-[10px] bg-gray-100 px-2 py-0.5 rounded">
                            {reg.payment_method || 'Non précisé'}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold text-[11px]">
                            {reg.medical_certificate}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {hasProof ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowProofPreviewModal(reg.payment_proof!)}
                              className="text-xs h-7 text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold"
                            >
                              <Eye className="w-3 h-3 mr-1" /> Reçu téléversé
                            </Button>
                          ) : (
                            <span className="text-gray-400 italic">Aucun reçu</span>
                          )}
                        </td>
                        <td className="p-3.5 space-y-1">
                          {isApproved ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                              <CheckCircle2 className="w-3 h-3" /> Inscrit & Payé
                            </span>
                          ) : reg.status === 'rejected' ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 flex items-center gap-1 w-fit">
                              <X className="w-3 h-3" /> Rejeté
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 flex items-center gap-1 w-fit">
                              <Clock className="w-3 h-3" /> En attente
                            </span>
                          )}
                          {reg.last_reminder_sent_at && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60 flex items-center gap-1 w-fit" title={`Dernière relance le ${new Date(reg.last_reminder_sent_at).toLocaleString('fr-FR')}`}>
                              <Bell className="w-2.5 h-2.5 text-indigo-500" /> Relancé ({reg.overdue_reminder_count || 1}x)
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          {!isApproved && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setReminderModalReg(reg);
                                  setReminderNote('');
                                }}
                                className="border-amber-200 text-amber-800 hover:bg-amber-100 font-bold text-xs h-8 px-2.5"
                                title="Envoyer une relance e-mail pour le reçu de paiement"
                              >
                                <Bell className="w-3.5 h-3.5 mr-1 text-amber-600" /> Relancer
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleAdminValidation(reg.id, true)}
                                disabled={validateMutation.isPending}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 px-3"
                              >
                                <Check className="w-3.5 h-3.5 mr-1" /> Valider
                              </Button>
                            </>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRejectModalReg(reg)}
                            className="border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs h-8 px-2.5"
                          >
                            Refuser
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* RECEIPT / BON PRINT MODAL */}
      <AnimatePresence>
        {showReceiptModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-6 relative border border-gray-200"
            >
              <button
                onClick={() => setShowReceiptModal(null)}
                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Printable Slip Content */}
              <div id="printable-receipt" className="space-y-4 border-2 border-emerald-900/20 p-6 rounded-xl bg-gradient-to-b from-emerald-50/20 to-white">
                <div className="flex justify-between items-center border-b pb-4 border-gray-200">
                  <div>
                    <h2 className="font-black text-lg text-emerald-950 uppercase tracking-wider">AppAss Sport Club</h2>
                    <p className="text-[10px] text-gray-500">Reçu & Bon de Règlement d'Activité</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded">
                    REF: REC-{showReceiptModal.id}-{Date.now().toString().slice(-4)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400 uppercase text-[9px] font-bold block">Adhérent</span>
                    <span className="font-extrabold text-gray-900">{user?.first_name} {user?.last_name}</span>
                    <p className="text-gray-500 text-[10px]">{user?.email}</p>
                  </div>

                  <div>
                    <span className="text-gray-400 uppercase text-[9px] font-bold block">Activité Sportive</span>
                    <span className="font-extrabold text-gray-900">{getActivityName(showReceiptModal.activity_id)}</span>
                    <p className="text-gray-500 text-[10px]">Niveau : {showReceiptModal.level}</p>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex justify-between items-center text-xs">
                  <div>
                    <span className="text-gray-500 text-[10px] font-bold uppercase block">Montant de la Cotisation</span>
                    <span className="text-lg font-black text-emerald-900">5 000 DZD</span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-500 text-[10px] font-bold uppercase block">Mode sélectionné</span>
                    <span className="font-bold text-gray-800 uppercase">{showReceiptModal.payment_method || 'BaridiMob'}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 text-[10px] text-gray-500 flex justify-between items-end">
                  <div>
                    <p>Date d'émission : {new Date().toLocaleDateString('fr-FR')}</p>
                    <p>Siège : Bouzeguene / Tizi-Ouzou</p>
                  </div>
                  <div className="text-center font-bold text-emerald-900 border border-emerald-300 p-1 rounded">
                    Cachet du Club
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={() => {
                    window.print();
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                >
                  <Printer className="w-4 h-4 mr-2" /> Imprimer / Télécharger PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowReceiptModal(null)}
                  className="text-xs font-bold"
                >
                  Fermer
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PROOF PREVIEW MODAL */}
      <AnimatePresence>
        {showProofPreviewModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 relative"
            >
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-bold text-gray-900 text-sm">Aperçu de la preuve de paiement téléversée</h3>
                <button
                  onClick={() => setShowProofPreviewModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="max-h-[70vh] overflow-auto rounded-xl bg-gray-100 p-2 flex items-center justify-center">
                {showProofPreviewModal.startsWith('data:image') || showProofPreviewModal.startsWith('http') ? (
                  <img src={showProofPreviewModal} alt="Preuve de paiement" className="max-w-full h-auto rounded-lg shadow-sm" />
                ) : (
                  <div className="p-8 text-center text-gray-500 font-medium text-xs">
                    Document PDF ou fichier prévisualisable
                  </div>
                )}
              </div>

              <div className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProofPreviewModal(null)}
                  className="text-xs font-bold"
                >
                  Fermer
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* REJECT REASON MODAL */}
      <AnimatePresence>
        {rejectModalReg && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            >
              <h3 className="font-extrabold text-gray-900 text-base">Refuser la preuve ou l'inscription</h3>
              <p className="text-xs text-gray-500">
                Indiquez le motif du refus ou le document manquant pour l'adhérent.
              </p>

              <div>
                <Label className="text-xs font-bold text-gray-700">Motif du refus</Label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ex: Reçu illisible, veuillez téléverser la capture BaridiMob originale."
                  className="w-full text-xs mt-1 p-3 border border-gray-300 rounded-lg h-24 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRejectModalReg(null)}
                  className="text-xs font-bold"
                >
                  Annuler
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAdminValidation(rejectModalReg.id, false, rejectReason)}
                  disabled={validateMutation.isPending}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                >
                  Confirmer le refus
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SEND REMINDER MODAL */}
      <AnimatePresence>
        {reminderModalReg && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-600" /> Relancer l'adhérent par e-mail
                </h3>
                <button
                  onClick={() => setReminderModalReg(null)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl text-xs space-y-1.5 text-amber-950">
                <p><span className="font-bold">Adhérent :</span> {getMemberName(reminderModalReg.user_id)}</p>
                <p><span className="font-bold">E-mail :</span> {getMember(reminderModalReg.user_id)?.email || 'Non renseigné'}</p>
                <p><span className="font-bold">Activité :</span> {getActivityName(reminderModalReg.activity_id)}</p>
                <p><span className="font-bold">Statut du reçu :</span> {reminderModalReg.payment_proof ? 'Reçu téléversé (À valider)' : 'Reçu non encore téléversé'}</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-gray-500" />
                  Note / Consigne spécifique de relance (Optionnel)
                </Label>
                <textarea
                  value={reminderNote}
                  onChange={(e) => setReminderNote(e.target.value)}
                  placeholder="Ex: Merci de déposer la copie lisible de votre reçu CCP ou virement BaridiMob avant vendredi pour valider votre place."
                  className="w-full text-xs p-3 border border-gray-300 rounded-xl h-24 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
                <p className="text-[11px] text-gray-500 italic">
                  Un e-mail de rappel officiel pré-formaté comprenant le récapitulatif du dossier et un lien direct vers l'espace de paiement sera envoyé à l'adhérent.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReminderModalReg(null)}
                  className="text-xs font-bold rounded-xl"
                >
                  Annuler
                </Button>
                <Button
                  size="sm"
                  onClick={handleSendReminder}
                  disabled={sendReminderMutation.isPending}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 rounded-xl flex items-center gap-1.5 shadow-sm"
                >
                  <Send size={14} />
                  {sendReminderMutation.isPending ? 'Envoi en cours...' : 'Envoyer le rappel'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
