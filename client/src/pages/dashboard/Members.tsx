import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { 
  Loader, 
  ArrowUpDown, 
  Download, 
  Trash2, 
  Pencil, 
  Plus, 
  Search, 
  UserPlus, 
  Shield, 
  Users, 
  Mail, 
  Calendar,
  X,
  CheckCircle,
  Filter
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getMembers, 
  getAllMembers, 
  createMember, 
  updateMember, 
  deleteMember, 
  Member, 
  PaginatedMembersResponse 
} from './memberApi';
import Papa from 'papaparse';
import toast from 'react-hot-toast';

type SortConfig = {
  key: 'last_name' | 'email' | 'created_at';
  direction: 'asc' | 'desc';
};

const ROLES = [
  { value: 'member', label: 'Adhérent', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' },
  { value: 'coach', label: 'Éducateur (Coach)', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'admin', label: 'Administrateur', badgeClass: 'bg-blue-100 text-blue-800 border-blue-200' }
];

const ConfirmationDialog = ({ 
  title, 
  message, 
  onConfirm, 
  onCancel, 
  isPending 
}: { 
  title: string; 
  message: string; 
  onConfirm: () => void; 
  onCancel: () => void; 
  isPending: boolean; 
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 animate-fade-in">
      <Card className="p-6 w-full max-w-md shadow-2xl border border-gray-100">
        <h2 className="text-xl font-bold mb-2 text-gray-900">{title}</h2>
        <p className="text-gray-600 mb-6 text-sm leading-relaxed">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            Annuler
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Suppression...' : 'Supprimer'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

interface MemberFormProps {
  onCancel: () => void;
  isPending: boolean;
  onSubmit: (data: any) => void;
  initialData?: Member | null;
}

const MemberForm = ({ onCancel, isPending, onSubmit, initialData }: MemberFormProps) => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'member'
  });

  const isEditMode = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        first_name: initialData.first_name,
        last_name: initialData.last_name,
        email: initialData.email,
        password: '', // Leave empty on edit
        role: initialData.role
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditMode && !formData.password) {
      toast.error('Le mot de passe est obligatoire pour un nouveau membre.');
      return;
    }
    onSubmit(formData);
  };

  return (
    <Card className="p-6 mb-6 border-blue-100 bg-blue-50/10 shadow-sm relative overflow-hidden">
      <div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          {isEditMode ? (
            <>
              <Pencil className="w-5 h-5 text-blue-600" />
              Modifier les informations du membre
            </>
          ) : (
            <>
              <UserPlus className="w-5 h-5 text-blue-600" />
              Ajouter un nouveau membre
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
            <Label htmlFor="first_name">Prénom</Label>
            <Input 
              id="first_name" 
              name="first_name" 
              value={formData.first_name} 
              onChange={handleChange} 
              required 
              placeholder="Ex: Jean"
            />
          </div>
          <div>
            <Label htmlFor="last_name">Nom de famille</Label>
            <Input 
              id="last_name" 
              name="last_name" 
              value={formData.last_name} 
              onChange={handleChange} 
              required 
              placeholder="Ex: Dupont"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="email">Adresse Email</Label>
            <Input 
              id="email" 
              type="email" 
              name="email" 
              value={formData.email} 
              onChange={handleChange} 
              required 
              placeholder="Ex: jean.dupont@email.com"
            />
          </div>
          <div>
            <Label htmlFor="role">Rôle assigné</Label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {ROLES.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        {!isEditMode && (
          <div>
            <Label htmlFor="password">Mot de passe temporaire</Label>
            <Input 
              id="password" 
              type="password" 
              name="password" 
              value={formData.password} 
              onChange={handleChange} 
              required={!isEditMode}
              placeholder="Définissez un mot de passe de connexion initial"
            />
            <p className="text-xs text-gray-400 mt-1">Ce mot de passe permettra au membre de se connecter pour la première fois.</p>
          </div>
        )}

        <div className="flex gap-3 pt-2 justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="submit" disabled={isPending} className="bg-blue-600 hover:bg-blue-700">
            {isPending ? 'Enregistrement...' : (isEditMode ? 'Enregistrer les modifications' : 'Créer le membre')}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export interface MembersProps {
  hideHeader?: boolean;
}

export function Members({ hideHeader = false }: MembersProps) {
  const { user: currentUser, token } = useAuth();
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'created_at', direction: 'desc' });
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [memberToEdit, setMemberToEdit] = useState<Member | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Debounce search input
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPage(1); // Reset to first page on new search
    }, 400);

    return () => clearTimeout(timerId);
  }, [searchTerm]);

  // Query for all members to compute detailed KPI statistics
  const { data: allMembers, isLoading: isLoadingStats } = useQuery({
    queryKey: ['all-members-stats'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getAllMembers(token);
    },
    enabled: !!token,
  });

  // Main paginated query
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['members', page, debouncedSearchTerm, sortConfig, roleFilter],
    queryFn: async () => {
      if (!token) return Promise.resolve({ members: [], totalPages: 0, currentPage: 1 });
      // Fetch members through paginated API
      const response = await getMembers(token, page, 10, debouncedSearchTerm, sortConfig.key, sortConfig.direction);
      
      // If client-side role filter is set, we can filter them locally since backend role filtering might be limited, 
      // or we can handle it beautifully.
      if (roleFilter !== 'all') {
        const filtered = response.members.filter(m => m.role === roleFilter);
        return {
          ...response,
          members: filtered,
          // note: simple client-side page adjustment if filtered results are fewer
        };
      }
      return response;
    },
    enabled: !!token,
    placeholderData: (previousData) => previousData,
  });

  // Mutation to create a member manually
  const { mutate: handleCreateMember, isPending: isCreating } = useMutation({
    mutationFn: (newMemberData: any) => {
      if (!token) throw new Error("Non authentifié");
      return createMember({ memberData: newMemberData, token });
    },
    onSuccess: () => {
      toast.success("Membre créé avec succès !");
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['all-members-stats'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Échec de la création du membre.");
    }
  });

  // Mutation to update a member profile details
  const { mutate: handleUpdateMember, isPending: isUpdating } = useMutation({
    mutationFn: (updatedData: any) => {
      if (!token || !memberToEdit) throw new Error("Données manquantes");
      return updateMember({ 
        memberId: memberToEdit.id, 
        memberData: {
          email: updatedData.email,
          first_name: updatedData.first_name,
          last_name: updatedData.last_name,
          role: updatedData.role
        }, 
        token 
      });
    },
    onSuccess: () => {
      toast.success("Informations mises à jour avec succès !");
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['all-members-stats'] });
      setMemberToEdit(null);
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Échec de la mise à jour.");
    }
  });

  // Mutation to delete a member
  const { mutate: handleDeleteMember, isPending: isDeletingMember } = useMutation({
    mutationFn: (memberId: number) => {
      if (!token) throw new Error("Non authentifié");
      return deleteMember({ memberId, token });
    },
    onSuccess: () => {
      toast.success("Membre supprimé avec succès !");
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['all-members-stats'] });
      setMemberToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || "Échec de la suppression.");
    },
  });

  const handleSort = (key: SortConfig['key']) => {
    setSortConfig(prevConfig => {
      if (prevConfig.key === key && prevConfig.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const handleExport = async () => {
    if (!token) {
      toast.error("Vous n'êtes pas authentifié.");
      return;
    }
    setIsExporting(true);
    const exportToastId = toast.loading('Préparation de l\'exportation...');

    try {
      const allMembersData = await getAllMembers(token);
      const dataToExport = allMembersData.map(member => ({
        'Prénom': member.first_name,
        'Nom': member.last_name,
        'Email': member.email,
        'Rôle': member.role === 'admin' ? 'Administrateur' : member.role === 'coach' ? 'Éducateur' : 'Adhérent',
        'Date d\'inscription': new Date(member.created_at).toLocaleDateString(),
      }));

      const csv = Papa.unparse(dataToExport);
      const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `ash_membres_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.dismiss(exportToastId);
      toast.success('Fichier CSV exporté avec succès !');
    } catch (error) {
      toast.dismiss(exportToastId);
      toast.error('Échec de l\'exportation.');
    } finally {
      setIsExporting(false);
    }
  };

  const onSubmit = (formData: any) => {
    if (memberToEdit) {
      handleUpdateMember(formData);
    } else {
      handleCreateMember(formData);
    }
  };

  const SortableHeader = ({ columnKey, title }: { columnKey: SortConfig['key']; title: string }) => (
    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
      <button className="flex items-center gap-1.5 hover:text-gray-900 transition-colors" onClick={() => handleSort(columnKey)}>
        {title}
        <ArrowUpDown size={13} className={sortConfig.key === columnKey ? 'text-gray-900' : 'text-gray-400'} />
      </button>
    </th>
  );

  // Statistics Calculation
  const totalCount = allMembers?.length || 0;
  const adminCount = allMembers?.filter(m => m.role === 'admin').length || 0;
  const coachCount = allMembers?.filter(m => m.role === 'coach').length || 0;
  const memberCount = allMembers?.filter(m => m.role === 'member').length || 0;

  const membersList = data?.members || [];
  const totalPages = data?.totalPages || 1;

  const getRoleBadge = (role: string) => {
    const roleInfo = ROLES.find(r => r.value === role) || { label: role, badgeClass: 'bg-gray-100 text-gray-800' };
    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${roleInfo.badgeClass}`}>
        {roleInfo.label}
      </span>
    );
  };

  if (isLoading && page === 1) {
    return (
      <div className="flex flex-col justify-center items-center py-24 space-y-4">
        <Loader className="animate-spin w-10 h-10 text-blue-600" />
        <p className="text-gray-500 text-sm">Chargement du module de gestion...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-2">
              <Users className="w-8 h-8 text-blue-600" />
              Gestion des Membres
            </h1>
            <p className="text-gray-500 mt-1">Créez, gérez et suivez les rôles, autorisations et comptes d'accès du club.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleExport} disabled={isExporting} variant="outline" className="shadow-sm">
              <Download size={15} className="mr-2" />
              Exporter CSV
            </Button>
            {!showForm && (
              <Button onClick={() => {
                setMemberToEdit(null);
                setShowForm(true);
              }} className="bg-blue-600 hover:bg-blue-700 shadow-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Ajouter un membre
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex justify-end gap-2">
          <Button onClick={handleExport} disabled={isExporting} variant="outline" className="shadow-sm">
            <Download size={15} className="mr-2" />
            Exporter CSV
          </Button>
          {!showForm && (
            <Button onClick={() => {
              setMemberToEdit(null);
              setShowForm(true);
            }} className="bg-blue-600 hover:bg-blue-700 shadow-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Ajouter un membre
            </Button>
          )}
        </div>
      )}

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-blue-600 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Utilisateurs</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalCount}</h3>
          </div>
          <Users className="w-8 h-8 text-blue-500/20" />
        </Card>
        
        <Card className="p-4 border-l-4 border-l-amber-500 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Adhérents Actifs</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{memberCount}</h3>
          </div>
          <Users className="w-8 h-8 text-amber-500/20" />
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-500 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Éducateurs / Coachs</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{coachCount}</h3>
          </div>
          <Shield className="w-8 h-8 text-emerald-500/20" />
        </Card>

        <Card className="p-4 border-l-4 border-l-indigo-600 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Administrateurs</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{adminCount}</h3>
          </div>
          <Shield className="w-8 h-8 text-indigo-500/20" />
        </Card>
      </div>

      {/* Slide-down / toggleable form */}
      {showForm && (
        <MemberForm
          onCancel={() => {
            setShowForm(false);
            setMemberToEdit(null);
          }}
          isPending={isCreating || isUpdating}
          onSubmit={onSubmit}
          initialData={memberToEdit}
        />
      )}

      {/* Filters and Search toolbar */}
      <Card className="p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              className="pl-9 h-10"
              placeholder="Rechercher par nom, prénom ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 shrink-0 text-sm font-medium text-gray-500">
              <Filter className="w-4 h-4" />
              <span>Rôle:</span>
            </div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium"
            >
              <option value="all">Tous les membres</option>
              <option value="member">Uniquement Adhérents</option>
              <option value="coach">Uniquement Éducateurs</option>
              <option value="admin">Uniquement Administrateurs</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Members List Table Card */}
      {memberToDelete && (
        <ConfirmationDialog
          title="Confirmer la suppression"
          message={`Êtes-vous sûr de vouloir supprimer définitivement le membre "${memberToDelete.first_name} ${memberToDelete.last_name}" ? Son compte d'accès sera entièrement désactivé.`}
          onConfirm={() => handleDeleteMember(memberToDelete.id)}
          onCancel={() => setMemberToDelete(null)}
          isPending={isDeletingMember}
        />
      )}

      {membersList.length === 0 ? (
        <Card className="p-16 text-center shadow-sm">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-800">Aucun membre trouvé</h3>
          <p className="text-gray-500 max-w-md mx-auto mt-1 text-sm">
            Aucun utilisateur ne correspond à votre recherche ou au filtre sélectionné pour le moment.
          </p>
          <div className="flex gap-2 justify-center mt-6">
            <Button variant="outline" onClick={() => {
              setSearchTerm('');
              setRoleFilter('all');
            }}>
              Réinitialiser les filtres
            </Button>
            <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
              Ajouter un membre
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="shadow-sm overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50/70 border-b border-gray-100">
                <tr>
                  <SortableHeader columnKey="last_name" title="Nom complet" />
                  <SortableHeader columnKey="email" title="Email de contact" />
                  <th className="px-6 py-4 font-semibold text-xs uppercase text-gray-500">Rôle attribué</th>
                  <SortableHeader columnKey="created_at" title="Date d'inscription" />
                  <th className="px-6 py-4 font-semibold text-xs uppercase text-gray-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {membersList.map((member) => (
                  <tr key={member.id} className="bg-white hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                          {member.first_name[0]}{member.last_name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{member.first_name} {member.last_name}</p>
                          {member.id === currentUser?.id && (
                            <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-1.5 py-0.5 rounded-md mt-0.5 inline-block">
                              Moi-même (Session active)
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        <span>{member.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getRoleBadge(member.role)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span>{new Date(member.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex justify-end items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setMemberToEdit(member);
                            setShowForm(true);
                          }}
                          className="h-8 w-8 text-gray-500 hover:text-blue-600 hover:bg-blue-50/50"
                          title="Modifier les détails"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        {member.id !== currentUser?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:bg-red-50/50 hover:text-red-700"
                            onClick={() => setMemberToDelete(member)}
                            disabled={isDeletingMember && memberToDelete?.id === member.id}
                            title="Supprimer l'accès"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between p-4 bg-gray-50/50 border-t border-gray-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(old => Math.max(old - 1, 1))}
              disabled={page === 1}
              className="text-xs"
            >
              Précédent
            </Button>
            <span className="text-xs text-gray-500 font-medium">
              Page <span className="text-gray-900 font-semibold">{page}</span> sur <span className="text-gray-900 font-semibold">{totalPages}</span>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(old => (page === totalPages ? old : old + 1))}
              disabled={page === totalPages || !membersList.length}
              className="text-xs"
            >
              Suivant
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
