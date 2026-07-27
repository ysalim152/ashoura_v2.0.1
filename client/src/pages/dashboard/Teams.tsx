import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { 
  Loader, 
  Plus, 
  Trash2, 
  Pencil, 
  Users2, 
  Search, 
  Filter, 
  Download, 
  Calendar, 
  User, 
  ShieldAlert, 
  Copy, 
  X, 
  Compass, 
  TrendingUp, 
  CheckCircle2, 
  Layers 
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTeams, createTeam, deleteTeam, updateTeam, Team, NewTeamData } from './teamApi';
import { getAllMembers } from './memberApi';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { value: 'U7', label: 'U7 (Mains douces)' },
  { value: 'U9', label: 'U9 (Poussins)' },
  { value: 'U11', label: 'U11 (Benjamins)' },
  { value: 'U13', label: 'U13 (Minimes)' },
  { value: 'U15', label: 'U15 (Cadets)' },
  { value: 'U17', label: 'U17 (Juniors)' },
  { value: 'Senior', label: 'Séniors' },
  { value: 'Vétérans', label: 'Vétérans' },
  { value: 'Loisir', label: 'Loisir / Détente' }
];

const GENDERS = [
  { value: 'Masculin', label: 'Masculin', colorClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'Féminin', label: 'Féminin', colorClass: 'bg-pink-50 text-pink-700 border-pink-200' },
  { value: 'Mixte', label: 'Mixte', colorClass: 'bg-purple-50 text-purple-700 border-purple-200' }
];

const DIVISIONS = [
  { value: 'Départemental', label: 'Départemental' },
  { value: 'Régional', label: 'Régional' },
  { value: 'National', label: 'National' },
  { value: 'Honneur', label: 'Division d\'Honneur' },
  { value: 'Loisir', label: 'Loisir' }
];

interface TeamFormProps {
  onCancel: () => void;
  isPending: boolean;
  onSubmit: (data: NewTeamData) => void;
  initialData?: Team | null;
  coachesList: { id: number; name: string }[];
}

