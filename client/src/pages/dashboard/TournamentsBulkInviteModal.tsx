import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Input } from '../../components/ui/input';
import { 
  Mail, 
  Send, 
  Users, 
  CheckCircle2, 
  X, 
  Info,
  Search,
  MessageSquare,
  CheckSquare,
  Square,
  UserCheck,
  Shield,
  Award
} from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { 
  Tournament, 
  sendTournamentBulkInvite, 
  BulkInvitePayload,
  BulkInviteResponse
} from './tournamentApi';
import { getAllMembers } from './memberApi';
import { getTeams } from './teamApi';
import toast from 'react-hot-toast';

interface TournamentsBulkInviteModalProps {
  tournament: Tournament;
  onClose: () => void;
}

export function TournamentsBulkInviteModal({ tournament, onClose }: TournamentsBulkInviteModalProps) {
  const { token } = { token: useAuth().token }; // wrap properly or get from hook
  const auth = useAuth();
  const currentToken = auth.token;

  // Search & Filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<number[]>([]);
  const [channels, setChannels] = useState<('email' | 'push')[]>(['email', 'push']);
  const [customMessage, setCustomMessage] = useState('');
  const [successResult, setSuccessResult] = useState<BulkInviteResponse | null>(null);

  // Queries
  const { data: allMembers = [], isLoading: loadingMembers } = useQuery({
    queryKey: ['all-members-for-invite'],
    queryFn: () => {
      if (!currentToken) return Promise.resolve([]);
      return getAllMembers(currentToken);
    },
    enabled: !!currentToken,
  });

  const { data: teams = [], isLoading: loadingTeams } = useQuery({
    queryKey: ['teams-for-invite'],
    queryFn: () => {
      if (!currentToken) return Promise.resolve([]);
      return getTeams(currentToken);
    },
    enabled: !!currentToken,
  });

  // Filter members to identify team leaders (coaches or admins)
  const teamLeaders = allMembers.filter(m => m.role === 'coach' || m.role === 'admin');

  // Map team leaders to find which teams they manage
  const leadersWithTeams = teamLeaders.map(leader => {
    const leaderFullName = `${leader.first_name} ${leader.last_name}`.toLowerCase().trim();
    const managedTeams = teams.filter(team => {
      if (!team.coach_name) return false;
      return team.coach_name.toLowerCase().trim() === leaderFullName;
    });
    return {
      ...leader,
      managedTeams
    };
  });

  // Apply search filtering
  const filteredLeaders = leadersWithTeams.filter(leader => {
    const fullName = `${leader.first_name} ${leader.last_name}`.toLowerCase();
    const email = leader.email.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Set default invitation message
  useEffect(() => {
    setCustomMessage(
      `Bonjour [Nom],\n\nEn tant que responsable d'équipe, vous êtes cordialement invité(e) à inscrire vos joueurs au tournoi "${tournament.name}" qui se déroulera à partir du ${new Date(tournament.start_date).toLocaleDateString('fr-FR')}.\n\nLa date limite de dépôt des candidatures est fixée au ${new Date(tournament.registration_deadline).toLocaleDateString('fr-FR')}.\n\nNous comptons sur la participation active de vos effectifs !\n\nSportivement,\nL'équipe de l'administration.`
    );
  }, [tournament]);

  const toggleLeaderSelection = (id: number) => {
    if (selectedLeaderIds.includes(id)) {
      setSelectedLeaderIds(selectedLeaderIds.filter(selectedId => selectedId !== id));
    } else {
      setSelectedLeaderIds([...selectedLeaderIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedLeaderIds.length === filteredLeaders.length) {
      setSelectedLeaderIds([]);
    } else {
      setSelectedLeaderIds(filteredLeaders.map(l => l.id));
    }
  };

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
    mutationFn: (payload: BulkInvitePayload) => {
      if (!currentToken) throw new Error('Authentification requise');
      return sendTournamentBulkInvite(tournament.id, payload, currentToken);
    },
    onSuccess: (data) => {
      setSuccessResult(data);
      toast.success(`Invitations envoyées avec succès à ${data.count} responsable(s) !`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Une erreur est survenue lors de l'envoi des invitations.");
    }
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLeaderIds.length === 0) {
      toast.error("Veuillez sélectionner au moins un responsable d'équipe.");
      return;
    }
    if (!customMessage.trim()) {
      toast.error("Le message d'invitation ne peut pas être vide.");
      return;
    }
    handleSend({
      leaderIds: selectedLeaderIds,
      customMessage,
      channels
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <Card className="w-full max-w-2xl bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-blue-50/50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-100 rounded-xl text-blue-700">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Invitation Groupée</h2>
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
                  <h3 className="text-xl font-bold text-gray-950">Invitations Envoyées !</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Les invitations automatisées ont été transmises aux encadrants d'équipes.
                  </p>
                </div>
              </div>

              {/* Stats & Summary */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm">
                <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Responsables Invités</span>
                  <span className="text-lg font-extrabold text-gray-900 mt-1 block">
                    {successResult.count} encadrant(s)
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Canaux de diffusion</span>
                  <span className="flex gap-2 mt-1">
                    {successResult.channels.map(c => (
                      <span key={c} className="inline-flex items-center gap-1 text-xs font-semibold bg-blue-50 border border-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full capitalize">
                        {c === 'email' ? <Mail className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                        {c === 'email' ? 'Email' : 'Push'}
                      </span>
                    ))}
                  </span>
                </div>
              </div>

              {/* Log Trail */}
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                  Journal de transmission
                </h4>
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-48 overflow-y-auto bg-white">
                  {successResult.notifiedLeaders.map((leader, idx) => (
                    <div key={leader.user_id || idx} className="p-3 flex justify-between items-center text-xs hover:bg-gray-50 transition">
                      <div>
                        <p className="font-semibold text-gray-800">{leader.name}</p>
                        <p className="text-gray-400 font-mono text-[10px] mt-0.5">{leader.email}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {leader.dispatched.map((d, dIdx) => (
                          <span key={dIdx} className="inline-block px-2 py-0.5 text-[9px] font-bold bg-green-50 border border-green-100 text-green-700 rounded">
                            ✓ {d.split(' ')[0]}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <Button 
                  onClick={onClose}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Fermer
                </Button>
              </div>
            </div>
          ) : (
            /* CONFIGURATION FORM */
            <form onSubmit={onSubmit} className="space-y-5 animate-fade-in">
              
              {/* Leader Selection List */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-gray-800 font-bold block">Sélectionner les responsables d'équipe *</Label>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
                  >
                    {selectedLeaderIds.length === filteredLeaders.length ? "Tout désélectionner" : "Tout sélectionner"}
                  </button>
                </div>

                {/* Search Bar */}
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    className="pl-9 h-10"
                    placeholder="Filtrer par nom ou email du responsable..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Leader Box */}
                <div className="border border-gray-200 rounded-xl max-h-56 overflow-y-auto divide-y divide-gray-100 bg-gray-50/20">
                  {loadingMembers || loadingTeams ? (
                    <div className="p-8 text-center text-gray-400 text-sm italic">
                      Chargement des responsables d'équipe...
                    </div>
                  ) : filteredLeaders.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 text-sm italic">
                      Aucun encadrant d'équipe trouvé.
                    </div>
                  ) : (
                    filteredLeaders.map(leader => {
                      const isSelected = selectedLeaderIds.includes(leader.id);
                      return (
                        <div 
                          key={leader.id}
                          onClick={() => toggleLeaderSelection(leader.id)}
                          className={`p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50/40 hover:bg-blue-50/60' : 'bg-white hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <button type="button" className="text-blue-600 focus:outline-none shrink-0">
                              {isSelected ? (
                                <CheckSquare className="w-5 h-5 text-blue-600 fill-blue-50" />
                              ) : (
                                <Square className="w-5 h-5 text-gray-300" />
                              )}
                            </button>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-gray-900 text-sm">
                                  {leader.first_name} {leader.last_name}
                                </span>
                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border capitalize ${
                                  leader.role === 'admin' 
                                    ? 'bg-blue-50 border-blue-100 text-blue-700' 
                                    : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                                }`}>
                                  {leader.role === 'admin' ? 'Admin' : 'Coach'}
                                </span>
                              </div>
                              <span className="text-xs text-gray-400 block font-mono mt-0.5">
                                {leader.email}
                              </span>
                            </div>
                          </div>

                          {/* Managed Teams Badge */}
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {leader.managedTeams.length > 0 ? (
                              <div className="flex flex-wrap justify-end gap-1 max-w-xs">
                                {leader.managedTeams.map(t => (
                                  <span key={t.id} className="inline-flex items-center gap-1 text-[10px] font-medium bg-gray-100 border border-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                                    <Award className="w-2.5 h-2.5" />
                                    {t.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-400 italic">Aucune équipe</span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Delivery Channels */}
              <div className="space-y-2">
                <Label className="text-gray-800 font-bold block">Canaux d'Invitation *</Label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => toggleChannel('email')}
                    className={`flex-1 py-3 px-4 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      channels.includes('email')
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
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
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    Notification Push In-App
                  </button>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="invitation-message" className="text-gray-800 font-bold">Message d'invitation personnalisé *</Label>
                  <span className="text-xs text-gray-400 font-semibold">Supporte [Nom]</span>
                </div>
                <textarea
                  id="invitation-message"
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full h-36 px-4 py-3 border border-gray-300 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm text-gray-950 leading-relaxed font-sans"
                  placeholder="Rédigez l'invitation ici..."
                  required
                />
              </div>

              {/* Preview Banner */}
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 flex items-start gap-3 text-xs text-blue-900 font-medium">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold text-blue-950">Aperçu des invitations :</strong>
                  <p className="mt-1 leading-relaxed text-blue-900/90">
                    Cette action va envoyer {channels.length} type(s) d'alertes ({channels.join(' & ')}) à{' '}
                    <strong className="text-blue-950 font-extrabold">{selectedLeaderIds.length} responsable(s) d'équipe sélectionné(s)</strong>.
                    Chaque responsable recevra un message personnalisé pour inscrire ses effectifs.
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
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium flex items-center"
                  disabled={isPending || selectedLeaderIds.length === 0}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isPending ? 'Envoi en cours...' : 'Envoyer les Invitations'}
                </Button>
              </div>

            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
