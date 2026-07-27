import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { 
  getTournaments, 
  createTournament, 
  updateTournament, 
  deleteTournament, 
  getTournamentParticipants, 
  registerParticipant, 
  unregisterParticipant, 
  getTournamentMatches, 
  generateTournamentMatches, 
  generateNextRound, 
  updateMatchScore,
  Tournament,
  TournamentParticipant,
  TournamentMatch,
  NewTournamentData
} from './tournamentApi';
import { getActivities, Activity } from './activityApi';
import { TournamentsCalendar } from './TournamentsCalendar';
import { TournamentsSummary } from './TournamentsSummary';
import { TournamentsReminderModal } from './TournamentsReminderModal';
import { TournamentsBulkInviteModal } from './TournamentsBulkInviteModal';
import toast from 'react-hot-toast';
import { 
  Trophy, 
  Calendar, 
  Users, 
  MapPin, 
  Tag, 
  BookOpen, 
  Plus, 
  Trash2, 
  Pencil, 
  ChevronRight, 
  UserPlus, 
  Play, 
  RotateCcw, 
  Check, 
  HelpCircle, 
  Clock, 
  Sparkles, 
  Info, 
  ChevronLeft,
  XCircle,
  FileText,
  Download,
  Bell
} from 'lucide-react';