const TeamForm = ({ onCancel, isPending, onSubmit, initialData, coachesList }: TeamFormProps) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Senior',
    gender: 'Mixte',
    division: 'Départemental',
    coach_name: '',
    schedule: '',
    max_members: '20'
  });

  const [useCustomCoach, setUseCustomCoach] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        description: initialData.description || '',
        category: initialData.category || 'Senior',
        gender: initialData.gender || 'Mixte',
        division: initialData.division || 'Départemental',
        coach_name: initialData.coach_name || '',
        schedule: initialData.schedule || '',
        max_members: initialData.max_members ? String(initialData.max_members) : '20'
      });
      
      // Determine if coach name is custom or in the preloaded coaches list
      if (initialData.coach_name) {
        const match = coachesList.some(c => c.name === initialData.coach_name);
        setUseCustomCoach(!match);
      }
    }
  }, [initialData, coachesList]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Le nom de l\'équipe est requis.');
      return;
    }
    onSubmit({
      name: formData.name,
      description: formData.description || null,
      category: formData.category,
      gender: formData.gender,
      division: formData.division,
      coach_name: formData.coach_name || null,
      schedule: formData.schedule || null,
      max_members: formData.max_members ? Number(formData.max_members) : null
    });
  };

  return (
    <Card className="p-6 mb-6 border-blue-100 bg-blue-50/5 shadow-sm relative overflow-hidden">
      <div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          {initialData ? (
            <>
              <Pencil className="w-5 h-5 text-blue-600" />
              Modifier l'équipe : <span className="text-blue-600 font-extrabold">{initialData.name}</span>
            </>
          ) : (
            <>
              <Plus className="w-5 h-5 text-blue-600" />
              Créer une nouvelle équipe sportive
            </>
          )}
        </h2>
        <Button variant="ghost" size="icon" onClick={onCancel} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Nom de l'équipe *</Label>
            <Input 
              id="name" 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              required 
              placeholder="Ex: Séniors Masculins 1, U13 Féminines"
            />
          </div>
          <div>
            <Label htmlFor="category">Catégorie d'âge</Label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="gender">Genre / Public</Label>
            <select
              id="gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="Masculin">Masculin</option>
              <option value="Féminin">Féminin</option>
              <option value="Mixte">Mixte</option>
            </select>
          </div>
          <div>
            <Label htmlFor="division">Niveau / Division</Label>
            <select
              id="division"
              name="division"
              value={formData.division}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {DIVISIONS.map(div => (
                <option key={div.value} value={div.value}>{div.label}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="max_members">Effectif maximum conseillé</Label>
            <Input 
              id="max_members" 
              name="max_members" 
              type="number" 
              min="1" 
              max="100" 
              value={formData.max_members} 
              onChange={handleChange}
              placeholder="Ex: 15, 20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <Label htmlFor="coach_name">Entraîneur principal</Label>
              <button
                type="button"
                onClick={() => setUseCustomCoach(!useCustomCoach)}
                className="text-xs text-blue-600 hover:underline font-semibold"
              >
                {useCustomCoach ? "Choisir parmi les membres" : "Saisir un nom personnalisé"}
              </button>
            </div>
            {useCustomCoach ? (
              <Input
                id="coach_name"
                name="coach_name"
                value={formData.coach_name}
                onChange={handleChange}
                placeholder="Ex: Mme. Sarah Bernard"
              />
            ) : (
              <select
                id="coach_name"
                name="coach_name"
                value={formData.coach_name}
                onChange={handleChange}
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
              >
                <option value="">-- Aucun entraîneur sélectionné --</option>
                {coachesList.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            )}
          </div>
          <div>
            <Label htmlFor="schedule">Créneau(x) d'entraînement</Label>
            <Input 
              id="schedule" 
              name="schedule" 
              value={formData.schedule} 
              onChange={handleChange} 
              placeholder="Ex: Lundi 18:00-19:30 & Jeudi 19:00-20:30"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="description">Notes et description complémentaires</Label>
          <textarea 
            id="description" 
            name="description" 
            value={formData.description} 
            onChange={handleChange} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white" 
            placeholder="Écrivez les informations additionnelles sur l'équipe (Objectifs de l'année, gymnase de repli, etc.)"
            rows={3} 
          />
        </div>

        <div className="flex gap-3 pt-2 justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="submit" disabled={isPending} className="bg-blue-600 hover:bg-blue-700">
            {isPending ? 'Enregistrement...' : (initialData ? 'Enregistrer les modifications' : 'Créer l\'équipe')}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export interface TeamsProps {
  hideHeader?: boolean;
}

export function Teams({ hideHeader = false }: TeamsProps) {
  const { token, user: currentUser } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [teamToEdit, setTeamToEdit] = useState<Team | null>(null);
  const [teamToDelete, setTeamToDelete] = useState<Team | null>(null);
  
  // Filtering & Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [divisionFilter, setDivisionFilter] = useState('all');

  const queryClient = useQueryClient();

  // Query to get registered members to extract coaches
  const { data: members } = useQuery({
    queryKey: ['coaches-for-assignment'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllMembers(token);
    },
    enabled: !!token
  });

  const coachesList = (members || [])
    .filter(m => m.role === 'coach' || m.role === 'admin')
    .map(m => ({ id: m.id, name: `${m.first_name} ${m.last_name}` }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const { data: teams, isLoading: loading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getTeams(token);
    },
    enabled: !!token,
  });

  const { mutate: handleCreate, isPending: isCreating } = useMutation({
    mutationFn: (newTeam: NewTeamData) => {
      if (!token) throw new Error('Jeton d\'authentification manquant.');
      return createTeam({ teamData: newTeam, token });
    },
    onSuccess: () => {
      toast.success('Équipe créée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la création.');
    },
  });

  const { mutate: handleUpdate, isPending: isUpdating } = useMutation({
    mutationFn: (data: NewTeamData) => {
      if (!token || !teamToEdit) throw new Error('Une erreur est survenue.');
      return updateTeam({ teamId: teamToEdit.id, teamData: data, token });
    },
    onSuccess: () => {
      toast.success('Équipe mise à jour avec succès !');
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setShowForm(false);
      setTeamToEdit(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la mise à jour.');
    },
  });

  const { mutate: handleDelete, isPending: isDeleting } = useMutation({
    mutationFn: (teamId: number) => {
      if (!token) throw new Error('Jeton d\'authentification manquant.');
      return deleteTeam({ teamId, token });
    },
    onSuccess: () => {
      toast.success('Équipe supprimée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setTeamToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la suppression.');
    },
  });

  const onSubmit = (data: NewTeamData) => {
    if (teamToEdit) {
      handleUpdate(data);
    } else {
      handleCreate(data);
    }
  };

  // Duplicate a team configuration
  const handleDuplicate = (team: Team) => {
    if (currentUser?.role !== 'admin') {
      toast.error("Seuls les administrateurs peuvent dupliquer des équipes.");
      return;
    }
    const duplicatedData: NewTeamData = {
      name: `${team.name} (Copie)`,
      description: team.description,
      category: team.category || 'Senior',
      gender: team.gender || 'Mixte',
      division: team.division || 'Départemental',
      coach_name: team.coach_name,
      schedule: team.schedule,
      max_members: team.max_members
    };
    handleCreate(duplicatedData);
    toast.success(`Duplication de l'équipe : ${team.name}`);
  };

  // CSV Export for teams
  const handleExportCSV = () => {
    if (!teams || teams.length === 0) {
      toast.error("Aucune donnée à exporter.");
      return;
    }

    try {
      const headers = ['Nom', 'Catégorie', 'Genre', 'Niveau/Division', 'Entraîneur', 'Créneaux horaires', 'Effectif Max', 'Description'];
      const rows = filteredTeams.map(t => [
        t.name,
        t.category || 'Non renseignée',
        t.gender || 'Mixte',
        t.division || 'Départemental',
        t.coach_name || 'Aucun',
        t.schedule || 'Non programmé',
        t.max_members || 'Non limité',
        t.description || ''
      ]);

      const csvContent = [headers, ...rows]
        .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
        .join("\n");

      const blob = new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `ash_equipes_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Équipes exportées en CSV avec succès !');
    } catch (err) {
      toast.error('Échec de l\'exportation CSV.');
    }
  };

  // Filter and search logic
  const filteredTeams = (teams || []).filter((team: Team) => {
    const matchesSearch = 
      team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (team.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (team.coach_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || team.category === categoryFilter;
    const matchesGender = genderFilter === 'all' || team.gender === genderFilter;
    const matchesDivision = divisionFilter === 'all' || team.division === divisionFilter;

    return matchesSearch && matchesCategory && matchesGender && matchesDivision;
  });

  // KPI calculations
  const totalTeams = teams?.length || 0;
  const coachedTeams = teams?.filter(t => !!t.coach_name).length || 0;
  const coachRate = totalTeams > 0 ? Math.round((coachedTeams / totalTeams) * 100) : 0;
  
  const totalCapacity = teams?.reduce((acc, t) => acc + (t.max_members || 0), 0) || 0;
  
  const mascCount = teams?.filter(t => t.gender === 'Masculin').length || 0;
  const femCount = teams?.filter(t => t.gender === 'Féminin').length || 0;
  const mixCount = teams?.filter(t => t.gender === 'Mixte').length || 0;

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-24 space-y-4">
        <Loader className="animate-spin w-10 h-10 text-blue-600" />
        <p className="text-gray-500 text-sm">Chargement du module de gestion des équipes...</p>
      </div>
    );
  }

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-2">
              <Users2 className="w-8 h-8 text-blue-600" />
              Gestion des Équipes
            </h1>
            <p className="text-gray-500 mt-1">
              Définissez les divisions, catégories, créneaux d'entraînements et affectations des coachs du club.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleExportCSV} variant="outline" className="shadow-sm">
              <Download size={15} className="mr-2" />
              Exporter CSV
            </Button>
            {isAdmin && !showForm && (
              <Button onClick={() => {
                setTeamToEdit(null);
                setShowForm(true);
              }} className="bg-blue-600 hover:bg-blue-700 shadow-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Nouvelle équipe
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex justify-end gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="shadow-sm">
            <Download size={15} className="mr-2" />
            Exporter CSV
          </Button>
          {isAdmin && !showForm && (
            <Button onClick={() => {
              setTeamToEdit(null);
              setShowForm(true);
            }} className="bg-blue-600 hover:bg-blue-700 shadow-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Nouvelle équipe
            </Button>
          )}
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-blue-600 flex items-center justify-between shadow-sm bg-white">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Équipes</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalTeams}</h3>
          </div>
          <Users2 className="w-8 h-8 text-blue-500/10" />
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-500 flex items-center justify-between shadow-sm bg-white">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Taux d'Encadrement</p>
            <div className="flex items-baseline gap-1.5">
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{coachRate}%</h3>
              <span className="text-xs text-gray-400">({coachedTeams} eq.)</span>
            </div>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500/10" />
        </Card>

        <Card className="p-4 border-l-4 border-l-amber-500 flex items-center justify-between shadow-sm bg-white">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Capacité d'Accueil</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalCapacity || "N/A"} <span className="text-sm font-medium text-gray-400">places</span></h3>
          </div>
          <TrendingUp className="w-8 h-8 text-amber-500/10" />
        </Card>

        <Card className="p-4 border-l-4 border-l-purple-600 flex items-center justify-between shadow-sm bg-white">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Répartition Sexe</p>
            <div className="text-xs font-medium text-gray-700 mt-1 space-y-0.5">
              <div>Masculins : <span className="font-semibold text-blue-600">{mascCount}</span></div>
              <div>Féminines : <span className="font-semibold text-pink-600">{femCount}</span></div>
              <div>Mixtes : <span className="font-semibold text-purple-600">{mixCount}</span></div>
            </div>
          </div>
          <Compass className="w-8 h-8 text-purple-500/10" />
        </Card>
      </div>

      {/* Team Create/Edit Form */}
      {showForm && (
        <TeamForm
          onCancel={() => {
            setShowForm(false);
            setTeamToEdit(null);
          }}
          isPending={isCreating || isUpdating}
          onSubmit={onSubmit}
          initialData={teamToEdit}
          coachesList={coachesList}
        />
      )}

      {/* Filter and Search toolbar */}
      <Card className="p-4 shadow-sm border border-gray-100 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          <div className="relative md:col-span-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 h-10"
              placeholder="Rechercher nom, coach..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium text-gray-700"
            >
              <option value="all">Toutes les catégories</option>
              {CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="w-full h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium text-gray-700"
            >
              <option value="all">Tous les genres</option>
              <option value="Masculin">Masculin</option>
              <option value="Féminin">Féminin</option>
              <option value="Mixte">Mixte</option>
            </select>
          </div>

          <div>
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="w-full h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium text-gray-700"
            >
              <option value="all">Tous les niveaux</option>
              {DIVISIONS.map(d => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Teams Grid List */}
      {filteredTeams.length === 0 ? (
        <Card className="p-16 text-center shadow-sm border border-gray-100 bg-white">
          <Users2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-800">Aucune équipe correspondante</h3>
          <p className="text-gray-500 max-w-md mx-auto mt-1 text-sm">
            Ajustez vos filtres ou lancez une autre recherche pour trouver une équipe spécifique.
          </p>
          <div className="flex gap-2 justify-center mt-6">
            <Button variant="outline" onClick={() => {
              setSearchTerm('');
              setCategoryFilter('all');
              setGenderFilter('all');
              setDivisionFilter('all');
            }}>
              Réinitialiser les filtres
            </Button>
            {isAdmin && (
              <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
                Créer une équipe
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTeams.map((team: Team) => {
            const genderInfo = GENDERS.find(g => g.value === team.gender) || { value: 'Mixte', colorClass: 'bg-gray-100 text-gray-700 border-gray-200' };
            const categoryLabel = CATEGORIES.find(c => c.value === team.category)?.label || team.category || 'Non spécifiée';

            return (
              <Card key={team.id} className="p-6 flex flex-col justify-between hover:shadow-md transition-all duration-200 border border-gray-100 bg-white relative overflow-hidden group">
                {/* Visual side-marker color for the card depending on the gender */}
                <div className={`absolute top-0 left-0 bottom-0 w-1 ${
                  team.gender === 'Masculin' ? 'bg-blue-500' : team.gender === 'Féminin' ? 'bg-pink-500' : 'bg-purple-500'
                }`} />

                <div className="space-y-4 pl-1">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-extrabold text-xl text-gray-900 group-hover:text-blue-600 transition-colors">
                        {team.name}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${genderInfo.colorClass}`}>
                          {team.gender || 'Mixte'}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                          {team.category || 'Senior'}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          {team.division || 'Départemental'}
                        </span>
                      </div>
                    </div>
                    
                    {isAdmin && (
                      <div className="flex gap-1 bg-gray-50 rounded-lg p-0.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity border border-gray-100">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setTeamToEdit(team);
                            setShowForm(true);
                          }}
                          className="h-8 w-8 text-gray-500 hover:text-blue-600 rounded-md"
                          title="Modifier"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDuplicate(team)}
                          className="h-8 w-8 text-gray-500 hover:text-emerald-600 rounded-md"
                          title="Dupliquer"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setTeamToDelete(team)}
                          className="h-8 w-8 text-gray-500 hover:text-red-600 rounded-md"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Schedule, coach & details */}
                  <div className="space-y-2 pt-2 border-t border-gray-50 text-sm">
                    <div className="flex items-center gap-2 text-gray-700">
                      <User className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="font-semibold">Entraîneur :</span>
                      <span className={team.coach_name ? "text-gray-900 font-medium" : "text-gray-400 italic"}>
                        {team.coach_name || "Non affecté"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-700">
                      <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="font-semibold">Créneau(x) :</span>
                      <span className={team.schedule ? "text-gray-900 font-medium text-xs" : "text-gray-400 italic"}>
                        {team.schedule || "Non programmé"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-700">
                      <Layers className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="font-semibold">Effectif Max :</span>
                      <span className="text-gray-900 font-medium">
                        {team.max_members ? `${team.max_members} joueurs` : "Illimité"}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-600 text-sm leading-relaxed pt-1 line-clamp-3 bg-gray-50/50 p-2.5 rounded border border-gray-50">
                    {team.description || "Aucune description fournie pour cette équipe."}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Team deletion modal */}
      {teamToDelete && (
        <ConfirmationDialog
          title="Supprimer l'équipe"
          message={`Êtes-vous sûr de vouloir supprimer définitivement l'équipe "${teamToDelete.name}" ? Tous les créneaux d'entraînement associés seront également archivés.`}
          onConfirm={() => handleDelete(teamToDelete.id)}
          onCancel={() => setTeamToDelete(null)}
          isPending={isDeleting}
        />
      )}
    </div>
  );
}
