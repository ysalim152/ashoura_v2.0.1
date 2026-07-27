import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import {
  StickyNote,
  Plus,
  Pin,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Info,
  Clock,
  User,
  Search,
  Filter,
  X,
  Edit2,
  Check,
  Copy,
  Sparkles,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import toast from 'react-hot-toast';
import {
  getAdminNotes,
  createAdminNote,
  updateAdminNote,
  deleteAdminNote,
  AdminNote
} from './adminNotesApi';

export function AdminNotesWidget() {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();

  const [showAddModal, setShowAddModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'Actif' | 'Traité' | 'Tous'>('Actif');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newPriority, setNewPriority] = useState<'Urgent' | 'Important' | 'Info'>('Important');
  const [newPinned, setNewPinned] = useState(false);

  // Editing State
  const [editingNote, setEditingNote] = useState<AdminNote | null>(null);

  // Query notes
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['admin-notes'],
    queryFn: () => (token ? getAdminNotes(token) : Promise.resolve([])),
    enabled: !!token && user?.role === 'admin',
    refetchInterval: 60000 // Refresh every 60s for admin sync
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: { title: string; content: string; priority: 'Urgent' | 'Important' | 'Info'; pinned: boolean }) =>
      createAdminNote(token!, data),
    onSuccess: () => {
      toast.success('Rappel ajouté au bloc-notes !');
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      setShowAddModal(false);
      setNewTitle('');
      setNewContent('');
      setNewPriority('Important');
      setNewPinned(false);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la création');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<AdminNote> }) =>
      updateAdminNote(token!, id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      toast.success('Rappel mis à jour');
      setEditingNote(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur de mise à jour');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminNote(token!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      toast.success('Rappel supprimé');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur de suppression');
    }
  });

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) {
      toast.error('Veuillez saisir le texte du rappel.');
      return;
    }
    createMutation.mutate({
      title: newTitle.trim() || 'Rappel Administrateur',
      content: newContent.trim(),
      priority: newPriority,
      pinned: newPinned
    });
  };

  const handleCopyNote = (content: string) => {
    navigator.clipboard.writeText(content);
    toast.success('Texte copié dans le presse-papier !');
  };

  // Filtering & Sorting
  const filteredNotes = notes.filter(n => {
    const matchesStatus = filterStatus === 'Tous' || n.status === filterStatus;
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.authorName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  }).sort((a, b) => {
    // Pinned first, then by priority (Urgent > Important > Info), then by date
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const priorityWeight = { Urgent: 3, Important: 2, Info: 1 };
    if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const activeCount = notes.filter(n => n.status === 'Actif').length;
  const urgentCount = notes.filter(n => n.status === 'Actif' && n.priority === 'Urgent').length;

  return (
    <Card className="bg-gradient-to-br from-amber-50/70 via-amber-50/20 to-white border border-amber-200/80 shadow-xs rounded-2xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs shrink-0">
            <StickyNote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-black text-gray-900 text-base flex items-center gap-2">
              Bloc-Notes & Rappels Administrateurs
              {urgentCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                  {urgentCount} URGENT
                </span>
              )}
            </h2>
            <p className="text-xs text-gray-600">
              Rappels partagés et consignes temporaires entre membres du bureau administratif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <Button
            size="sm"
            onClick={() => setShowAddModal(true)}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 rounded-xl"
          >
            <Plus size={15} /> Nouveau Rappel
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-600 border-amber-200 hover:bg-amber-100/50 p-2 rounded-xl"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4">
          {/* Controls Bar: Filters & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un rappel..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-amber-200/80 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-amber-100/60 p-1 rounded-xl w-full sm:w-auto justify-center">
              <button
                onClick={() => setFilterStatus('Actif')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  filterStatus === 'Actif'
                    ? 'bg-white text-amber-900 shadow-2xs'
                    : 'text-amber-800 hover:text-amber-950'
                }`}
              >
                Actifs ({activeCount})
              </button>
              <button
                onClick={() => setFilterStatus('Traité')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  filterStatus === 'Traité'
                    ? 'bg-white text-amber-900 shadow-2xs'
                    : 'text-amber-800 hover:text-amber-950'
                }`}
              >
                Traités
              </button>
              <button
                onClick={() => setFilterStatus('Tous')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  filterStatus === 'Tous'
                    ? 'bg-white text-amber-900 shadow-2xs'
                    : 'text-amber-800 hover:text-amber-950'
                }`}
              >
                Tous ({notes.length})
              </button>
            </div>
          </div>

          {/* Notes Grid */}
          {isLoading ? (
            <div className="text-center py-6 text-xs text-gray-500">Chargement du bloc-notes...</div>
          ) : filteredNotes.length === 0 ? (
            <div className="text-center py-8 bg-white/80 rounded-2xl border border-dashed border-amber-200 text-gray-500 text-xs space-y-1">
              <StickyNote className="w-8 h-8 text-amber-300 mx-auto" />
              <p className="font-bold text-gray-700">Aucun rappel trouvé</p>
              <p className="text-[11px] text-gray-400">
                {filterStatus === 'Actif'
                  ? 'Toutes les consignes administratives ont été traitées !'
                  : 'Aucun note ne correspond aux critères de recherche.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredNotes.map((note) => {
                const isUrgent = note.priority === 'Urgent';
                const isImportant = note.priority === 'Important';
                const isDone = note.status === 'Traité';

                return (
                  <div
                    key={note.id}
                    className={`p-4 rounded-2xl border transition-all relative flex flex-col justify-between space-y-3 ${
                      isDone
                        ? 'bg-gray-50/80 border-gray-200 opacity-70'
                        : isUrgent
                        ? 'bg-rose-50/90 border-rose-200 shadow-xs'
                        : isImportant
                        ? 'bg-amber-50/90 border-amber-200 shadow-xs'
                        : 'bg-white border-gray-200 shadow-2xs'
                    }`}
                  >
                    {/* Note Top bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {note.pinned && (
                            <span className="p-1 bg-amber-500 text-white rounded-md shrink-0" title="Épinglé">
                              <Pin size={12} className="fill-white" />
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase border ${
                              isUrgent
                                ? 'bg-rose-100 text-rose-800 border-rose-200'
                                : isImportant
                                ? 'bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-blue-100 text-blue-800 border-blue-200'
                            }`}
                          >
                            {note.priority}
                          </span>

                          {isDone && (
                            <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                              <CheckCircle2 size={10} /> Traité
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-gray-400">
                          <button
                            onClick={() =>
                              updateMutation.mutate({
                                id: note.id,
                                updates: { pinned: !note.pinned }
                              })
                            }
                            className={`p-1 rounded hover:bg-black/5 ${note.pinned ? 'text-amber-600 font-bold' : 'text-gray-400'}`}
                            title={note.pinned ? 'Désépingler' : 'Épingler'}
                          >
                            <Pin size={13} />
                          </button>
                          <button
                            onClick={() => handleCopyNote(note.content)}
                            className="p-1 rounded hover:bg-black/5 text-gray-400 hover:text-gray-700"
                            title="Copier"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            onClick={() => deleteMutation.mutate(note.id)}
                            className="p-1 rounded hover:bg-rose-50 text-gray-400 hover:text-rose-600"
                            title="Supprimer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <h4 className={`font-black text-sm text-gray-900 ${isDone ? 'line-through text-gray-500' : ''}`}>
                        {note.title}
                      </h4>

                      <p className={`text-xs leading-relaxed text-gray-700 whitespace-pre-wrap ${isDone ? 'line-through text-gray-400' : ''}`}>
                        {note.content}
                      </p>
                    </div>

                    {/* Footer / Action */}
                    <div className="pt-2 border-t border-black/5 flex items-center justify-between text-[11px] text-gray-500">
                      <div className="flex items-center gap-1 text-gray-600">
                        <User size={12} className="text-amber-700" />
                        <span className="font-semibold text-gray-800">{note.authorName}</span>
                        <span>•</span>
                        <Clock size={11} className="text-gray-400" />
                        <span>{new Date(note.createdAt).toLocaleDateString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <Button
                        size="sm"
                        variant={isDone ? 'outline' : 'default'}
                        onClick={() =>
                          updateMutation.mutate({
                            id: note.id,
                            updates: { status: isDone ? 'Actif' : 'Traité' }
                          })
                        }
                        className={`h-7 px-2.5 text-[11px] font-bold rounded-lg ${
                          isDone
                            ? 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                        }`}
                      >
                        {isDone ? (
                          <>Réactiver</>
                        ) : (
                          <>
                            <CheckCircle2 size={12} className="mr-1" /> Marquer Traité
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CREATE NOTE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500 text-white rounded-xl">
                  <StickyNote size={18} />
                </div>
                <h3 className="font-black text-gray-900 text-base">Nouveau Rappel Administrateur</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateNote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Intitulé / Sujet
                </label>
                <input
                  type="text"
                  placeholder="Ex: Préparation Réunion Bureau, Commande équipements..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Contenu du rappel / Remarque <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={4}
                  placeholder="Saisissez la consigne ou la remarque partagée avec les autres administrateurs..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  required
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Niveau de Priorité
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as any)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
                  >
                    <option value="Info">Info (Standard)</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent !</option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer p-2 rounded-xl bg-amber-50 border border-amber-200/60 w-full justify-center">
                    <input
                      type="checkbox"
                      checked={newPinned}
                      onChange={(e) => setNewPinned(e.target.checked)}
                      className="rounded border-amber-400 text-amber-600 focus:ring-amber-500 w-4 h-4"
                    />
                    <Pin size={14} className="text-amber-600" /> Épingler en haut
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-bold"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
                >
                  {createMutation.isPending ? 'Enregistrement...' : 'Enregistrer le rappel'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Card>
  );
}
