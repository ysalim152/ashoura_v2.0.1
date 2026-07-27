import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getActivities, 
  getAllActivityRegistrations, 
  validateRegistrationPayment,
  sendRegistrationPaymentReminder,
  triggerOverduePaymentsCheck,
  ActivityRegistration
} from './activityApi';
import { getAllMembers } from './memberApi';
import { 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Eye, 
  Check, 
  X, 
  CreditCard, 
  Building2, 
  QrCode, 
  FileText, 
  MessageSquare, 
  Filter, 
  AlertCircle,
  TrendingUp,
  Download,
  Calendar,
  Bell,
  Send,
  RefreshCw,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';

export function AdminPaymentReview() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'validated' | 'rejected'>('submitted');
  const [methodFilter, setMethodFilter] = useState<string>('all');

  // Modals
  const [showProofModal, setShowProofModal] = useState<string | null>(null);
  const [actionModalReg, setActionModalReg] = useState<{ reg: ActivityRegistration; mode: 'approve' | 'reject' } | null>(null);
  const [adminComment, setAdminComment] = useState('');

  // Reminder Modal state
  const [reminderModalReg, setReminderModalReg] = useState<ActivityRegistration | null>(null);
  const [reminderNote, setReminderNote] = useState('');

  // Send Reminder mutation
  const sendReminderMutation = useMutation({
    mutationFn: sendRegistrationPaymentReminder,
    onSuccess: (data: any) => {
      const emailDetail = data?.emailNotification?.message
        ? `\n📧 ${data.emailNotification.message}`
        : '\n📧 Le rappel a été transmis à l\'adhérent par e-mail.';
      toast.success('Rappel e-mail transmis avec succès !' + emailDetail, { duration: 6000 });
      setReminderModalReg(null);
      setReminderNote('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de l\'envoi du rappel.');
    },
  });

  const handleSendReminder = () => {
    if (!reminderModalReg || !token) return;
    sendReminderMutation.mutate({
      registrationId: reminderModalReg.id,
      customNote: reminderNote.trim() || undefined,
      token,
    });
  };

  // Trigger Overdue Payments Background Check
  const triggerOverdueMutation = useMutation({
    mutationFn: () => triggerOverduePaymentsCheck(token!),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-activity-registrations'] });
      toast.success(
        `Contrôle automatique exécuté !\n🔍 ${data.checkedCount} dossiers vérifiés.\n⚠️ ${data.overdueCount} en retard (>3j).\n📧 ${data.emailsSent} e-mails de relance envoyés.`,
        { duration: 7000 }
      );
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de l\'exécution du contrôle des impayés.');
    },
  });

  // Fetch data
  const { data: activities = [] } = useQuery({
    queryKey: ['activities'],
    queryFn: () => (token ? getActivities(token) : Promise.resolve([])),
    enabled: !!token,
  });

  const { data: allRegistrations = [], isLoading: loadingRegs } = useQuery({
    queryKey: ['all-activity-registrations'],
    queryFn: () => (token ? getAllActivityRegistrations(token) : Promise.resolve([])),
    enabled: !!token,
  });

  const { data: allMembers = [] } = useQuery({
    queryKey: ['all-members'],
    queryFn: () => (token ? getAllMembers(token) : Promise.resolve([])),
    enabled: !!token,
  });

  // Helper resolvers
  const getActivityName = (id: number) => activities.find(a => a.id === id)?.name || `Activité #${id}`;
  const getMember = (userId: number) => allMembers.find(m => m.id === userId);
  const getMemberName = (userId: number) => {
    const m = getMember(userId);
    return m ? `${m.first_name} ${m.last_name}` : `Adhérent #${userId}`;
  };

  // Validation mutation
  const validateMutation = useMutation({
    mutationFn: validateRegistrationPayment,
    onSuccess: (data: any, variables) => {
      queryClient.invalidateQueries({ queryKey: ['all-activity-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['finances'] });
      
      const isApproved = variables.status === 'approved';
      const emailDetail = data?.emailNotification?.message 
        ? `\n📧 ${data.emailNotification.message}` 
        : '\n📧 Un e-mail d\'alerte a été transmis à l\'adhérent.';

      toast.success(
        (isApproved
          ? 'Paiement et inscription approuvés avec succès !'
          : 'Paiement rejeté et motif enregistré.') + emailDetail,
        { duration: 6000 }
      );
      setActionModalReg(null);
      setAdminComment('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la mise à jour du dossier.');
    }
  });

  const handleConfirmAction = () => {
    if (!actionModalReg || !token) return;
    const isApprove = actionModalReg.mode === 'approve';

    validateMutation.mutate({
      registrationId: actionModalReg.reg.id,
      status: isApprove ? 'approved' : 'rejected',
      paymentStatus: isApprove ? 'validated' : 'rejected',
      adminNotes: adminComment.trim() || (isApprove ? 'Validé par l\'administration' : 'Reçu non valide / motif non précisé'),
      token
    });
  };

  // Filtering
  const filteredRegistrations = allRegistrations.filter(r => {
    const memberName = getMemberName(r.user_id).toLowerCase();
    const actName = getActivityName(r.activity_id).toLowerCase();
    const matchesSearch = memberName.includes(searchTerm.toLowerCase()) || actName.includes(searchTerm.toLowerCase());

    const pStatus = r.payment_status || 'pending';
    let matchesStatus = true;
    if (statusFilter === 'submitted') {
      matchesStatus = pStatus === 'submitted' || (!!r.payment_proof && r.status === 'pending');
    } else if (statusFilter === 'validated') {
      matchesStatus = pStatus === 'validated' && r.status === 'approved';
    } else if (statusFilter === 'rejected') {
      matchesStatus = pStatus === 'rejected' || r.status === 'rejected';
    }

    let matchesMethod = true;
    if (methodFilter !== 'all') {
      matchesMethod = (r.payment_method || '').toLowerCase() === methodFilter.toLowerCase();
    }

    return matchesSearch && matchesStatus && matchesMethod;
  });

  // Counters
  const pendingCount = allRegistrations.filter(r => r.payment_status === 'submitted' || (r.payment_proof && r.status === 'pending')).length;
  const validatedCount = allRegistrations.filter(r => r.payment_status === 'validated').length;
  const rejectedCount = allRegistrations.filter(r => r.payment_status === 'rejected' || r.status === 'rejected').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-200 text-xs font-semibold border border-indigo-400/30">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Module d'Administration
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Validation des Paiements Adhérents</h1>
          <p className="text-slate-300 text-sm max-w-2xl">
            Examinez les reçus téléversés par les adhérents (BaridiMob, Carte, Espèces), vérifiez les pièces justificatives et validez ou refusez les dossiers avec commentaire.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
          <Button
            onClick={() => triggerOverdueMutation.mutate()}
            disabled={triggerOverdueMutation.isPending}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs px-3.5 py-2.5 rounded-xl shadow-lg border border-amber-300/40 flex items-center gap-2"
            title="Exécuter immédiatement la tâche de fond pour détecter les retards de paiement (>3j) et envoyer un e-mail de rappel automatique"
          >
            <RefreshCw className={`w-4 h-4 ${triggerOverdueMutation.isPending ? 'animate-spin' : ''}`} />
            {triggerOverdueMutation.isPending ? 'Contrôle en cours...' : 'Contrôle Auto Impayés'}
          </Button>

          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-md border border-white/10">
            <Clock className="w-8 h-8 text-amber-400 animate-pulse" />
            <div>
              <span className="text-xs text-slate-300 font-semibold block">Reçus en attente</span>
              <span className="text-2xl font-black text-white">{pendingCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card 
          onClick={() => setStatusFilter('submitted')}
          className={`p-5 cursor-pointer transition-all border-l-4 ${
            statusFilter === 'submitted' ? 'border-l-amber-500 bg-amber-50/40 ring-2 ring-amber-400/30' : 'border-l-amber-500 hover:shadow-md'
          }`}
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Paiements à Vérifier</p>
              <h3 className="text-2xl font-black text-amber-900 mt-1">{pendingCount}</h3>
            </div>
            <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-amber-700 mt-2 font-medium">Action requise par l'administrateur</p>
        </Card>

        <Card 
          onClick={() => setStatusFilter('validated')}
          className={`p-5 cursor-pointer transition-all border-l-4 ${
            statusFilter === 'validated' ? 'border-l-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-400/30' : 'border-l-emerald-500 hover:shadow-md'
          }`}
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Paiements Validés</p>
              <h3 className="text-2xl font-black text-emerald-900 mt-1">{validatedCount}</h3>
            </div>
            <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-emerald-700 mt-2 font-medium">Accès aux cours débloqué</p>
        </Card>

        <Card 
          onClick={() => setStatusFilter('rejected')}
          className={`p-5 cursor-pointer transition-all border-l-4 ${
            statusFilter === 'rejected' ? 'border-l-rose-500 bg-rose-50/40 ring-2 ring-rose-400/30' : 'border-l-rose-500 hover:shadow-md'
          }`}
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Refusés / À Corriger</p>
              <h3 className="text-2xl font-black text-rose-900 mt-1">{rejectedCount}</h3>
            </div>
            <div className="p-3 bg-rose-100 text-rose-700 rounded-xl">
              <XCircle className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-rose-700 mt-2 font-medium">Notifications envoyées aux membres</p>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="p-6 space-y-6">
        {/* Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <Input
              placeholder="Rechercher par prénom, nom ou activité..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 text-xs bg-gray-50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Status Filter buttons */}
            <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setStatusFilter('submitted')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'submitted' ? 'bg-white text-amber-900 shadow' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                En Attente ({pendingCount})
              </button>
              <button
                onClick={() => setStatusFilter('validated')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'validated' ? 'bg-white text-emerald-900 shadow' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Validés ({validatedCount})
              </button>
              <button
                onClick={() => setStatusFilter('rejected')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'rejected' ? 'bg-white text-rose-900 shadow' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Refusés ({rejectedCount})
              </button>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === 'all' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Tous
              </button>
            </div>

            {/* Method filter dropdown */}
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 font-medium text-gray-700"
            >
              <option value="all">Tous les modes</option>
              <option value="baridimob">BaridiMob / CCP</option>
              <option value="card">Carte bancaire</option>
              <option value="cash">Espèces</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                <th className="p-3.5">Adhérent</th>
                <th className="p-3.5">Activité</th>
                <th className="p-3.5">Mode de paiement</th>
                <th className="p-3.5">Preuve / Reçu</th>
                <th className="p-3.5">Date de demande</th>
                <th className="p-3.5">Statut</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loadingRegs ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400 font-medium">
                    Chargement des dossiers de paiement...
                  </td>
                </tr>
              ) : filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400">
                    <AlertCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    Aucun règlement ne correspond aux critères sélectionnés.
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg) => {
                  const member = getMember(reg.user_id);
                  const memberName = getMemberName(reg.user_id);
                  const actName = getActivityName(reg.activity_id);
                  const isApproved = reg.status === 'approved' && reg.payment_status === 'validated';
                  const isRejected = reg.status === 'rejected' || reg.payment_status === 'rejected';
                  const hasProof = !!reg.payment_proof;

                  return (
                    <tr key={reg.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-extrabold text-gray-900">{memberName}</div>
                        {member?.phone && <div className="text-[11px] text-gray-500">{member.phone}</div>}
                      </td>

                      <td className="p-3.5 font-bold text-emerald-950">
                        {actName}
                        <span className="block text-[10px] font-normal text-gray-500">Niveau : {reg.level}</span>
                      </td>

                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800 uppercase">
                          {reg.payment_method === 'baridimob' ? (
                            <> <QrCode className="w-3 h-3 text-emerald-600" /> BaridiMob </>
                          ) : reg.payment_method === 'card' ? (
                            <> <CreditCard className="w-3 h-3 text-indigo-600" /> Carte CIB </>
                          ) : (
                            <> <Building2 className="w-3 h-3 text-amber-600" /> Espèces </>
                          )}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {hasProof ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowProofModal(reg.payment_proof!)}
                            className="text-xs h-7 text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> Aperçu du reçu
                          </Button>
                        ) : (
                          <span className="text-gray-400 italic text-[11px]">Non téléversé</span>
                        )}
                      </td>

                      <td className="p-3.5 text-gray-500 text-[11px]">
                        {reg.payment_date ? new Date(reg.payment_date).toLocaleDateString('fr-FR') : reg.registered_at}
                      </td>

                      <td className="p-3.5 space-y-1">
                        {isApproved ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3" /> Validé
                          </span>
                        ) : isRejected ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 flex items-center gap-1 w-fit">
                            <XCircle className="w-3 h-3" /> Refusé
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
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setReminderModalReg(reg);
                              setReminderNote('');
                            }}
                            className="border-amber-200 text-amber-800 hover:bg-amber-100/70 font-bold text-xs h-8 px-2.5"
                            title="Envoyer une relance par e-mail à cet adhérent"
                          >
                            <Bell className="w-3.5 h-3.5 mr-1 text-amber-600" /> Relancer
                          </Button>
                        )}
                        <Button
                          size="sm"
                          onClick={() => setActionModalReg({ reg, mode: 'approve' })}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 px-3"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" /> Approuver
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActionModalReg({ reg, mode: 'reject' })}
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

      {/* APPROVE / REJECT WITH COMMENT MODAL */}
      <AnimatePresence>
        {actionModalReg && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  {actionModalReg.mode === 'approve' ? (
                    <> <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Valider l'inscription & le paiement </>
                  ) : (
                    <> <XCircle className="w-5 h-5 text-rose-600" /> Refuser le dossier </>
                  )}
                </h3>
                <button
                  onClick={() => setActionModalReg(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-gray-50 p-3.5 rounded-xl text-xs space-y-1">
                <p><span className="font-bold text-gray-700">Adhérent :</span> {getMemberName(actionModalReg.reg.user_id)}</p>
                <p><span className="font-bold text-gray-700">Activité :</span> {getActivityName(actionModalReg.reg.activity_id)}</p>
                <p><span className="font-bold text-gray-700">Mode :</span> {actionModalReg.reg.payment_method || 'Non précisé'}</p>
              </div>

              <div>
                <Label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1">
                  <MessageSquare className="w-3.5 h-3.5 text-gray-500" />
                  Commentaire / Remarque de l'administrateur
                </Label>
                <textarea
                  value={adminComment}
                  onChange={(e) => setAdminComment(e.target.value)}
                  placeholder={
                    actionModalReg.mode === 'approve'
                      ? "Ex: Paiement reçu et validé. Certificat médical conforme."
                      : "Ex: Le reçu téléversé est illisible. Merci de fournir la capture originale."
                  }
                  className="w-full text-xs p-3 border border-gray-300 rounded-lg h-24 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActionModalReg(null)}
                  className="text-xs font-bold"
                >
                  Annuler
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirmAction}
                  disabled={validateMutation.isPending}
                  className={`font-bold text-xs ${
                    actionModalReg.mode === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {validateMutation.isPending
                    ? 'Mise à jour...'
                    : actionModalReg.mode === 'approve'
                    ? 'Confirmer la validation'
                    : 'Confirmer le refus'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* PROOF PREVIEW MODAL */}
      <AnimatePresence>
        {showProofModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 relative"
            >
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-bold text-gray-900 text-sm">Reçu de paiement soumis par l'adhérent</h3>
                <button
                  onClick={() => setShowProofModal(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="max-h-[75vh] overflow-auto rounded-xl bg-gray-100 p-3 flex items-center justify-center">
                {showProofModal.startsWith('data:image') || showProofModal.startsWith('http') ? (
                  <img src={showProofModal} alt="Reçu de paiement" className="max-w-full h-auto rounded-lg shadow-sm" />
                ) : (
                  <div className="p-10 text-center text-gray-500 font-medium text-xs">
                    Document PDF ou bordereau prévisualisable
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-2">
                <a
                  href={showProofModal}
                  download="recu-paiement.png"
                  className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Télécharger le fichier
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProofModal(null)}
                  className="text-xs font-bold"
                >
                  Fermer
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
                <p><span className="font-bold">Statut du reçu :</span> {reminderModalReg.payment_proof ? 'Reçu téléversé (En cours de révision)' : 'Reçu non encore téléversé'}</p>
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