export function TournamentsTab() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [tournamentToEdit, setTournamentToEdit] = useState<Tournament | null>(null);
  const [tournamentToDelete, setTournamentToDelete] = useState<Tournament | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tous');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Queries
  const { data: tournaments, isLoading: loadingTournaments } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTournaments(token);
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

  // Mutations
  const { mutate: handleCreate, isPending: isCreating } = useMutation({
    mutationFn: (newTournament: NewTournamentData) => {
      if (!token) throw new Error('Token absent');
      return createTournament({ tournamentData: newTournament, token });
    },
    onSuccess: () => {
      toast.success('Tournoi créé avec succès !');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue.');
    }
  });

  const { mutate: handleUpdate, isPending: isUpdating } = useMutation({
    mutationFn: (data: NewTournamentData) => {
      if (!token || !tournamentToEdit) throw new Error('Action impossible');
      return updateTournament({ tournamentId: tournamentToEdit.id, tournamentData: data, token });
    },
    onSuccess: (updated) => {
      toast.success('Tournoi mis à jour !');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      if (selectedTournament && selectedTournament.id === updated.id) {
        setSelectedTournament(updated);
      }
      setTournamentToEdit(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue.');
    }
  });

  const { mutate: handleDelete, isPending: isDeleting } = useMutation({
    mutationFn: (tournamentId: number) => {
      if (!token) throw new Error('Token absent');
      return deleteTournament({ tournamentId, token });
    },
    onSuccess: () => {
      toast.success('Tournoi supprimé avec succès !');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      if (selectedTournament && selectedTournament.id === tournamentToDelete?.id) {
        setSelectedTournament(null);
      }
      setTournamentToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue.');
    }
  });

  const handleFormSubmit = (data: NewTournamentData) => {
    if (tournamentToEdit) {
      handleUpdate(data);
    } else {
      handleCreate(data);
    }
  };

  const filteredTournaments = tournaments?.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          t.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Tous' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleExportCSV = () => {
    if (!filteredTournaments || filteredTournaments.length === 0) {
      toast.error("Aucun tournoi à exporter.");
      return;
    }

    // CSV Headers
    const headers = [
      "Nom du Tournoi",
      "Activité",
      "Date de début",
      "Date de fin",
      "Lieu",
      "Format",
      "Statut",
      "Participants Max",
      "Description"
    ];

    // CSV Rows
    const rows = filteredTournaments.map(t => {
      const activityName = activities?.find(a => a.id === t.activity_id)?.name || 'Activité';
      return [
        t.name,
        activityName,
        new Date(t.start_date).toLocaleDateString('fr-FR'),
        new Date(t.end_date).toLocaleDateString('fr-FR'),
        t.location || '',
        t.format,
        t.status,
        t.max_participants || 'Illimité',
        (t.description || '').replace(/\r?\n|\r/g, " ")
      ];
    });

    // Combine headers and rows with semicolons (optimal for Excel import in European environments)
    const csvContent = [
      headers.join(';'),
      ...rows.map(row => 
        row.map(val => {
          const stringVal = String(val);
          if (stringVal.includes(';') || stringVal.includes('"') || stringVal.includes('\n')) {
            return `"${stringVal.replace(/"/g, '""')}"`;
          }
          return stringVal;
        }).join(';')
      )
    ].join('\n');

    // Create file blob with UTF-8 BOM to correctly render French accents in Excel
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `tournois_actifs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Liste des tournois exportée avec succès !");
  };

  if (loadingTournaments) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {selectedTournament ? (
        <TournamentDetails 
          tournament={selectedTournament} 
          onBack={() => setSelectedTournament(null)} 
          activities={activities || []}
        />
      ) : (
        <>
          {/* Dashboard Summary Section */}
          <TournamentsSummary tournaments={tournaments || []} />

          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <div className="flex flex-col sm:flex-row flex-1 gap-3 max-w-2xl sm:items-center">
              <div className="flex flex-1 gap-3">
                <Input 
                  placeholder="Rechercher un tournoi..." 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-950"
                >
                  <option value="Tous">Tous les statuts</option>
                  <option value="Inscriptions">Inscriptions</option>
                  <option value="En cours">En cours</option>
                  <option value="Terminé">Terminé</option>
                  <option value="Annulé">Annulé</option>
                </select>
              </div>

              {/* View Switcher Toggle */}
              <div className="flex bg-gray-100 p-1 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    viewMode === 'list' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Liste
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    viewMode === 'calendar' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  Calendrier
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <Button 
                onClick={handleExportCSV}
                variant="outline"
                className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-medium"
              >
                <Download size={16} className="mr-2" />
                Exporter en CSV
              </Button>

              <Button 
                onClick={() => { setShowForm(!showForm); setTournamentToEdit(null); }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
              >
                <Plus size={16} className="mr-2" />
                {showForm ? 'Annuler' : 'Créer un tournoi'}
              </Button>
            </div>
          </div>

          {(showForm || tournamentToEdit) && (
            <TournamentForm 
              onCancel={() => { setShowForm(false); setTournamentToEdit(null); }}
              isPending={isCreating || isUpdating}
              onSubmit={handleFormSubmit}
              initialData={tournamentToEdit}
              activities={activities || []}
            />
          )}

          {tournamentToDelete && (
            <ConfirmationDialog
              title="Supprimer le tournoi"
              message={`Êtes-vous sûr de vouloir supprimer définitivement le tournoi "${tournamentToDelete.name}" ? Tous les participants et matchs correspondants seront effacés.`}
              onConfirm={() => handleDelete(tournamentToDelete.id)}
              onCancel={() => setTournamentToDelete(null)}
              isPending={isDeleting}
            />
          )}

          {viewMode === 'calendar' ? (
            <TournamentsCalendar 
              tournaments={filteredTournaments || []} 
              activities={activities || []} 
              onSelectTournament={(t) => setSelectedTournament(t)}
            />
          ) : !filteredTournaments || filteredTournaments.length === 0 ? (
            <Card className="p-12 text-center border border-dashed border-gray-300">
              <Trophy size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Aucun tournoi n'a été trouvé.</p>
              <p className="text-sm text-gray-400 mt-1">Commencez par ajouter votre premier tournoi pour organiser une compétition au sein du club !</p>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTournaments.map((tournament) => {
                const activityName = activities?.find(a => a.id === tournament.activity_id)?.name || 'Activité';
                const statusColors: Record<string, string> = {
                  'Inscriptions': 'bg-blue-100 text-blue-800 border-blue-200',
                  'En cours': 'bg-green-100 text-green-800 border-green-200',
                  'Terminé': 'bg-gray-100 text-gray-800 border-gray-200',
                  'Annulé': 'bg-red-100 text-red-800 border-red-200',
                };
                
                return (
                  <Card key={tournament.id} className="overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
                    <div>
                      {/* Accent Header */}
                      <div className="bg-indigo-600 h-1.5 w-full" />
                      
                      <div className="p-5">
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-gray-900 leading-tight">{tournament.name}</h3>
                            <span className="inline-flex items-center text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full mt-1.5">
                              {activityName}
                            </span>
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColors[tournament.status] || 'bg-gray-100'}`}>
                            {tournament.status}
                          </span>
                        </div>

                        {tournament.description && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed">
                            {tournament.description}
                          </p>
                        )}

                        <div className="border-t border-gray-100 pt-3 space-y-2.5 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Calendar size={15} className="mr-2 text-indigo-500 shrink-0" />
                            <span><span className="font-semibold text-gray-900">Début :</span> {new Date(tournament.start_date).toLocaleDateString('fr-FR')}</span>
                          </div>
                          <div className="flex items-center">
                            <Trophy size={15} className="mr-2 text-indigo-500 shrink-0" />
                            <span><span className="font-semibold text-gray-900">Format :</span> {tournament.format}</span>
                          </div>
                          {tournament.location && (
                            <div className="flex items-center">
                              <MapPin size={15} className="mr-2 text-indigo-500 shrink-0" />
                              <span className="truncate"><span className="font-semibold text-gray-900">Lieu :</span> {tournament.location}</span>
                            </div>
                          )}
                          {tournament.max_participants && (
                            <div className="flex items-center">
                              <Users size={15} className="mr-2 text-indigo-500 shrink-0" />
                              <span><span className="font-semibold text-gray-900">Capacité :</span> max. {tournament.max_participants} joueurs</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-between items-center gap-2">
                      <div className="flex gap-1.5">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 p-2 h-auto"
                          onClick={() => { setTournamentToEdit(tournament); setShowForm(true); }}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 p-2 h-auto"
                          onClick={() => setTournamentToDelete(tournament)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      <Button 
                        size="sm"
                        className="bg-indigo-550 hover:bg-indigo-650 text-white font-medium text-xs px-3 py-1.5 h-auto flex items-center"
                        onClick={() => setSelectedTournament(tournament)}
                      >
                        Gérer <ChevronRight size={14} className="ml-1" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Subcomponent: Tournament Creation/Modification Form
function TournamentForm({
  onCancel,
  isPending,
  onSubmit,
  initialData,
  activities
}: {
  onCancel: () => void;
  isPending: boolean;
  onSubmit: (data: NewTournamentData) => void;
  initialData?: Tournament | null;
  activities: Activity[];
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    activity_id: '',
    start_date: '',
    end_date: '',
    registration_deadline: '',
    format: 'Elimination directe',
    max_participants: '',
    status: 'Inscriptions',
    location: '',
    price_info: '',
    rules: '',
  });

  const isEditMode = !!initialData;

  useEffect(() => {
    if (initialData) {
      // Format dates to string accepted by datetime-local input (YYYY-MM-DDTHH:MM)
      const formatDate = (isoString: string) => {
        if (!isoString) return '';
        const d = new Date(isoString);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };

      setFormData({
        name: initialData.name,
        description: initialData.description || '',
        activity_id: String(initialData.activity_id),
        start_date: formatDate(initialData.start_date),
        end_date: formatDate(initialData.end_date),
        registration_deadline: formatDate(initialData.registration_deadline),
        format: initialData.format,
        max_participants: initialData.max_participants ? String(initialData.max_participants) : '',
        status: initialData.status,
        location: initialData.location || '',
        price_info: initialData.price_info || '',
        rules: initialData.rules || '',
      });
    } else if (activities.length > 0) {
      setFormData(prev => ({ ...prev, activity_id: String(activities[0].id) }));
    }
  }, [initialData, activities]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.activity_id) {
      toast.error('Veuillez sélectionner une activité.');
      return;
    }
    onSubmit({
      name: formData.name,
      description: formData.description || null,
      activity_id: Number(formData.activity_id),
      start_date: new Date(formData.start_date).toISOString(),
      end_date: new Date(formData.end_date).toISOString(),
      registration_deadline: new Date(formData.registration_deadline).toISOString(),
      format: formData.format,
      max_participants: formData.max_participants ? Number(formData.max_participants) : null,
      status: formData.status,
      location: formData.location || null,
      price_info: formData.price_info || null,
      rules: formData.rules || null,
    });
  };

  return (
    <Card className="p-6 border border-gray-200 shadow-md bg-white">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="text-xl font-bold text-gray-900">
            {isEditMode ? "Modifier les paramètres du Tournoi" : "Créer un nouveau Tournoi"}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Configurez tous les paramètres et indispensables pour le bon déroulement du tournoi.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="t-name" className="text-gray-700 font-semibold">Nom du tournoi *</Label>
              <Input id="t-name" name="name" value={formData.name} onChange={handleChange} required placeholder="Ex: Tournoi Open Printemps, Championnat de Club" className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-activity" className="text-gray-700 font-semibold">Activité sportive associée *</Label>
              <select
                id="t-activity"
                name="activity_id"
                value={formData.activity_id}
                onChange={handleChange}
                required
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
              >
                {activities.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="t-format" className="text-gray-700 font-semibold">Format de la compétition *</Label>
              <select
                id="t-format"
                name="format"
                value={formData.format}
                onChange={handleChange}
                required
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
              >
                <option value="Elimination directe">Bracket (Élimination directe)</option>
                <option value="Championnat (Round Robin)">Championnat (Round Robin / Poule unique)</option>
              </select>
            </div>

            <div>
              <Label htmlFor="t-max" className="text-gray-700 font-semibold">Nombre maximum de participants (Optionnel)</Label>
              <Input id="t-max" name="max_participants" type="number" min="2" value={formData.max_participants} onChange={handleChange} placeholder="Ex: 16 (laisser vide pour illimité)" className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-status" className="text-gray-700 font-semibold">Statut du tournoi *</Label>
              <select
                id="t-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
              >
                <option value="Inscriptions">🔵 Inscriptions ouvertes</option>
                <option value="En cours">🟢 Compétition en cours</option>
                <option value="Terminé">⚫ Compétition terminée</option>
                <option value="Annulé">🔴 Annulé</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="t-deadline" className="text-gray-700 font-semibold">Date limite d'inscription *</Label>
              <Input id="t-deadline" name="registration_deadline" type="datetime-local" value={formData.registration_deadline} onChange={handleChange} required className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-start" className="text-gray-700 font-semibold">Date et heure de début *</Label>
              <Input id="t-start" name="start_date" type="datetime-local" value={formData.start_date} onChange={handleChange} required className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-end" className="text-gray-700 font-semibold">Date et heure de fin estimée *</Label>
              <Input id="t-end" name="end_date" type="datetime-local" value={formData.end_date} onChange={handleChange} required className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-location" className="text-gray-700 font-semibold">Lieu de la compétition</Label>
              <Input id="t-location" name="location" value={formData.location} onChange={handleChange} placeholder="Ex: Court Central de Tennis, Gymnase B" className="mt-1" />
            </div>

            <div>
              <Label htmlFor="t-price" className="text-gray-700 font-semibold">Frais de participation / Dotation</Label>
              <Input id="t-price" name="price_info" value={formData.price_info} onChange={handleChange} placeholder="Ex: Gratuit pour les adhérents, 5€ pour les invités" className="mt-1" />
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="t-desc" className="text-gray-700 font-semibold">Description générale</Label>
            <textarea
              id="t-desc"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
              rows={3}
              placeholder="Détaillez le déroulement général du tournoi, les récompenses, etc..."
            />
          </div>

          <div>
            <Label htmlFor="t-rules" className="text-gray-700 font-semibold">Règlement officiel et consignes</Label>
            <textarea
              id="t-rules"
              name="rules"
              value={formData.rules}
              onChange={handleChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
              rows={3}
              placeholder="Précisez le règlement : sets gagnants, retard toléré, arbitrage, matériel fourni..."
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Enregistrement...' : (isEditMode ? 'Enregistrer les modifications' : 'Créer le tournoi')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

// Subcomponent: Tournament Details Workspace
function TournamentDetails({
  tournament,
  onBack,
  activities
}: {
  tournament: Tournament;
  onBack: () => void;
  activities: Activity[];
}) {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'info' | 'participants' | 'matches'>('info');
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [showBulkInviteModal, setShowBulkInviteModal] = useState(false);

  const activityName = activities.find(a => a.id === tournament.activity_id)?.name || 'Activité';

  // Sub-queries
  const { data: participants, isLoading: loadingParticipants } = useQuery({
    queryKey: ['tournament-participants', tournament.id],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTournamentParticipants(tournament.id, token);
    },
    enabled: !!token,
  });

  const { data: matches, isLoading: loadingMatches } = useQuery({
    queryKey: ['tournament-matches', tournament.id],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTournamentMatches(tournament.id, token);
    },
    enabled: !!token,
  });

  return (
    <div className="space-y-6">
      {/* Detail Header */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-5">
          <div className="space-y-1">
            <button 
              onClick={onBack}
              className="flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
            >
              <ChevronLeft size={14} className="mr-1" /> Retour à la liste
            </button>
            <h1 className="text-2xl font-bold text-gray-900 mt-2">{tournament.name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="inline-flex items-center text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                {activityName}
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className="inline-flex items-center text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full">
                Format : {tournament.format}
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${
                tournament.status === 'Inscriptions' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                tournament.status === 'En cours' ? 'bg-green-100 text-green-800 border-green-200' :
                tournament.status === 'Terminé' ? 'bg-gray-100 text-gray-800 border-gray-200' :
                'bg-red-100 text-red-800 border-red-200'
              }`}>
                {tournament.status}
              </span>
            </div>
          </div>

          {user?.role === 'admin' && (
            <div className="shrink-0 flex gap-2">
              <Button
                onClick={() => setShowBulkInviteModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-2 px-4 py-2.5 shadow-xs rounded-xl"
              >
                <Users size={16} /> Invitation Groupée
              </Button>
              <Button
                onClick={() => setShowReminderModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-2 px-4 py-2.5 shadow-xs rounded-xl"
              >
                <Bell size={16} /> Diffuser un Rappel
              </Button>
            </div>
          )}
        </div>

        {/* Workspace tabs */}
        <div className="flex border-b border-gray-200 -mb-6 mt-4">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'info' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Info size={15} className="inline mr-2" /> Informations
          </button>
          <button
            onClick={() => setActiveTab('participants')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all relative ${
              activeTab === 'participants' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Users size={15} className="inline mr-2" /> Participants
            {participants && participants.length > 0 && (
              <span className="ml-1.5 bg-indigo-100 text-indigo-800 text-xs px-1.5 py-0.2 rounded-full font-bold">
                {participants.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('matches')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all relative ${
              activeTab === 'matches' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Trophy size={15} className="inline mr-2" /> Matchs & Rencontres
            {matches && matches.length > 0 && (
              <span className="ml-1.5 bg-green-100 text-green-800 text-xs px-1.5 py-0.2 rounded-full font-bold">
                {matches.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab Content rendering */}
      {activeTab === 'info' && (
        <Card className="p-6 bg-white border border-gray-200">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 border-b pb-2 mb-3">Description</h3>
                {tournament.description ? (
                  <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{tournament.description}</p>
                ) : (
                  <p className="text-gray-400 text-sm italic">Aucune description fournie.</p>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 border-b pb-2 mb-3">Règlement du Tournoi</h3>
                {tournament.rules ? (
                  <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{tournament.rules}</p>
                ) : (
                  <p className="text-gray-400 text-sm italic">Aucun règlement spécifique rédigé.</p>
                )}
              </div>
            </div>

            <div className="space-y-6 bg-gray-50 p-5 rounded-xl border border-gray-100">
              <h3 className="text-md font-bold text-gray-900 border-b border-gray-200 pb-2">Paramètres de Planification</h3>
              
              <div className="space-y-3.5 text-sm text-gray-700">
                <div>
                  <span className="block text-xs font-semibold text-gray-400 uppercase">Fermeture inscriptions</span>
                  <span className="font-medium text-gray-900">
                    {new Date(tournament.registration_deadline).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-gray-400 uppercase">Lancement officiel</span>
                  <span className="font-medium text-gray-900">
                    {new Date(tournament.start_date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-gray-400 uppercase">Clôture estimée</span>
                  <span className="font-medium text-gray-900">
                    {new Date(tournament.end_date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </div>

                {tournament.location && (
                  <div>
                    <span className="block text-xs font-semibold text-gray-400 uppercase">Lieu de jeu</span>
                    <span className="font-medium text-gray-900 flex items-center mt-0.5">
                      <MapPin size={14} className="mr-1 text-gray-400" /> {tournament.location}
                    </span>
                  </div>
                )}

                {tournament.price_info && (
                  <div>
                    <span className="block text-xs font-semibold text-gray-400 uppercase">Tarif et Dotation</span>
                    <span className="font-medium text-gray-900 flex items-center mt-0.5">
                      <Tag size={14} className="mr-1 text-gray-400" /> {tournament.price_info}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'participants' && (
        <ParticipantsSubTab 
          tournamentId={tournament.id} 
          maxParticipants={tournament.max_participants}
          participants={participants || []}
          isLoading={loadingParticipants}
        />
      )}

      {activeTab === 'matches' && (
        <MatchesSubTab 
          tournament={tournament} 
          participants={participants || []}
          matches={matches || []}
          isLoading={loadingMatches}
        />
      )}

      {showReminderModal && (
        <TournamentsReminderModal 
          tournament={tournament}
          onClose={() => setShowReminderModal(false)}
        />
      )}
      {showBulkInviteModal && (
        <TournamentsBulkInviteModal 
          tournament={tournament}
          onClose={() => setShowBulkInviteModal(false)}
        />
      )}
    </div>
  );
}

// Subcomponent: Participants Sub-tab (CRUD)
function ParticipantsSubTab({
  tournamentId,
  maxParticipants,
  participants,
  isLoading
}: {
  tournamentId: number;
  maxParticipants: number | null;
  participants: TournamentParticipant[];
  isLoading: boolean;
}) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [guestName, setGuestName] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');

  // Fetch all members to easily register them
  const { data: members } = useQuery<any[]>({
    queryKey: ['members-all'],
    queryFn: async () => {
      if (!token) return [];
      const response = await fetch('/api/members/all', {
        headers: { 'x-auth-token': token }
      });
      if (!response.ok) throw new Error('Could not fetch members');
      return response.json();
    },
    enabled: !!token
  });

  const { mutate: handleRegister, isPending: isRegistering } = useMutation({
    mutationFn: (data: { user_id?: number | null; player_name?: string }) => {
      if (!token) throw new Error('Token absent');
      return registerParticipant({ tournamentId, user_id: data.user_id, player_name: data.player_name, token });
    },
    onSuccess: () => {
      toast.success('Participant inscrit avec succès !');
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
      setGuestName('');
      setSelectedMemberId('');
    },
    onError: (err: any) => {
      toast.error(err.message || "Une erreur s'est produite lors de l'inscription.");
    }
  });

  const { mutate: handleUnregister } = useMutation({
    mutationFn: (participantId: number) => {
      if (!token) throw new Error('Token absent');
      return unregisterParticipant({ participantId, token });
    },
    onSuccess: () => {
      toast.success('Participant retiré du tournoi.');
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Erreur de désinscription.");
    }
  });

  const onRegisterGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    handleRegister({ player_name: guestName.trim() });
  };

  const onRegisterMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    const member = members?.find(m => m.id === Number(selectedMemberId));
    if (!member) return;
    handleRegister({ 
      user_id: member.id, 
      player_name: `${member.first_name} ${member.last_name}` 
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Filter out members who are already registered
  const registeredUserIds = participants.map(p => p.user_id).filter(Boolean);
  const availableMembers = members?.filter(m => !registeredUserIds.includes(m.id)) || [];

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Registration forms */}
      <div className="lg:col-span-1 space-y-6">
        <Card className="p-5 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-md font-bold text-gray-900 border-b border-gray-100 pb-2.5 mb-4 flex items-center">
            <UserPlus size={16} className="mr-2 text-indigo-500" /> Inscrire un Adhérent
          </h3>
          <form onSubmit={onRegisterMember} className="space-y-4">
            <div>
              <Label htmlFor="member-select" className="text-xs text-gray-500">Choisir parmi les membres du club</Label>
              <select
                id="member-select"
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-950"
              >
                <option value="">-- Sélectionner un membre --</option>
                {availableMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.first_name} {m.last_name} ({m.email})
                  </option>
                ))}
              </select>
            </div>
            <Button 
              type="submit" 
              disabled={isRegistering || !selectedMemberId} 
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Inscrire le membre
            </Button>
          </form>
        </Card>

        <Card className="p-5 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-md font-bold text-gray-900 border-b border-gray-100 pb-2.5 mb-4 flex items-center">
            <UserPlus size={16} className="mr-2 text-indigo-500" /> Inscrire un Invité / Externe
          </h3>
          <form onSubmit={onRegisterGuest} className="space-y-4">
            <div>
              <Label htmlFor="guest-input" className="text-xs text-gray-500">Nom et Prénom du joueur</Label>
              <Input
                id="guest-input"
                placeholder="Ex: Jean Dupont"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <Button 
              type="submit" 
              disabled={isRegistering || !guestName.trim()} 
              className="w-full bg-gray-800 hover:bg-gray-900 text-white"
            >
              Inscrire l'invité
            </Button>
          </form>
        </Card>
      </div>

      {/* Participants List */}
      <div className="lg:col-span-2">
        <Card className="p-5 bg-white border border-gray-200 shadow-sm h-full">
          <div className="flex justify-between items-center border-b border-gray-100 pb-3 mb-4">
            <h3 className="text-md font-bold text-gray-900">Liste des inscrits</h3>
            <span className="text-sm font-semibold text-gray-500">
              {participants.length} {maxParticipants ? `/ ${maxParticipants}` : ''} joueur(s)
            </span>
          </div>

          {participants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Users size={32} className="text-gray-300 mb-2" />
              <p className="text-gray-400 text-sm">Aucun participant n'est encore inscrit.</p>
              <p className="text-xs text-gray-400 mt-1">Utilisez les formulaires à gauche pour ajouter des joueurs.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[420px] overflow-y-auto pr-2">
              {participants.map((p, idx) => (
                <div key={p.id} className="flex justify-between items-center py-3 first:pt-0 last:pb-0 group">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold text-gray-400 w-5 text-right">{idx + 1}.</span>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900">{p.player_name}</h4>
                      <p className="text-xs text-gray-400">
                        Inscrit le {new Date(p.registered_at).toLocaleDateString('fr-FR')} 
                        {p.user_id ? ' (Membre du club)' : ' (Invité)'}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:bg-red-50 hover:text-red-700 h-8 w-8 p-0"
                    onClick={() => handleUnregister(p.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// Subcomponent: Matches and Competitions Sub-tab (CRUD + Generation)
function MatchesSubTab({
  tournament,
  participants,
  matches,
  isLoading
}: {
  tournament: Tournament;
  participants: TournamentParticipant[];
  matches: TournamentMatch[];
  isLoading: boolean;
}) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [editingMatch, setEditingMatch] = useState<TournamentMatch | null>(null);
  const [score1, setScore1] = useState('');
  const [score2, setScore2] = useState('');

  // Mutations
  const { mutate: handleGenerateMatches, isPending: isGenerating } = useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Token absent');
      return generateTournamentMatches({ tournamentId: tournament.id, token });
    },
    onSuccess: () => {
      toast.success('Le calendrier des rencontres a été généré !');
      queryClient.invalidateQueries({ queryKey: ['tournament-matches', tournament.id] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'La génération a échoué.');
    }
  });

  const { mutate: handleGenerateNextRound, isPending: isGeneratingNext } = useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Token absent');
      return generateNextRound({ tournamentId: tournament.id, token });
    },
    onSuccess: () => {
      toast.success('Le tour suivant a été généré avec succès !');
      queryClient.invalidateQueries({ queryKey: ['tournament-matches', tournament.id] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Impossible d'avancer.");
    }
  });

  const { mutate: handleSaveScore, isPending: isSavingScore } = useMutation({
    mutationFn: (data: { matchId: number; s1: number; s2: number }) => {
      if (!token) throw new Error('Token absent');
      return updateMatchScore({ 
        tournamentId: tournament.id, 
        matchId: data.matchId, 
        score1: data.s1, 
        score2: data.s2, 
        status: 'Terminé', 
        token 
      });
    },
    onSuccess: () => {
      toast.success('Score enregistré !');
      queryClient.invalidateQueries({ queryKey: ['tournament-matches', tournament.id] });
      setEditingMatch(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de l\'enregistrement.');
    }
  });

  const openScoreModal = (match: TournamentMatch) => {
    setEditingMatch(match);
    setScore1(match.score1 !== null ? String(match.score1) : '');
    setScore2(match.score2 !== null ? String(match.score2) : '');
  };

  const handleScoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    const s1 = Number(score1);
    const s2 = Number(score2);
    if (isNaN(s1) || isNaN(s2) || score1 === '' || score2 === '') {
      toast.error('Veuillez entrer des scores valides.');
      return;
    }
    handleSaveScore({ matchId: editingMatch.id, s1, s2 });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Group matches by Round
  const rounds: Record<number, TournamentMatch[]> = {};
  matches.forEach(m => {
    if (!rounds[m.round]) {
      rounds[m.round] = [];
    }
    rounds[m.round].push(m);
  });

  const roundNumbers = Object.keys(rounds).map(Number).sort((a, b) => a - b);
  const latestRound = roundNumbers.length > 0 ? Math.max(...roundNumbers) : 1;
  const latestRoundMatches = rounds[latestRound] || [];
  
  // Check if latest round matches are complete
  const latestRoundComplete = latestRoundMatches.length > 0 && latestRoundMatches.every(m => m.status === 'Terminé');
  const hasMultipleWinners = latestRoundMatches.filter(m => m.winner_id).length >= 2;
  const canAdvance = tournament.format === 'Elimination directe' && latestRoundComplete && hasMultipleWinners;

  // Render Championship standings if format is Round Robin
  const isRoundRobin = tournament.format === 'Championnat (Round Robin)';

  // Calculate Standings Table (for Championship format)
  interface StandingsRow {
    player_name: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    points: number;
    scoreDiff: number;
  }

  const getStandings = (): StandingsRow[] => {
    const table: Record<string, StandingsRow> = {};
    
    // Init rows with participants
    participants.forEach(p => {
      table[p.player_name] = {
        player_name: p.player_name,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        points: 0,
        scoreDiff: 0
      };
    });

    matches.forEach(m => {
      if (m.status === 'Terminé' && m.player1_name && m.player2_name) {
        // Ensure player 1 has a row
        if (!table[m.player1_name]) {
          table[m.player1_name] = { player_name: m.player1_name, played: 0, won: 0, drawn: 0, lost: 0, points: 0, scoreDiff: 0 };
        }
        // Ensure player 2 has a row
        if (!table[m.player2_name]) {
          table[m.player2_name] = { player_name: m.player2_name, played: 0, won: 0, lost: 0, drawn: 0, points: 0, scoreDiff: 0 };
        }

        const row1 = table[m.player1_name];
        const row2 = table[m.player2_name];
        
        row1.played += 1;
        row2.played += 1;

        const s1 = m.score1 || 0;
        const s2 = m.score2 || 0;

        row1.scoreDiff += (s1 - s2);
        row2.scoreDiff += (s2 - s1);

        if (s1 > s2) {
          row1.won += 1;
          row1.points += 3; // 3 pts for a win
          row2.lost += 1;
        } else if (s2 > s1) {
          row2.won += 1;
          row2.points += 3;
          row1.lost += 1;
        } else {
          row1.drawn += 1;
          row2.drawn += 1;
          row1.points += 1; // 1 pt for draw
          row2.points += 1;
        }
      }
    });

    return Object.values(table).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.scoreDiff - a.scoreDiff;
    });
  };

  const standings = isRoundRobin ? getStandings() : [];

  return (
    <div className="space-y-6">
      {/* Top action block */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-md font-bold text-gray-900 flex items-center">
            <Sparkles size={16} className="text-yellow-500 mr-2 animate-pulse" /> Phase Active du Tournoi
          </h3>
          <p className="text-xs text-gray-500">
            {matches.length === 0 
              ? 'Prêt à générer les affrontements à partir de la liste des participants.' 
              : `Calendrier actif avec ${matches.length} match(s) planifiés sur ${roundNumbers.length} round(s).`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {matches.length === 0 ? (
            <Button
              onClick={() => handleGenerateMatches()}
              disabled={isGenerating || participants.length < 2}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play size={14} className="mr-2" /> Générer le Tableau de Matchs
            </Button>
          ) : (
            <>
              {canAdvance && (
                <Button
                  onClick={() => handleGenerateNextRound()}
                  disabled={isGeneratingNext}
                  className="bg-green-600 hover:bg-green-700 text-white animate-bounce"
                >
                  <ChevronRight size={14} className="mr-2" /> Générer le Tour Suivant (Round {latestRound + 1})
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm('Attention, cela supprimera tous les scores et matchs actuels du tournoi.')) {
                    handleGenerateMatches();
                  }
                }}
                disabled={isGenerating}
                className="text-gray-600 border-gray-300 hover:bg-gray-50"
              >
                <RotateCcw size={14} className="mr-2" /> Régénérer / Réinitialiser
              </Button>
            </>
          )}
        </div>
      </div>

      {matches.length === 0 ? (
        <Card className="p-12 text-center border border-dashed border-gray-300">
          <Trophy size={40} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500 font-medium text-sm">Les rencontres ne sont pas encore programmées.</p>
          <p className="text-xs text-gray-400 mt-1">
            {participants.length < 2 
              ? "Veuillez d'abord inscrire au moins 2 participants dans l'onglet précédent." 
              : "Cliquez sur 'Générer le Tableau de Matchs' ci-dessus pour lancer la planification."}
          </p>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Matches List (Left & Middle Column) */}
          <div className="lg:col-span-2 space-y-8">
            {roundNumbers.map(roundNum => {
              const roundMatches = rounds[roundNum];
              return (
                <div key={roundNum} className="space-y-3">
                  <h4 className="text-sm font-bold text-gray-800 bg-gray-100 px-3 py-1.5 rounded-md flex justify-between items-center">
                    <span>Round {roundNum}</span>
                    <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">
                      {roundMatches.filter(m => m.status === 'Terminé').length} / {roundMatches.length} Terminés
                    </span>
                  </h4>
                  
                  <div className="grid sm:grid-cols-2 gap-4">
                    {roundMatches.map(match => {
                      const isFinished = match.status === 'Terminé';
                      const p1Won = isFinished && match.winner_id === match.player1_id;
                      const p2Won = isFinished && match.winner_id === match.player2_id;
                      const hasBye = match.player2_name === 'BYE (Exempté)' || !match.player2_id && isFinished;

                      return (
                        <Card 
                          key={match.id} 
                          className={`p-4 border transition-all duration-200 hover:shadow-md bg-white ${
                            isFinished ? 'border-gray-200 bg-gray-50/50' : 'border-indigo-200/60 ring-1 ring-indigo-50/50'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs text-gray-400 mb-2 border-b border-gray-100 pb-1.5">
                            <span>Match n°{match.match_index}</span>
                            <span className={`font-semibold ${
                              isFinished ? 'text-gray-500' : 'text-indigo-600'
                            }`}>
                              {match.status}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {/* Player 1 Row */}
                            <div className="flex justify-between items-center">
                              <span className={`text-sm font-medium ${
                                p1Won ? 'text-green-700 font-bold' : isFinished ? 'text-gray-500 line-through decoration-1' : 'text-gray-800'
                              } flex items-center`}>
                                {p1Won && <Check size={14} className="mr-1 text-green-600 shrink-0" />}
                                {match.player1_name || 'En attente...'}
                              </span>
                              <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded ${
                                p1Won ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                              }`}>
                                {match.score1 !== null ? match.score1 : '-'}
                              </span>
                            </div>

                            {/* Player 2 Row */}
                            <div className="flex justify-between items-center">
                              <span className={`text-sm font-medium ${
                                p2Won ? 'text-green-700 font-bold' : isFinished && !hasBye ? 'text-gray-500 line-through decoration-1' : 'text-gray-800'
                              } flex items-center`}>
                                {p2Won && <Check size={14} className="mr-1 text-green-600 shrink-0" />}
                                {match.player2_name || 'En attente...'}
                              </span>
                              <span className={`text-sm font-mono font-bold px-2 py-0.5 rounded ${
                                p2Won ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                              }`}>
                                {match.score2 !== null ? match.score2 : '-'}
                              </span>
                            </div>
                          </div>

                          {!hasBye && (
                            <div className="mt-3.5 pt-2 border-t border-gray-100 flex justify-end">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openScoreModal(match)}
                                className="text-xs text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 px-2.5 h-7 flex items-center"
                              >
                                <Pencil size={11} className="mr-1" /> {isFinished ? 'Éditer score' : 'Enregistrer score'}
                              </Button>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Leaderboard/Standings Column (Right Column) */}
          <div className="lg:col-span-1">
            {isRoundRobin ? (
              <Card className="p-5 bg-white border border-gray-200 shadow-sm sticky top-6">
                <h3 className="text-md font-bold text-gray-900 border-b border-gray-100 pb-3 mb-4 flex items-center">
                  <Trophy size={16} className="text-yellow-500 mr-2" /> Classement Championnat
                </h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-400 font-semibold uppercase tracking-wider">
                        <th className="pb-2">Pos</th>
                        <th className="pb-2">Joueur</th>
                        <th className="pb-2 text-center">J</th>
                        <th className="pb-2 text-center">Pts</th>
                        <th className="pb-2 text-center">Diff</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {standings.map((row, index) => (
                        <tr key={index} className="hover:bg-gray-50 transition">
                          <td className="py-2.5 font-bold text-gray-500">{index + 1}</td>
                          <td className="py-2.5 font-semibold text-gray-900 truncate max-w-[120px]">
                            {row.player_name}
                          </td>
                          <td className="py-2.5 text-center font-medium">{row.played}</td>
                          <td className="py-2.5 text-center font-extrabold text-indigo-600 bg-indigo-50 rounded px-1">{row.points}</td>
                          <td className="py-2.5 text-center font-semibold font-mono text-gray-500">
                            {row.scoreDiff > 0 ? `+${row.scoreDiff}` : row.scoreDiff}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <Card className="p-5 bg-white border border-gray-200 shadow-sm sticky top-6">
                <h3 className="text-md font-bold text-gray-900 border-b border-gray-100 pb-3 mb-3 flex items-center">
                  <BookOpen size={16} className="text-indigo-500 mr-2" /> Guide d'Élimination Directe
                </h3>
                <div className="text-xs text-gray-600 space-y-3 leading-relaxed">
                  <p>
                    <strong>Fonctionnement :</strong>
                    <br />
                    Les joueurs s'affrontent lors de duels éliminatoires à chaque Round.
                  </p>
                  <p>
                    <strong>Match Exempté (BYE) :</strong>
                    <br />
                    Si le nombre de participants est impair, un joueur désigné aléatoirement reçoit un "BYE" et se qualifie d'office pour le round suivant sans jouer.
                  </p>
                  <p>
                    <strong>Changement de Round :</strong>
                    <br />
                    Une fois que toutes les rencontres du round en cours sont terminées, cliquez sur le bouton vert 
                    <strong>"Générer le Tour Suivant"</strong> pour appairer les vainqueurs du tour précédent et lancer le round suivant.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Popover / Overlay Modal to record match scores */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <Card className="p-6 bg-white border border-gray-200 shadow-xl max-w-sm w-full space-y-5 animate-in fade-in zoom-in duration-150">
            <div>
              <h3 className="text-base font-bold text-gray-900">Enregistrer les scores</h3>
              <p className="text-xs text-gray-500 mt-1">Match n°{editingMatch.match_index} • Round {editingMatch.round}</p>
            </div>

            <form onSubmit={handleScoreSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700 truncate block">
                    {editingMatch.player1_name || 'Joueur 1'}
                  </Label>
                  <Input 
                    type="number" 
                    min="0" 
                    value={score1} 
                    onChange={(e) => setScore1(e.target.value)}
                    required
                    placeholder="Score"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-gray-700 truncate block">
                    {editingMatch.player2_name || 'Joueur 2'}
                  </Label>
                  <Input 
                    type="number" 
                    min="0" 
                    value={score2} 
                    onChange={(e) => setScore2(e.target.value)}
                    required
                    placeholder="Score"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 justify-end pt-3 border-t border-gray-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => setEditingMatch(null)}
                >
                  Annuler
                </Button>
                <Button 
                  type="submit" 
                  size="sm"
                  disabled={isSavingScore}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isSavingScore ? 'Enregistrement...' : 'Valider'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
