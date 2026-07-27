import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import {
  X,
  MessageSquare,
  Check,
  Loader,
  User,
  Calendar,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import {
  getSessionParticipants,
  getSessionFeedback,
  saveSessionFeedback,
  SessionFeedback,
  SessionParticipant
} from './sessionApi';
import toast from 'react-hot-toast';

interface SessionFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: any[];
  initialSessionId?: number | null;
  initialUserId?: number | null;
}

export function SessionFeedbackModal({
  isOpen,
  onClose,
  sessions,
  initialSessionId = null,
  initialUserId = null
}: SessionFeedbackModalProps) {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  // Sync initial selections when modal opens or inputs change
  useEffect(() => {
    if (isOpen) {
      if (initialSessionId) {
        setSelectedSessionId(initialSessionId);
      } else if (sessions && sessions.length > 0) {
        setSelectedSessionId(sessions[0].id);
      } else {
        setSelectedSessionId(null);
      }
      setSelectedUserId(initialUserId);
      setFeedbackText('');
    }
  }, [isOpen, initialSessionId, initialUserId, sessions]);

  // Fetch participants for the selected session
  const { data: participants, isLoading: loadingParticipants } = useQuery<SessionParticipant[]>({
    queryKey: ['session-participants-feedback', selectedSessionId],
    queryFn: () => {
      if (!selectedSessionId) return Promise.resolve([]);
      return getSessionParticipants(selectedSessionId);
    },
    enabled: !!selectedSessionId && isOpen
  });

  // Fetch existing feedback for this session
  const { data: sessionFeedbacks, isLoading: loadingFeedbacks } = useQuery<SessionFeedback[]>({
    queryKey: ['session-feedbacks-list', selectedSessionId],
    queryFn: () => {
      if (!selectedSessionId || !token) return Promise.resolve([]);
      return getSessionFeedback(selectedSessionId, token);
    },
    enabled: !!selectedSessionId && !!token && isOpen
  });

  // Load existing feedback into input field when selected user changes
  useEffect(() => {
    if (selectedUserId && sessionFeedbacks) {
      const existing = sessionFeedbacks.find(
        f => Number(f.user_id) === Number(selectedUserId)
      );
      setFeedbackText(existing ? existing.feedback : '');
    } else {
      setFeedbackText('');
    }
  }, [selectedUserId, sessionFeedbacks]);

  // Save Mutation
  const saveFeedbackMutation = useMutation({
    mutationFn: ({ sessionId, userId, feedback }: { sessionId: number; userId: number; feedback: string }) => {
      if (!token) throw new Error('Auth token missing');
      return saveSessionFeedback({ sessionId, userId, feedback, token });
    },
    onSuccess: () => {
      toast.success('Feedback individuel enregistré avec succès !');
      // Invalidate both feedback list and detail queries
      queryClient.invalidateQueries({ queryKey: ['session-feedbacks-list', selectedSessionId] });
      queryClient.invalidateQueries({ queryKey: ['session-feedbacks-attendee', selectedUserId] });
    },
    onError: (error: any) => {
      toast.error(`Erreur : ${error.message || 'Impossible d\'enregistrer le feedback'}`);
    }
  });

  if (!isOpen) return null;

  const currentSession = sessions.find(s => s.id === selectedSessionId);
  const selectedParticipant = participants?.find(p => p.id === selectedUserId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId || !selectedUserId) {
      toast.error('Veuillez sélectionner une séance et un participant.');
      return;
    }
    saveFeedbackMutation.mutate({
      sessionId: selectedSessionId,
      userId: selectedUserId,
      feedback: feedbackText.trim()
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
      <Card className="bg-white p-6 max-w-2xl w-full rounded-2xl shadow-2xl flex flex-col max-h-[90vh] border border-gray-100">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-50 rounded-lg">
              <Sparkles className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
                Feedback Privé Individuel
              </h3>
              <p className="text-xs text-gray-500">
                Laissez des commentaires confidentiels, des conseils ou des bilans pour chaque adhérent.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          
          {/* Dropdown 1: Session Selector */}
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-teal-600" />
              Sélectionner la Séance
            </label>
            <select
              value={selectedSessionId || ''}
              onChange={e => {
                setSelectedSessionId(Number(e.target.value));
                setSelectedUserId(null);
                setFeedbackText('');
              }}
              className="w-full p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-medium text-gray-800"
            >
              <option value="">-- Choisir un entraînement --</option>
              {sessions.map(s => {
                const dateStr = new Date(s.session_date).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                });
                return (
                  <option key={s.id} value={s.id}>
                    {s.title} ({dateStr})
                  </option>
                );
              })}
            </select>
          </div>

          {selectedSessionId && (
            <div className="grid md:grid-cols-2 gap-4">
              
              {/* Left Column: Attendees List */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-teal-600" />
                  Membres de la Séance ({participants?.length || 0})
                </label>

                {loadingParticipants ? (
                  <div className="flex items-center justify-center py-12 text-gray-400 text-xs">
                    <Loader className="w-4 h-4 animate-spin mr-2 text-teal-600" />
                    Chargement des membres...
                  </div>
                ) : !participants || participants.length === 0 ? (
                  <div className="p-4 bg-gray-50 rounded-xl text-center text-xs text-gray-400 italic">
                    Aucun membre inscrit à cette séance.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                    {participants.map(p => {
                      const isSelected = p.id === selectedUserId;
                      // Check if this participant has feedback saved already
                      const hasFeedback = sessionFeedbacks?.some(
                        f => Number(f.user_id) === Number(p.id) && f.feedback?.trim() !== ''
                      );

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedUserId(p.id)}
                          className={`w-full p-2.5 rounded-xl text-left transition-all border flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-teal-50 border-teal-300 text-teal-950 ring-1 ring-teal-300'
                              : 'bg-white hover:bg-gray-50 border-gray-100 text-gray-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">
                              {p.first_name} {p.last_name}
                            </p>
                            <p className="text-[10px] text-gray-400 truncate capitalize">
                              Statut : {p.status === 'present' ? '✅ Présent' : p.status === 'absent' ? '❌ Absent' : 'Inscrit'}
                            </p>
                          </div>
                          {hasFeedback && (
                            <span className="text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                              <MessageSquare className="w-2.5 h-2.5 text-emerald-600" />
                              Rempli
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Feedback Editor */}
              <div className="space-y-3 flex flex-col justify-between">
                {!selectedUserId ? (
                  <div className="p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center flex flex-col items-center justify-center h-full min-h-[200px]">
                    <User className="w-8 h-8 text-gray-300 mb-2" />
                    <p className="text-xs font-bold text-gray-500">Sélectionnez un adhérent</p>
                    <p className="text-[10px] text-gray-400 max-w-[200px] mt-1">
                      Choisissez un participant dans la liste à gauche pour lui laisser son feedback privé.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSave} className="space-y-3 flex flex-col h-full justify-between">
                    <div className="space-y-2">
                      <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100/50">
                        <p className="text-xs text-teal-900">
                          Feedback destiné à : <span className="font-extrabold">{selectedParticipant?.first_name} {selectedParticipant?.last_name}</span>
                        </p>
                        <p className="text-[10px] text-gray-500 mt-0.5">
                          Ces commentaires seront uniquement visibles par cet adhérent.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                          Notes / Commentaires
                        </label>
                        <textarea
                          rows={6}
                          value={feedbackText}
                          onChange={e => setFeedbackText(e.target.value)}
                          placeholder="Points forts observés, axes d'amélioration, notes physiques ou consignes personnalisées pour la prochaine fois..."
                          className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm text-gray-800 resize-none placeholder-gray-400"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-2">
                      <Button
                        type="submit"
                        disabled={saveFeedbackMutation.isPending}
                        className="bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs py-2 px-4 shadow-sm w-full md:w-auto"
                      >
                        {saveFeedbackMutation.isPending ? (
                          <div className="flex items-center gap-1.5 justify-center">
                            <Loader className="w-3 h-3 animate-spin" />
                            Enregistrement...
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 justify-center">
                            <Check className="w-3.5 h-3.5" />
                            Enregistrer le feedback
                          </div>
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </div>

            </div>
          )}

          {!selectedSessionId && (
            <div className="p-8 text-center text-gray-400 flex flex-col items-center justify-center">
              <AlertCircle className="w-8 h-8 text-gray-300 mb-2" />
              <p className="text-sm font-semibold">Veuillez sélectionner un entraînement ci-dessus</p>
              <p className="text-xs text-gray-400 max-w-md mt-1">
                Choisissez l'une de vos séances pour faire apparaître la liste de ses participants et rédiger vos notes d'évaluation individuelle.
              </p>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 pt-4 flex justify-end shrink-0">
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            className="text-gray-500 font-semibold"
          >
            Fermer
          </Button>
        </div>

      </Card>
    </div>
  );
}
