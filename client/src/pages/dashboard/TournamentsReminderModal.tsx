import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { 
  Bell, 
  Mail, 
  Send, 
  Users, 
  Calendar, 
  CheckCircle2, 
  X, 
  Clock, 
  AlertTriangle,
  Info
} from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { 
  Tournament, 
  sendTournamentReminders, 
  getTournamentParticipants,
  SendRemindersPayload,
  SendRemindersResponse
} from './tournamentApi';
import { getAllMembers } from './memberApi';
import toast from 'react-hot-toast';

interface TournamentsReminderModalProps {
  tournament: Tournament;
  onClose: () => void;
}

export function TournamentsReminderModal({ tournament, onClose }: TournamentsReminderModalProps) {
  const { token } = useAuth();
  
  // Local form states
  const [alertType, setAlertType] = useState<'match_date' | 'registration_deadline'>('match_date');
  const [targetAudience, setTargetAudience] = useState<'all_members' | 'participants'>('participants');
  const [channels, setChannels] = useState<('email' | 'push')[]>(['email', 'push']);
  const [customMessage, setCustomMessage] = useState('');
  const [successResult, setSuccessResult] = useState<SendRemindersResponse | null>(null);

  // Get total members count to display in preview
  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllMembers(token);
    },
    enabled: !!token,
  });

  // Get tournament participants count to display in preview
  const { data: participants = [] } = useQuery({
    queryKey: ['tournament-participants', tournament.id],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTournamentParticipants(tournament.id, token);
    },
    enabled: !!token,
  });

  // Generate pre-populated templates
  useEffect(() => {
    if (alertType === 'match_date') {
      setCustomMessage(
        `Bonjour,\n\nCeci est un rappel concernant le tournoi "${tournament.name}". De nouvelles dates et heures de matchs ont été programmées.\n\nMerci de vous rendre dans votre espace membre pour consulter le calendrier des rencontres et vous assurer d'être présent à l'heure.\n\nCordialement,\nL'administration du Club.`
      );
    } else {
      const deadlineStr = new Date(tournament.registration_deadline).toLocaleString('fr-FR', {
        dateStyle: 'short',
        timeStyle: 'short'
      });
      setCustomMessage(
        `Bonjour,\n\nLa date limite d'inscription pour le tournoi "${tournament.name}" approche à grands pas !\n\nVous avez jusqu'au ${deadlineStr} pour valider votre inscription. Ne manquez pas cette opportunité de vous mesurer aux autres membres du club !\n\nInscrivez-vous dès maintenant via l'onglet Tournois.\n\nCordialement,\nL'administration du Club.`
      );
    }
  }, [alertType, tournament]);

  const toggleChannel = (channel: 'email' | 'push') => {
    if (channels.includes(channel)) {
      if (channels.length === 1) {
        toast.error('Vous devez sélectionner au moins un canal de diffusion.');
        return;
      }
      setChannels(channels.filter(c => c !== channel));
    } else {
      setChannels([...channels, channel]);
    }
  };

  const { mutate: handleSend, isPending } = useMutation({
    mutationFn: (payload: SendRemindersPayload) => {
      if (!token) throw new Error('Authentification requise');
      return sendTournamentReminders(tournament.id, payload, token);
    },
    onSuccess: (data) => {
      setSuccessResult(data);
      toast.success(`Rappels envoyés avec succès à ${data.count} membre(s) !`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Une erreur est survenue lors de l'envoi des rappels.");
    }
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMessage.trim()) {
      toast.error('Le message de rappel ne peut pas être vide.');
      return;
    }
    handleSend({
      alertType,
      targetAudience,
      channels,
      customMessage
    });
  };

  const estimateRecipientCount = () => {
    if (targetAudience === 'all_members') {
      return members.length;
    }
    // Try to count unique participants from the registered list
    const participantUserIds = participants
      .map(p => p.user_id)
      .filter((id): id is number => id !== null);
      
    // Find matching registered members
    const matchedMembers = members.filter(m => 
      participantUserIds.includes(m.id) || 
      participants.some(p => p.player_name && p.player_name.toLowerCase() === `${m.first_name} ${m.last_name}`.toLowerCase())
    );
    return Math.max(participants.length, matchedMembers.length);
  };

  const recipientCount = estimateRecipientCount();

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <Card className="w-full max-w-2xl bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-indigo-50/50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-100 rounded-xl text-indigo-700">
              <Bell className="w-5 h-5 animate-bounce-slow" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Diffuser des Rappels</h2>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Tournoi : <strong className="text-gray-700">{tournament.name}</strong>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {successResult ? (
            /* SUCCESS VIEW */
            <div className="space-y-6 py-4 animate-fade-in">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-4 bg-emerald-50 text-emerald-600 rounded-full">
                  <CheckCircle2 className="w-12 h-12" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-950">Rappels Diffusés !</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Les notifications ont été correctement initiées et enregistrées.
                  </p>
                </div>
              </div>

              {/* Stats & Summary */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm">
                <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Destinataires</span>
                  <span className="text-lg font-extrabold text-gray-900 mt-1 block">
                    {successResult.count} membre(s)
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Canaux utilisés</span>
                  <span className="flex gap-2 mt-1">
                    {successResult.channels.map(c => (
                      <span key={c} className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full capitalize">
                        {c === 'email' ? <Mail className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
                        {c === 'email' ? 'Email' : 'Push'}
                      </span>
                    ))}
                  </span>
                </div>
              </div>

              {/* Log Trail */}
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  Journal détaillé des envois
                </h4>
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-48 overflow-y-auto bg-white">
                  {successResult.notifiedUsers.length === 0 ? (
                    <div className="p-4 text-center text-gray-400 text-xs italic">
                      Aucun membre trouvé répondant aux critères.
                    </div>
                  ) : (
                    successResult.notifiedUsers.map((user, idx) => (
                      <div key={user.user_id || idx} className="p-3 flex justify-between items-center text-xs hover:bg-gray-50 transition">
                        <div>
                          <p className="font-semibold text-gray-800">{user.name}</p>
                          <p className="text-gray-400 font-mono text-[10px] mt-0.5">{user.email}</p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {user.dispatched.map((d, dIdx) => (
                            <span key={dIdx} className="inline-block px-2 py-0.5 text-[9px] font-bold bg-green-50 border border-green-100 text-green-700 rounded">
                              ✓ {d.split(' ')[0]}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <Button 
                  onClick={() => {
                    setSuccessResult(null);
                    onClose();
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Fermer
                </Button>
              </div>
            </div>
          ) : (
            /* CONFIGURATION FORM */
            <form onSubmit={onSubmit} className="space-y-5 animate-fade-in">
              
              {/* Alert Type Selection */}
              <div className="space-y-2">
                <Label className="text-gray-800 font-bold block">Type de Rappel *</Label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setAlertType('match_date')}
                    className={`p-4 rounded-xl border text-left transition-all relative flex items-start gap-3 ${
                      alertType === 'match_date'
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <Calendar className={`w-5 h-5 shrink-0 mt-0.5 ${alertType === 'match_date' ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <div>
                      <span className="font-bold block text-sm">Dates de Match</span>
                      <span className="text-[11px] text-gray-500 leading-tight mt-1 block">Alertez les membres des nouveaux horaires programmés.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAlertType('registration_deadline')}
                    className={`p-4 rounded-xl border text-left transition-all relative flex items-start gap-3 ${
                      alertType === 'registration_deadline'
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <Clock className={`w-5 h-5 shrink-0 mt-0.5 ${alertType === 'registration_deadline' ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <div>
                      <span className="font-bold block text-sm">Limite d'Inscription</span>
                      <span className="text-[11px] text-gray-500 leading-tight mt-1 block">Rappelez la date limite d'inscription qui approche.</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Target Audience */}
              <div className="space-y-2">
                <Label className="text-gray-800 font-bold block">Audience Cible *</Label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setTargetAudience('participants')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      targetAudience === 'participants'
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <Users className={`w-4 h-4 shrink-0 ${targetAudience === 'participants' ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <div>
                      <span className="font-semibold block text-sm">Inscrits uniquement</span>
                      <span className="text-[10px] text-gray-400 mt-0.5 block">({participants.length} participant(s))</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetAudience('all_members')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      targetAudience === 'all_members'
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                    }`}
                  >
                    <Users className={`w-4 h-4 shrink-0 ${targetAudience === 'all_members' ? 'text-indigo-600' : 'text-gray-400'}`} />
                    <div>
                      <span className="font-semibold block text-sm">Tous les membres</span>
                      <span className="text-[10px] text-gray-400 mt-0.5 block">({members.length} membre(s) du club)</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Delivery Channels */}
              <div className="space-y-2">
                <Label className="text-gray-800 font-bold block">Canaux de Diffusion *</Label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => toggleChannel('email')}
                    className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      channels.includes('email')
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                    Rappel par Email
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleChannel('push')}
                    className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      channels.includes('push')
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                    Notification Push In-App
                  </button>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="reminder-message" className="text-gray-800 font-bold">Message personnalisé *</Label>
                  <span className="text-xs text-gray-400 font-semibold">Généré automatiquement</span>
                </div>
                <textarea
                  id="reminder-message"
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full h-36 px-4 py-3 border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-950 leading-relaxed font-sans"
                  placeholder="Écrivez le message de rappel ici..."
                  required
                />
              </div>

              {/* Preview Banner */}
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-100/50 flex items-start gap-3 text-xs text-amber-900 font-medium">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold text-amber-950">Aperçu de la distribution :</strong>
                  <p className="mt-1 leading-relaxed text-amber-900/90">
                    Cette action va initier la distribution de {channels.length} type(s) d'alertes ({channels.join(' & ')}) à{' '}
                    <strong className="text-amber-950 font-extrabold">{recipientCount} destinataire(s)</strong>. 
                    Un enregistrement d'audit sera archivé dans le club.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={onClose}
                  disabled={isPending}
                >
                  Annuler
                </Button>
                <Button 
                  type="submit" 
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center"
                  disabled={isPending || recipientCount === 0}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isPending ? 'Envoi en cours...' : 'Diffuser le Rappel'}
                </Button>
              </div>

            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
