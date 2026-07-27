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
  Dumbbell, 
  Search, 
  Filter, 
  Download, 
  X, 
  Tag, 
  MapPin, 
  Calendar, 
  Wrench, 
  CheckCircle2, 
  AlertTriangle, 
  Copy, 
  PlusCircle, 
  MinusCircle, 
  CircleDot,
  ShoppingBag,
  ClipboardList,
  Check,
  RotateCcw,
  FileText,
  Send,
  Clock,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  Inbox,
  PackageCheck,
  PackageX,
  BarChart3,
  PieChart as PieIcon,
  Activity,
  TrendingUp,
  Layers
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell, 
  CartesianGrid 
} from 'recharts';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getEquipments, 
  createEquipment, 
  deleteEquipment, 
  updateEquipment, 
  Equipment, 
  NewEquipmentData,
  getEquipmentRequests,
  createEquipmentRequest,
  updateEquipmentRequest,
  deleteEquipmentRequest,
  EquipmentRequest,
  EquipmentItemRequest,
  NewEquipmentRequestData
} from './equipmentApi';
import { getAvailableSessions } from './sessionApi';
import toast from 'react-hot-toast';

const EQUIPMENT_CATEGORIES = [
  { value: 'Ballons', label: '⚽ Ballons' },
  { value: 'Chasubles', label: '🎽 Chasubles / Tenues' },
  { value: 'Entraînement', label: '🚧 Entraînement (plots, jalons, coupelles)' },
  { value: 'Match', label: '🥅 Matériel de match (filets, buts, poteaux)' },
  { value: 'Soins', label: '💼 Soins / Secourisme' },
  { value: 'Arbitrage', label: '🟨 Arbitrage (cartons, sifflets)' },
  { value: 'Musculation', label: '🏋️ Musculation / Fitness' },
  { value: 'Autre', label: '📦 Autre matériel' }
];

const EQUIPMENT_STATUSES = [
  { value: 'Disponible', label: 'Disponible', colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
  { value: 'En maintenance', label: 'En maintenance', colorClass: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' },
  { value: 'Hors service', label: 'Hors service', colorClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' },
  { value: 'Emprunté', label: 'Prêté / Emprunté', colorClass: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100' }
];

const STOCKAGE_LOCATIONS = [
  { value: 'Local Matériel A', label: 'Local Matériel A (Gymnase Principal)' },
  { value: 'Local Matériel B', label: 'Local Matériel B (Stade)' },
  { value: 'Armoire Club', label: 'Armoire 1 (Club House)' },
  { value: 'Bureau Secrétariat', label: 'Bureau Secrétariat' },
  { value: 'Autre', label: 'Autre / Précisé en description' }
];

interface EquipmentFormProps {
  onCancel: () => void;
  isPending: boolean;
  onSubmit: (data: NewEquipmentData) => void;
  initialData?: Equipment | null;
}

const EquipmentForm = ({ onCancel, isPending, onSubmit, initialData }: EquipmentFormProps) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    quantity: 1,
    status: 'Disponible',
    category: 'Ballons',
    location: 'Local Matériel A',
    brand: '',
    purchase_date: '',
    last_inspection_date: ''
  });

  const isEditMode = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        description: initialData.description || '',
        quantity: initialData.quantity,
        status: initialData.status,
        category: initialData.category || 'Ballons',
        location: initialData.location || 'Local Matériel A',
        brand: initialData.brand || '',
        purchase_date: initialData.purchase_date || '',
        last_inspection_date: initialData.last_inspection_date || ''
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' ? Number(value) : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Le nom du matériel est requis.');
      return;
    }
    onSubmit({
      name: formData.name,
      description: formData.description || null,
      quantity: Number(formData.quantity) || 1,
      status: formData.status,
      category: formData.category,
      location: formData.location || null,
      brand: formData.brand || null,
      purchase_date: formData.purchase_date || null,
      last_inspection_date: formData.last_inspection_date || null
    });
  };

  return (
    <Card className="p-6 mb-6 border-blue-100 bg-blue-50/5 shadow-md relative overflow-hidden">
      <div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          {isEditMode ? (
            <>
              <Pencil className="w-5 h-5 text-blue-600" />
              Modifier le matériel : <span className="text-blue-600 font-extrabold">{initialData.name}</span>
            </>
          ) : (
            <>
              <Plus className="w-5 h-5 text-blue-600" />
              Ajouter un équipement ou matériel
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
            <Label htmlFor="name">Nom de l'équipement / matériel *</Label>
            <Input 
              id="name" 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              required 
              placeholder="Ex: Ballons Taille 5 Kipsta, Plots jaunes..."
            />
          </div>
          <div>
            <Label htmlFor="category">Catégorie</Label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {EQUIPMENT_CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="quantity">Quantité en stock</Label>
            <Input 
              id="quantity" 
              name="quantity" 
              type="number" 
              min="0" 
              value={formData.quantity} 
              onChange={handleChange} 
              required
            />
          </div>
          <div>
            <Label htmlFor="status">État / Statut d'utilisation</Label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium"
            >
              {EQUIPMENT_STATUSES.map(st => (
                <option key={st.value} value={st.value}>{st.label}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="location">Lieu de stockage principal</Label>
            <select
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {STOCKAGE_LOCATIONS.map(loc => (
                <option key={loc.value} value={loc.value}>{loc.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="brand">Marque / Fabricant</Label>
            <Input 
              id="brand" 
              name="brand" 
              value={formData.brand} 
              onChange={handleChange} 
              placeholder="Ex: Kipsta, Molten, Nike..."
            />
          </div>
          <div>
            <Label htmlFor="purchase_date">Date d'acquisition</Label>
            <Input 
              id="purchase_date" 
              name="purchase_date" 
              type="date" 
              value={formData.purchase_date} 
              onChange={handleChange}
            />
          </div>
          <div>
            <Label htmlFor="last_inspection_date">Dernier contrôle / révision</Label>
            <Input 
              id="last_inspection_date" 
              name="last_inspection_date" 
              type="date" 
              value={formData.last_inspection_date} 
              onChange={handleChange}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="description">Notes & Consignes d'utilisation</Label>
          <textarea 
            id="description" 
            name="description" 
            value={formData.description} 
            onChange={handleChange} 
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white" 
            placeholder="Ex: Gonfler à 0.6 bar. Nettoyer après utilisation sur terrain humide."
            rows={3} 
          />
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button type="submit" disabled={isPending} className="bg-blue-600 hover:bg-blue-700">
            {isPending ? 'Enregistrement...' : (isEditMode ? 'Enregistrer les modifications' : 'Ajouter au stock')}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export function Equipments() {
  const { token, user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const isCoach = currentUser?.role === 'coach';

  // Navigation tab: 'stock' (Catalogue/Inventaire), 'workflow' (Demandes & Restitutions), or 'analytics' (Synthèse & Maintenance)
  const [activeTab, setActiveTab] = useState<'stock' | 'workflow' | 'analytics'>('stock');
  const [frequencyViewMode, setFrequencyViewMode] = useState<'item' | 'category'>('item');

  // Stock management state
  const [showForm, setShowForm] = useState(false);
  const [equipmentToEdit, setEquipmentToEdit] = useState<Equipment | null>(null);
  const [equipmentToDelete, setEquipmentToDelete] = useState<Equipment | null>(null);
  
  // Search & Filters state (Stock)
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');

  // Workflow Modal States
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [requestSessionId, setRequestSessionId] = useState<string>('');
  const [requestNotes, setRequestNotes] = useState<string>('');
  const [selectedItems, setSelectedItems] = useState<{ equipment_id: number; equipment_name: string; requested_quantity: number }[]>([]);

  // Admin Validation / Inspection Modal States
  const [inspectingRequest, setInspectingRequest] = useState<EquipmentRequest | null>(null);
  const [adminInspectItems, setAdminInspectItems] = useState<{
    equipment_id: number;
    equipment_name: string;
    requested_quantity: number;
    allocated_quantity: number;
    returned_quantity: number;
    condition_on_return: 'ok' | 'missing' | 'damaged' | 'broken';
  }[]>([]);
  const [adminInspectNotes, setAdminInspectNotes] = useState<string>('');

  // Admin Approval Modal State (for pending requests)
  const [approvingRequest, setApprovingRequest] = useState<EquipmentRequest | null>(null);
  const [adminAllocatedItems, setAdminAllocatedItems] = useState<{ equipment_id: number; equipment_name: string; requested_quantity: number; allocated_quantity: number }[]>([]);

  const queryClient = useQueryClient();

  // Queries
  const { data: equipments, isLoading: loadingEquipments } = useQuery({
    queryKey: ['equipments'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getEquipments(token);
    },
    enabled: !!token,
  });

  const { data: equipmentRequests, isLoading: loadingRequests } = useQuery({
    queryKey: ['equipment-requests'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getEquipmentRequests(token);
    },
    enabled: !!token,
  });

  const { data: availableSessions } = useQuery({
    queryKey: ['available-sessions-for-equipments'],
    queryFn: () => getAvailableSessions(token || undefined, true),
    enabled: !!token && isCoach,
  });

  // Stock Mutations
  const { mutate: handleCreate, isPending: isCreating } = useMutation({
    mutationFn: (newEquipment: NewEquipmentData) => {
      if (!token) throw new Error('Jeton d\'authentification manquant.');
      return createEquipment({ equipmentData: newEquipment, token });
    },
    onSuccess: () => {
      toast.success('Équipement ajouté à l\'inventaire !');
      queryClient.invalidateQueries({ queryKey: ['equipments'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de l\'ajout.');
    },
  });

  const { mutate: handleUpdate, isPending: isUpdating } = useMutation({
    mutationFn: (data: NewEquipmentData) => {
      if (!token || !equipmentToEdit) throw new Error('Une erreur est survenue.');
      return updateEquipment({ equipmentId: equipmentToEdit.id, equipmentData: data, token });
    },
    onSuccess: () => {
      toast.success('Matériel mis à jour avec succès !');
      queryClient.invalidateQueries({ queryKey: ['equipments'] });
      setShowForm(false);
      setEquipmentToEdit(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la mise à jour.');
    },
  });

  const { mutate: handleAdjustQuantity } = useMutation({
    mutationFn: ({ equipment, delta }: { equipment: Equipment; delta: number }) => {
      if (!token) throw new Error('Authentification requise.');
      const newQty = Math.max(0, equipment.quantity + delta);
      return updateEquipment({
        equipmentId: equipment.id,
        equipmentData: {
          name: equipment.name,
          description: equipment.description,
          quantity: newQty,
          status: equipment.status,
          category: equipment.category,
          location: equipment.location,
          brand: equipment.brand,
          purchase_date: equipment.purchase_date,
          last_inspection_date: equipment.last_inspection_date
        },
        token
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipments'] });
      toast.success('Quantité ajustée rapidement !');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Échec d\'ajustement de la quantité.');
    }
  });

  const { mutate: handleDelete, isPending: isDeleting } = useMutation({
    mutationFn: (equipmentId: number) => {
      if (!token) throw new Error('Jeton d\'authentification manquant.');
      return deleteEquipment({ equipmentId, token });
    },
    onSuccess: () => {
      toast.success('Équipement supprimé de l\'inventaire.');
      queryClient.invalidateQueries({ queryKey: ['equipments'] });
      setEquipmentToDelete(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Échec de la suppression.');
    },
  });

  // Workflow Request Mutations
  const { mutate: handleCreateRequest, isPending: isSubmittingRequest } = useMutation({
    mutationFn: (reqData: NewEquipmentRequestData) => {
      if (!token) throw new Error('Authentification requise.');
      return createEquipmentRequest({ requestData: reqData, token });
    },
    onSuccess: () => {
      toast.success('Demande d\'équipements transmise avec succès à l\'administration !');
      queryClient.invalidateQueries({ queryKey: ['equipment-requests'] });
      setShowNewRequestModal(false);
      setSelectedItems([]);
      setRequestNotes('');
      setRequestSessionId('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Échec d\'envoi de la demande.');
    }
  });

  const { mutate: handleUpdateRequestStatus, isPending: isUpdatingRequest } = useMutation({
    mutationFn: ({ requestId, data }: { requestId: number; data: { status?: string; items?: EquipmentItemRequest[]; notes?: string | null; admin_notes?: string | null } }) => {
      if (!token) throw new Error('Authentification requise.');
      return updateEquipmentRequest({ requestId, data, token });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment-requests'] });
      toast.success('Mise à jour effectuée avec succès.');
      setInspectingRequest(null);
      setApprovingRequest(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Échec de la mise à jour.');
    }
  });

  const { mutate: handleDeleteRequest } = useMutation({
    mutationFn: (requestId: number) => {
      if (!token) throw new Error('Authentification requise.');
      return deleteEquipmentRequest({ requestId, token });
    },
    onSuccess: () => {
      toast.success('Demande annulée.');
      queryClient.invalidateQueries({ queryKey: ['equipment-requests'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Échec de l\'annulation.');
    }
  });

  const onSubmit = (data: NewEquipmentData) => {
    if (equipmentToEdit) {
      handleUpdate(data);
    } else {
      handleCreate(data);
    }
  };

  const handleDuplicate = (equipment: Equipment) => {
    if (!isAdmin) {
      toast.error("Seuls les administrateurs peuvent dupliquer des équipements.");
      return;
    }
    const duplicated: NewEquipmentData = {
      name: `${equipment.name} (Copie)`,
      description: equipment.description,
      quantity: equipment.quantity,
      status: equipment.status,
      category: equipment.category,
      location: equipment.location,
      brand: equipment.brand,
      purchase_date: equipment.purchase_date,
      last_inspection_date: equipment.last_inspection_date
    };
    handleCreate(duplicated);
    toast.success(`Duplication : ${equipment.name}`);
  };

  // CSV Export
  const handleExportCSV = () => {
    if (!equipments || equipments.length === 0) {
      toast.error("Aucune donnée à exporter.");
      return;
    }

    try {
      const headers = ['Nom', 'Catégorie', 'Marque', 'Quantité', 'Statut/État', 'Lieu de Stockage', 'Date Acquisition', 'Dernier Contrôle', 'Notes/Description'];
      const rows = filteredEquipments.map(e => [
        e.name,
        e.category || 'Non renseigné',
        e.brand || 'Générique',
        e.quantity,
        e.status,
        e.location || 'Non spécifié',
        e.purchase_date || '',
        e.last_inspection_date || '',
        e.description || ''
      ]);

      const csvContent = [headers, ...rows]
        .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
        .join("\n");

      const blob = new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `ash_inventaire_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Inventaire exporté en CSV avec succès !');
    } catch (err) {
      toast.error('Échec de l\'exportation.');
    }
  };

  const getStatusBadge = (status: string) => {
    const matched = EQUIPMENT_STATUSES.find(s => s.value === status) || { label: status, colorClass: 'bg-gray-50 text-gray-700 border-gray-200' };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border ${matched.colorClass}`}>
        {matched.label}
      </span>
    );
  };

  const getRequestStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 mr-1" /> En attente de validation Admin
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Check className="w-3.5 h-3.5 mr-1" /> Validé & Octroyé (En utilisation)
          </span>
        );
      case 'returned_pending':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Remis — En attente de contrôle
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Restitution Validée (Matériel intact)
          </span>
        );
      case 'issue_reported':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Incident / Matériel Détérioré ou Absent
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-300">
            <X className="w-3.5 h-3.5 mr-1" /> Demande Refusée
          </span>
        );
      default:
        return <span className="text-xs bg-gray-100 px-2 py-1 rounded">{status}</span>;
    }
  };

  // Filter and Search logic (Stock)
  const filteredEquipments = (equipments || []).filter((equipment: Equipment) => {
    const matchesSearch = 
      equipment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (equipment.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (equipment.brand || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || equipment.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || equipment.status === statusFilter;
    const matchesLocation = locationFilter === 'all' || equipment.location === locationFilter;

    return matchesSearch && matchesCategory && matchesStatus && matchesLocation;
  });

  // KPI calculations
  const totalItemTypes = equipments?.length || 0;
  const totalQuantity = equipments?.reduce((sum, e) => sum + (e.quantity || 0), 0) || 0;
  
  const availableCount = equipments?.filter(e => e.status === 'Disponible').reduce((sum, e) => sum + e.quantity, 0) || 0;
  const maintenanceCount = equipments?.filter(e => e.status === 'En maintenance').reduce((sum, e) => sum + e.quantity, 0) || 0;
  const outOfServiceCount = equipments?.filter(e => e.status === 'Hors service').reduce((sum, e) => sum + e.quantity, 0) || 0;

  const pendingRequestsCount = equipmentRequests?.filter(r => r.status === 'pending').length || 0;
  const returnedPendingCount = equipmentRequests?.filter(r => r.status === 'returned_pending').length || 0;

  // Analytics computations for summary charts
  const maintenanceStatusData = [
    { name: 'Disponible', value: availableCount, color: '#10b981' },
    { name: 'En maintenance', value: maintenanceCount, color: '#f59e0b' },
    { name: 'Hors service', value: outOfServiceCount, color: '#ef4444' },
    { name: 'Prêté / Emprunté', value: equipments?.filter(e => e.status === 'Emprunté').reduce((sum, e) => sum + e.quantity, 0) || 0, color: '#8b5cf6' },
  ].filter(item => item.value > 0);

  const totalStockUnits = totalQuantity || 1;
  const operationalUnits = availableCount + (equipments?.filter(e => e.status === 'Emprunté').reduce((sum, e) => sum + e.quantity, 0) || 0);
  const operationalRate = Math.round((operationalUnits / totalStockUnits) * 100);

  // Equipment Usage Frequency tracking
  const equipmentUsageMap: Record<string, { id: number; name: string; category: string; requestCount: number; totalRequestedUnits: number }> = {};
  const categoryUsageMap: Record<string, { category: string; requestCount: number; totalRequestedUnits: number }> = {};

  (equipmentRequests || []).forEach(req => {
    const itemsList: EquipmentItemRequest[] = typeof req.items === 'string'
      ? (JSON.parse(req.items || '[]'))
      : (req.items || []);

    itemsList.forEach(item => {
      const eqName = item.equipment_name || `Équipement #${item.equipment_id}`;
      const foundEq = equipments?.find(e => e.id === item.equipment_id || e.name === item.equipment_name);
      const cat = foundEq?.category || 'Autre';
      const units = Number(item.allocated_quantity || item.requested_quantity) || 1;

      if (!equipmentUsageMap[eqName]) {
        equipmentUsageMap[eqName] = {
          id: item.equipment_id,
          name: eqName,
          category: cat,
          requestCount: 0,
          totalRequestedUnits: 0
        };
      }
      equipmentUsageMap[eqName].requestCount += 1;
      equipmentUsageMap[eqName].totalRequestedUnits += units;

      if (!categoryUsageMap[cat]) {
        categoryUsageMap[cat] = { category: cat, requestCount: 0, totalRequestedUnits: 0 };
      }
      categoryUsageMap[cat].requestCount += 1;
      categoryUsageMap[cat].totalRequestedUnits += units;
    });
  });

  let topUsedEquipments = Object.values(equipmentUsageMap)
    .sort((a, b) => b.totalRequestedUnits - a.totalRequestedUnits)
    .slice(0, 8);

  if (topUsedEquipments.length === 0 && equipments && equipments.length > 0) {
    topUsedEquipments = equipments.slice(0, 8).map(e => ({
      id: e.id,
      name: e.name,
      category: e.category || 'Autre',
      requestCount: 1,
      totalRequestedUnits: e.quantity
    }));
  }

  let categoryUsageData = Object.values(categoryUsageMap)
    .sort((a, b) => b.totalRequestedUnits - a.totalRequestedUnits);

  if (categoryUsageData.length === 0 && equipments && equipments.length > 0) {
    const catMap: Record<string, number> = {};
    equipments.forEach(e => {
      const c = e.category || 'Autre';
      catMap[c] = (catMap[c] || 0) + e.quantity;
    });
    categoryUsageData = Object.entries(catMap).map(([c, qty]) => ({
      category: c,
      requestCount: 1,
      totalRequestedUnits: qty
    }));
  }

  const attentionItems = (equipments || []).filter(e => e.status === 'En maintenance' || e.status === 'Hors service');

  // New Request Form Logic for Coach
  const handleAddItemToRequest = (equipment: Equipment) => {
    const existing = selectedItems.find(i => i.equipment_id === equipment.id);
    if (existing) {
      if (existing.requested_quantity < equipment.quantity) {
        setSelectedItems(prev => prev.map(i => i.equipment_id === equipment.id ? { ...i, requested_quantity: i.requested_quantity + 1 } : i));
      } else {
        toast.error(`Quantité maximale en stock atteinte (${equipment.quantity})`);
      }
    } else {
      setSelectedItems(prev => [...prev, { equipment_id: equipment.id, equipment_name: equipment.name, requested_quantity: 1 }]);
    }
  };

  const handleRemoveItemFromRequest = (equipmentId: number) => {
    setSelectedItems(prev => prev.filter(i => i.equipment_id !== equipmentId));
  };

  const handleQuantityChangeInRequest = (equipmentId: number, qty: number) => {
    if (qty <= 0) {
      handleRemoveItemFromRequest(equipmentId);
      return;
    }
    const eq = equipments?.find(e => e.id === equipmentId);
    if (eq && qty > eq.quantity) {
      toast.error(`Stock disponible : ${eq.quantity}`);
      return;
    }
    setSelectedItems(prev => prev.map(i => i.equipment_id === equipmentId ? { ...i, requested_quantity: qty } : i));
  };

  const handleSubmitRequestForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast.error('Veuillez sélectionner au moins un équipement.');
      return;
    }

    const selectedSession = availableSessions?.find(s => String(s.id) === requestSessionId);

    handleCreateRequest({
      session_id: selectedSession ? selectedSession.id : null,
      session_title: selectedSession ? selectedSession.title : (requestSessionId === 'other' ? 'Entraînement / Séance spécifique' : null),
      items: selectedItems,
      notes: requestNotes || null
    });
  };

  // Open Admin Approval Modal (Step 2)
  const openApprovalModal = (req: EquipmentRequest) => {
    const parsedItems: EquipmentItemRequest[] = typeof req.items === 'string' ? JSON.parse(req.items || '[]') : (req.items || []);
    setAdminAllocatedItems(parsedItems.map(i => ({
      equipment_id: i.equipment_id,
      equipment_name: i.equipment_name,
      requested_quantity: i.requested_quantity,
      allocated_quantity: i.allocated_quantity ?? i.requested_quantity
    })));
    setApprovingRequest(req);
  };

  const handleConfirmApproval = () => {
    if (!approvingRequest) return;
    handleUpdateRequestStatus({
      requestId: approvingRequest.id,
      data: {
        status: 'approved',
        items: adminAllocatedItems,
        admin_notes: 'Demande validée et équipements octroyés par l\'administration.'
      }
    });
  };

  const handleRejectRequest = (req: EquipmentRequest) => {
    const reason = window.prompt("Raison du refus de la demande (optionnel) :", "Stock insuffisant ou indisponibilité du matériel");
    if (reason === null) return;
    handleUpdateRequestStatus({
      requestId: req.id,
      data: {
        status: 'rejected',
        admin_notes: reason || 'Demande refusée par l\'administration.'
      }
    });
  };

  // Open Admin Inspection Modal (Step 4)
  const openInspectionModal = (req: EquipmentRequest) => {
    const parsedItems: EquipmentItemRequest[] = typeof req.items === 'string' ? JSON.parse(req.items || '[]') : (req.items || []);
    setAdminInspectItems(parsedItems.map(i => ({
      equipment_id: i.equipment_id,
      equipment_name: i.equipment_name,
      requested_quantity: i.requested_quantity,
      allocated_quantity: i.allocated_quantity ?? i.requested_quantity,
      returned_quantity: i.returned_quantity ?? (i.allocated_quantity ?? i.requested_quantity),
      condition_on_return: i.condition_on_return || 'ok'
    })));
    setAdminInspectNotes(req.admin_notes || '');
    setInspectingRequest(req);
  };

  const handleConfirmInspection = () => {
    if (!inspectingRequest) return;
    const hasIssues = adminInspectItems.some(i => i.condition_on_return !== 'ok' || i.returned_quantity < i.allocated_quantity);
    const finalStatus = hasIssues ? 'issue_reported' : 'completed';

    handleUpdateRequestStatus({
      requestId: inspectingRequest.id,
      data: {
        status: finalStatus,
        items: adminInspectItems,
        admin_notes: adminInspectNotes || (hasIssues ? 'Matériel absent, détérioré ou cassé signalé lors de la restitution.' : 'Restitution contrôlée : tout le matériel est restitué en parfait état.')
      }
    });
  };

  if (loadingEquipments || loadingRequests) {
    return (
      <div className="flex flex-col justify-center items-center py-24 space-y-4">
        <Loader className="animate-spin w-10 h-10 text-blue-600" />
        <p className="text-gray-500 text-sm">Chargement du module Équipements & Restitutions...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-2">
            <Dumbbell className="w-8 h-8 text-blue-600" />
            Équipements & Matériel
          </h1>
          <p className="text-gray-500 mt-1">
            {isCoach 
              ? 'Demandez le matériel pour vos séances, suivez les validations et remettez les équipements en fin d\'entraînement.'
              : 'Gérez l\'inventaire du club et contrôlez le workflow d\'octroi et restitution du matériel par les coachs.'}
          </p>
        </div>

        {/* Main Tab Switcher */}
        <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl border border-gray-200">
          <button
            onClick={() => setActiveTab('stock')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'stock'
                ? 'bg-white text-blue-800 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Tag size={16} />
            Catalogue Stock
          </button>
          <button
            onClick={() => setActiveTab('workflow')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all relative ${
              activeTab === 'workflow'
                ? 'bg-white text-blue-800 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ClipboardList size={16} />
            Demandes & Restitutions
            {(pendingRequestsCount > 0 || returnedPendingCount > 0) && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-extrabold text-white">
                {pendingRequestsCount + returnedPendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
              activeTab === 'analytics'
                ? 'bg-white text-blue-800 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <BarChart3 size={16} />
            Synthèse & Maintenance
          </button>
        </div>
      </div>

      {/* TAB 1: CATALOGUE & STOCK */}
      {activeTab === 'stock' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <p className="text-sm text-gray-500">
              <span className="font-bold text-gray-800">{totalItemTypes}</span> références enregistrées en stock ({totalQuantity} unités au total)
            </p>
            <div className="flex items-center gap-2">
              <Button onClick={handleExportCSV} variant="outline" size="sm" className="shadow-xs">
                <Download size={14} className="mr-1.5" /> Exporter CSV
              </Button>
              {isAdmin && !showForm && (
                <Button onClick={() => {
                  setEquipmentToEdit(null);
                  setShowForm(true);
                }} size="sm" className="bg-blue-600 hover:bg-blue-700 shadow-xs flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Nouvel équipement
                </Button>
              )}
            </div>
          </div>

          {/* Stats KPI Widgets */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-4 border-l-4 border-l-blue-600 flex items-center justify-between shadow-xs bg-white">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Références</p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalItemTypes} <span className="text-xs font-normal text-gray-400">types</span></h3>
              </div>
              <Tag className="w-8 h-8 text-blue-500/10" />
            </Card>

            <Card className="p-4 border-l-4 border-l-indigo-600 flex items-center justify-between shadow-xs bg-white">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Unités Totales</p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalQuantity} <span className="text-xs font-normal text-gray-400">items</span></h3>
              </div>
              <ShoppingBag className="w-8 h-8 text-indigo-500/10" />
            </Card>

            <Card className="p-4 border-l-4 border-l-emerald-500 flex items-center justify-between shadow-xs bg-white">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Disponible</p>
                <h3 className="text-2xl font-bold text-emerald-700 mt-1">{availableCount}</h3>
              </div>
              <CheckCircle2 className="w-8 h-8 text-emerald-500/10" />
            </Card>

            <Card className="p-4 border-l-4 border-l-amber-500 flex items-center justify-between shadow-xs bg-white">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">En maintenance</p>
                <h3 className="text-2xl font-bold text-amber-700 mt-1">{maintenanceCount}</h3>
              </div>
              <Wrench className="w-8 h-8 text-amber-500/10" />
            </Card>

            <Card className="p-4 border-l-4 border-l-rose-500 flex items-center justify-between shadow-xs bg-white col-span-2 lg:col-span-1">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Hors Service</p>
                <h3 className="text-2xl font-bold text-rose-700 mt-1">{outOfServiceCount}</h3>
              </div>
              <AlertTriangle className="w-8 h-8 text-rose-500/10" />
            </Card>
          </div>

          {/* Quick Analytics Summary Banner */}
          <Card className="p-4 bg-gradient-to-r from-blue-50 via-indigo-50/60 to-white border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600 text-white rounded-xl shadow-xs shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-gray-900 text-sm flex items-center gap-2">
                  Aperçu Analytique du Parc Équipements
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                    Synthèse
                  </span>
                </h4>
                <p className="text-xs text-gray-600 mt-0.5">
                  Taux opérationnel : <strong className="text-emerald-700 font-bold">{operationalRate}%</strong> • {maintenanceCount + outOfServiceCount} matériel(s) sous maintenance ou hors service • {equipmentRequests?.length || 0} demande(s) de séance.
                </p>
              </div>
            </div>
            <Button 
              onClick={() => setActiveTab('analytics')}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shrink-0 shadow-xs flex items-center gap-1.5"
            >
              <BarChart3 size={14} /> Voir le Tableau de Bord
            </Button>
          </Card>

          {/* Equipment creation/edit form */}
          {showForm && (
            <EquipmentForm
              onCancel={() => {
                setShowForm(false);
                setEquipmentToEdit(null);
              }}
              isPending={isCreating || isUpdating}
              onSubmit={onSubmit}
              initialData={equipmentToEdit}
            />
          )}

          {/* Filters Toolbar */}
          <Card className="p-4 shadow-xs border border-gray-100 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
              <div className="relative md:col-span-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  className="pl-9 h-10"
                  placeholder="Rechercher nom, marque..."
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
                  {EQUIPMENT_CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium text-gray-700"
                >
                  <option value="all">Tous les états</option>
                  {EQUIPMENT_STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full h-10 px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium text-gray-700"
                >
                  <option value="all">Tous les locaux</option>
                  {STOCKAGE_LOCATIONS.map(l => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {/* Grid of Equipment Cards */}
          {filteredEquipments.length === 0 ? (
            <Card className="p-16 text-center shadow-xs border border-gray-100 bg-white">
              <Dumbbell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-800">Aucun équipement trouvé</h3>
              <p className="text-gray-500 max-w-md mx-auto mt-1 text-sm">
                Modifiez vos filtres ou effectuez une nouvelle recherche pour afficher d'autres équipements.
              </p>
              <div className="flex gap-2 justify-center mt-6">
                <Button variant="outline" onClick={() => {
                  setSearchTerm('');
                  setCategoryFilter('all');
                  setStatusFilter('all');
                  setLocationFilter('all');
                }}>
                  Réinitialiser les filtres
                </Button>
                {isAdmin && (
                  <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
                    Ajouter un équipement
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredEquipments.map((equipment: Equipment) => {
                const catLabel = EQUIPMENT_CATEGORIES.find(c => c.value === equipment.category)?.label || equipment.category || '📦 Autre';
                const locLabel = STOCKAGE_LOCATIONS.find(l => l.value === equipment.location)?.label || equipment.location || 'Stockage principal';

                return (
                  <Card key={equipment.id} className="p-6 flex flex-col justify-between hover:shadow-lg transition-all duration-200 border border-gray-100 bg-white relative overflow-hidden group">
                    <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                      equipment.status === 'Disponible' ? 'bg-emerald-500' : 
                      equipment.status === 'En maintenance' ? 'bg-amber-500' : 
                      equipment.status === 'Hors service' ? 'bg-rose-500' : 'bg-purple-500'
                    }`} />

                    <div className="space-y-4 pt-1">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-extrabold text-xl text-gray-900 group-hover:text-blue-600 transition-colors">
                            {equipment.name}
                          </h3>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">
                              {catLabel}
                            </span>
                            {getStatusBadge(equipment.status)}
                          </div>
                        </div>

                        {isAdmin && (
                          <div className="flex gap-1 bg-gray-50 rounded-lg p-0.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity border border-gray-100">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEquipmentToEdit(equipment);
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
                              onClick={() => handleDuplicate(equipment)}
                              className="h-8 w-8 text-gray-500 hover:text-indigo-600 rounded-md"
                              title="Dupliquer"
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEquipmentToDelete(equipment)}
                              className="h-8 w-8 text-gray-500 hover:text-rose-600 rounded-md"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Quantity adjustment panel */}
                      <div className="bg-gray-50/50 p-3 rounded-lg border border-gray-100 flex items-center justify-between">
                        <div className="text-sm">
                          <span className="text-gray-500">Quantité en stock : </span>
                          <span className="font-extrabold text-gray-900 text-base">{equipment.quantity}</span>
                        </div>
                        {isAdmin ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleAdjustQuantity({ equipment, delta: -1 })}
                              disabled={equipment.quantity <= 0}
                              className="text-gray-400 hover:text-rose-600 disabled:opacity-30 p-1 cursor-pointer"
                              title="Diminuer la quantité de 1"
                            >
                              <MinusCircle size={20} />
                            </button>
                            <button
                              onClick={() => handleAdjustQuantity({ equipment, delta: 1 })}
                              className="text-gray-400 hover:text-emerald-600 p-1 cursor-pointer"
                              title="Augmenter la quantité de 1"
                            >
                              <PlusCircle size={20} />
                            </button>
                          </div>
                        ) : isCoach && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => {
                              handleAddItemToRequest(equipment);
                              setActiveTab('workflow');
                              setShowNewRequestModal(true);
                            }}
                            className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200"
                          >
                            <Plus size={12} className="mr-1" /> Demander
                          </Button>
                        )}
                      </div>

                      {/* Metadata fields */}
                      <div className="space-y-2 pt-1 text-sm border-t border-gray-50">
                        <div className="flex items-center gap-2 text-gray-700">
                          <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                          <span className="font-semibold text-xs uppercase tracking-wider text-gray-400">Stockage :</span>
                          <span className="text-gray-900 font-medium text-xs truncate" title={locLabel as string}>
                            {locLabel}
                          </span>
                        </div>

                        {equipment.brand && (
                          <div className="flex items-center gap-2 text-gray-700">
                            <CircleDot className="w-4 h-4 text-gray-400 shrink-0" />
                            <span className="font-semibold text-xs uppercase tracking-wider text-gray-400">Marque :</span>
                            <span className="text-gray-900 font-medium text-xs">
                              {equipment.brand}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Description / notes */}
                      <p className="text-gray-600 text-sm leading-relaxed pt-2 line-clamp-3 bg-gray-50/20 p-2.5 rounded border border-dashed border-gray-100">
                        {equipment.description || "Aucune note ou consigne particulière."}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DEMANDES & WORKFLOW RESTITUTION */}
      {activeTab === 'workflow' && (
        <div className="space-y-6">
          {/* Workflow Stepper Header */}
          <Card className="p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-gray-900 text-white rounded-2xl shadow-lg relative overflow-hidden">
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-xl font-black flex items-center gap-2">
                    <ClipboardList className="text-blue-400" /> Workflow Matériel : Demande ➔ Validation ➔ Remise ➔ Contrôle
                  </h2>
                  <p className="text-xs text-blue-200 mt-1">
                    Procédure officielle d'octroi et de restitution des équipements sportifs de l'Association Sportive Houra.
                  </p>
                </div>
                {isCoach && (
                  <Button
                    onClick={() => setShowNewRequestModal(true)}
                    className="bg-blue-500 hover:bg-blue-400 text-white font-bold shadow-md self-start md:self-auto"
                  >
                    <Plus className="w-4 h-4 mr-2" /> Demander du matériel
                  </Button>
                )}
              </div>

              {/* Workflow 4 Steps Visual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
                  <span className="font-mono text-blue-300 text-[10px] uppercase font-bold block mb-1">Étape 1 — Coach</span>
                  <p className="font-bold text-white text-sm">1. Demande d'équipements</p>
                  <p className="text-blue-200 text-[11px] mt-0.5">Le Coach sélectionne la liste du matériel nécessaire pour la séance.</p>
                </div>

                <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
                  <span className="font-mono text-emerald-300 text-[10px] uppercase font-bold block mb-1">Étape 2 — Admin</span>
                  <p className="font-bold text-white text-sm">2. Octroi selon le stock</p>
                  <p className="text-emerald-200 text-[11px] mt-0.5">L'administrateur valide ou ajuste la quantité octroyée.</p>
                </div>

                <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
                  <span className="font-mono text-purple-300 text-[10px] uppercase font-bold block mb-1">Étape 3 — Coach</span>
                  <p className="font-bold text-white text-sm">3. Remise du matériel</p>
                  <p className="text-purple-200 text-[11px] mt-0.5">À la fin de l'entraînement, le Coach signale la remise des équipements.</p>
                </div>

                <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/10">
                  <span className="font-mono text-amber-300 text-[10px] uppercase font-bold block mb-1">Étape 4 — Admin</span>
                  <p className="font-bold text-white text-sm">4. Contrôle & Validation</p>
                  <p className="text-amber-200 text-[11px] mt-0.5">L'Admin valide la restitution ou signale du matériel absent ou abîmé.</p>
                </div>
              </div>
            </div>
          </Card>

          {/* List of Requests */}
          {(!equipmentRequests || equipmentRequests.length === 0) ? (
            <Card className="p-16 text-center bg-white shadow-xs border border-gray-100">
              <Inbox className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-gray-800">Aucune demande d'équipement enregistrée</h3>
              <p className="text-gray-500 text-sm max-w-md mx-auto mt-1">
                {isCoach 
                  ? 'Vous n\'avez pas encore effectué de demande de matériel. Cliquez sur "Demander du matériel" pour créer votre premier lot d\'entraînement.'
                  : 'Aucun coach n\'a soumis de demande d\'équipement pour le moment.'}
              </p>
              {isCoach && (
                <Button onClick={() => setShowNewRequestModal(true)} className="mt-6 bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" /> Demander des équipements
                </Button>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {equipmentRequests.map((req: EquipmentRequest) => {
                const parsedItems: EquipmentItemRequest[] = typeof req.items === 'string' ? JSON.parse(req.items || '[]') : (req.items || []);

                return (
                  <Card key={req.id} className="p-6 bg-white border border-gray-200 shadow-xs hover:shadow-md transition-all rounded-2xl relative">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      {/* Left details */}
                      <div className="space-y-3 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {getRequestStatusBadge(req.status)}
                          <span className="text-xs text-gray-400 font-mono">
                            Demande #{req.id} — {new Date(req.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                            <span>Coach / Encadrant :</span>
                            <span className="text-blue-700">{req.coach_name}</span>
                          </h3>
                          {req.session_title && (
                            <p className="text-xs font-semibold text-gray-600 mt-0.5 flex items-center gap-1.5">
                              <Calendar size={14} className="text-blue-600" />
                              Séance liée : <span className="text-gray-900">{req.session_title}</span>
                            </p>
                          )}
                        </div>

                        {/* List of items */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-150 space-y-2">
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                            Liste du matériel demandé :
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {parsedItems.map((item, idx) => (
                              <div key={idx} className="bg-white p-2.5 rounded-lg border border-gray-200 text-xs shadow-2xs space-y-1">
                                <div className="font-bold text-gray-850 truncate" title={item.equipment_name}>
                                  {item.equipment_name}
                                </div>
                                <div className="flex items-center justify-between text-gray-600">
                                  <span>Demandé: <strong className="text-gray-900">{item.requested_quantity}</strong></span>
                                  {item.allocated_quantity !== undefined && (
                                    <span className="text-blue-700">Octroyé: <strong>{item.allocated_quantity}</strong></span>
                                  )}
                                </div>
                                {item.condition_on_return && (
                                  <div className="pt-1 border-t border-gray-100 flex items-center justify-between">
                                    <span className="text-[10px] text-gray-400 font-semibold">État restitution:</span>
                                    {item.condition_on_return === 'ok' ? (
                                      <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-0.5"><Check size={12} /> Intact</span>
                                    ) : item.condition_on_return === 'missing' ? (
                                      <span className="text-rose-700 font-bold text-[11px] flex items-center gap-0.5"><PackageX size={12} /> Absent</span>
                                    ) : item.condition_on_return === 'damaged' ? (
                                      <span className="text-amber-700 font-bold text-[11px] flex items-center gap-0.5"><AlertTriangle size={12} /> Abîmé</span>
                                    ) : (
                                      <span className="text-rose-800 font-bold text-[11px] flex items-center gap-0.5"><Trash2 size={12} /> Cassé</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {req.notes && (
                          <div className="text-xs text-gray-600 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 flex items-start gap-2">
                            <FileText size={14} className="text-blue-600 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-blue-900">Note du Coach :</span> {req.notes}
                            </div>
                          </div>
                        )}

                        {req.admin_notes && (
                          <div className={`text-xs p-3 rounded-lg border flex items-start gap-2 ${
                            req.status === 'issue_reported' 
                              ? 'bg-rose-50 border-rose-200 text-rose-900' 
                              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          }`}>
                            <AlertCircle size={15} className={`shrink-0 mt-0.5 ${req.status === 'issue_reported' ? 'text-rose-600' : 'text-emerald-600'}`} />
                            <div>
                              <span className="font-bold">Remarque / Rapport Admin :</span> {req.admin_notes}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Action buttons */}
                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-end gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-gray-100">
                        {/* COACH STEP 3: Remettre les équipements */}
                        {isCoach && req.status === 'approved' && (
                          <Button
                            onClick={() => {
                              if (window.confirm("Confirmez-vous que vous avez remis/restitué tout le matériel emprunté ?")) {
                                handleUpdateRequestStatus({
                                  requestId: req.id,
                                  data: { status: 'returned_pending' }
                                });
                              }
                            }}
                            className="bg-purple-600 hover:bg-purple-700 text-white shadow-sm text-xs font-bold py-2"
                          >
                            <RotateCcw className="w-4 h-4 mr-1.5" /> Remettre les équipements
                          </Button>
                        )}

                        {/* COACH STEP 1 CANCEL: Pending request deletion */}
                        {isCoach && req.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (window.confirm("Voulez-vous annuler cette demande ?")) {
                                handleDeleteRequest(req.id);
                              }
                            }}
                            className="text-rose-600 hover:bg-rose-50 text-xs"
                          >
                            Annuler la demande
                          </Button>
                        )}

                        {/* ADMIN STEP 2: Valider l'octroi */}
                        {isAdmin && req.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <Button
                              onClick={() => openApprovalModal(req)}
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                            >
                              <Check className="w-4 h-4 mr-1" /> Valider l'octroi
                            </Button>
                            <Button
                              onClick={() => handleRejectRequest(req)}
                              variant="outline"
                              size="sm"
                              className="text-rose-600 hover:bg-rose-50 border-rose-200 text-xs"
                            >
                              <X className="w-4 h-4 mr-1" /> Refuser
                            </Button>
                          </div>
                        )}

                        {/* ADMIN STEP 4: Valider la restitution & Contrôle de l'état */}
                        {isAdmin && (req.status === 'returned_pending' || req.status === 'approved') && (
                          <Button
                            onClick={() => openInspectionModal(req)}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
                          >
                            <ShieldCheck className="w-4 h-4 mr-1.5" /> Contrôler la restitution
                          </Button>
                        )}

                        {/* ADMIN DELETE RECORD */}
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              if (window.confirm("Supprimer l'historique de cette demande ?")) {
                                handleDeleteRequest(req.id);
                              }
                            }}
                            className="text-gray-400 hover:text-rose-600 h-8 w-8"
                            title="Supprimer la fiche"
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SYNTHÈSE ANALYTIQUE & MAINTENANCE */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Header Banner & Operational Health KPI */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-2xl shadow-lg relative overflow-hidden flex flex-col justify-between">
              <div className="absolute right-0 top-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="space-y-2 relative z-10">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-200 border border-blue-400/20">
                  <Activity size={14} className="mr-1.5" /> Tableau de Bord Analytique
                </span>
                <h2 className="text-2xl font-black text-white">Synthèse d'Utilisation & Maintenance du Matériel</h2>
                <p className="text-xs text-blue-200 max-w-xl leading-relaxed">
                  Visualisez en temps réel la fréquence d'utilisation des équipements lors des séances d'entraînement et suivez la répartition du stock selon l'état de maintenance.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-6 border-t border-white/10 mt-6 relative z-10 text-center">
                <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                  <p className="text-[11px] text-blue-200 uppercase font-semibold">Taux Opérationnel</p>
                  <p className="text-xl font-black text-emerald-400 mt-0.5">{operationalRate}%</p>
                </div>
                <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                  <p className="text-[11px] text-blue-200 uppercase font-semibold">Demandes Traitées</p>
                  <p className="text-xl font-black text-blue-300 mt-0.5">{equipmentRequests?.length || 0}</p>
                </div>
                <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                  <p className="text-[11px] text-blue-200 uppercase font-semibold">Maintenance Active</p>
                  <p className="text-xl font-black text-amber-400 mt-0.5">{maintenanceCount + outOfServiceCount}</p>
                </div>
              </div>
            </Card>

            {/* Health Meter Card */}
            <Card className="p-6 bg-white border border-gray-100 shadow-xs flex flex-col justify-between rounded-2xl">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <ShieldCheck className="text-emerald-600" />
                  État Global du Parc
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Proportion d'équipements prêts à l'emploi dans le club.
                </p>
              </div>

              <div className="py-4 text-center">
                <div className="relative inline-flex items-center justify-center">
                  <div className="text-4xl font-extrabold text-gray-900">{operationalRate}%</div>
                </div>
                <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden mt-3 border border-gray-200">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${operationalRate}%` }} 
                  />
                </div>
                <p className="text-xs font-semibold text-gray-600 mt-2">
                  {operationalUnits} sur {totalStockUnits} unités prêtes pour l'entraînement
                </p>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>En stock disponible :</span>
                  <strong className="text-emerald-700">{availableCount} u.</strong>
                </div>
                <div className="flex justify-between">
                  <span>Sous maintenance :</span>
                  <strong className="text-amber-700">{maintenanceCount} u.</strong>
                </div>
                <div className="flex justify-between">
                  <span>Hors service :</span>
                  <strong className="text-rose-700">{outOfServiceCount} u.</strong>
                </div>
              </div>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Equipment Usage Frequency */}
            <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                    <TrendingUp className="text-blue-600" />
                    Fréquence d'Utilisation du Matériel
                  </h3>
                  <p className="text-xs text-gray-500">
                    Volume d'équipements sollicités par les coachs pour les séances
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs self-start sm:self-auto">
                  <button
                    onClick={() => setFrequencyViewMode('item')}
                    className={`px-2.5 py-1 rounded font-bold transition-all ${
                      frequencyViewMode === 'item' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Par Matériel
                  </button>
                  <button
                    onClick={() => setFrequencyViewMode('category')}
                    className={`px-2.5 py-1 rounded font-bold transition-all ${
                      frequencyViewMode === 'category' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Par Catégorie
                  </button>
                </div>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={frequencyViewMode === 'item' ? topUsedEquipments : categoryUsageData}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis 
                      type="category" 
                      dataKey={frequencyViewMode === 'item' ? 'name' : 'category'} 
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      width={120}
                    />
                    <RechartsTooltip 
                      formatter={(value: any) => [`${value} unités demandées`, 'Volume sollicité']}
                      contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', borderColor: '#e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                    />
                    <Bar 
                      dataKey="totalRequestedUnits" 
                      fill="#3b82f6" 
                      radius={[0, 6, 6, 0]} 
                      name="Quantité demandée"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="text-[11px] text-gray-400 italic text-center">
                * Basé sur les demandes d'équipements soumises par les coachs pour les entraînements et matchs.
              </p>
            </Card>

            {/* Chart 2: Maintenance Status Distribution */}
            <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <PieIcon className="text-emerald-600" />
                  Répartition par Statut & Maintenance
                </h3>
                <p className="text-xs text-gray-500">
                  Ventilation globale des {totalQuantity} unités d'équipements enregistrées
                </p>
              </div>

              <div className="h-72 w-full flex items-center justify-center">
                {maintenanceStatusData.length === 0 ? (
                  <p className="text-gray-400 text-xs">Aucun équipement en stock</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={maintenanceStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={4}
                        dataKey="value"
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        labelLine={false}
                      >
                        {maintenanceStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        formatter={(value: any) => [`${value} unités`, 'Stock']}
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', borderColor: '#e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                <div className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center justify-between">
                  <span className="font-semibold text-emerald-800">Disponible</span>
                  <span className="font-black text-emerald-900">{availableCount} u.</span>
                </div>
                <div className="p-2.5 bg-amber-50/50 rounded-xl border border-amber-100 flex items-center justify-between">
                  <span className="font-semibold text-amber-800">Maintenance</span>
                  <span className="font-black text-amber-900">{maintenanceCount} u.</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Maintenance Action Table / Incident Alerts */}
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <Wrench className="text-amber-600" />
                  Suivi des Équipements en Maintenance & Signaleries
                </h3>
                <p className="text-xs text-gray-500">
                  Matériel nécessitant révision, gonflage, réparation ou remplacement
                </p>
              </div>
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
                {attentionItems.length} article(s) à traiter
              </span>
            </div>

            {attentionItems.length === 0 ? (
              <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="font-bold text-gray-800 text-sm">Tout le matériel est opérationnel !</p>
                <p className="text-xs text-gray-500">Aucun équipement n'est actuellement marqué en maintenance ou hors service.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                {attentionItems.map(eq => (
                  <div key={eq.id} className="p-4 bg-white hover:bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 text-sm">{eq.name}</span>
                        {getStatusBadge(eq.status)}
                        <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-medium">
                          {eq.category}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Quantité concernée: <strong>{eq.quantity}</strong> • Lieu: {eq.location || 'Stock principal'} • Dernier contrôle: {eq.last_inspection_date || 'Non renseigné'}
                      </p>
                      {eq.description && (
                        <p className="text-xs italic text-amber-800 bg-amber-50/50 p-1.5 rounded border border-amber-100/50">
                          "{eq.description}"
                        </p>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          onClick={() => {
                            updateEquipment({
                              equipmentId: eq.id,
                              equipmentData: {
                                name: eq.name,
                                description: eq.description,
                                quantity: eq.quantity,
                                status: 'Disponible',
                                category: eq.category,
                                location: eq.location,
                                brand: eq.brand,
                                purchase_date: eq.purchase_date,
                                last_inspection_date: new Date().toISOString().split('T')[0]
                              },
                              token: token!
                            }).then(() => {
                              toast.success(`"${eq.name}" remis en service (Disponible)`);
                              queryClient.invalidateQueries({ queryKey: ['equipments'] });
                            });
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                        >
                          <CheckCircle2 size={14} className="mr-1" /> Marquer Disponible
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* MODAL: COACH NEW REQUEST */}
      {showNewRequestModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <Card className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h2 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
                <Dumbbell className="text-blue-600" />
                Nouvelle Demande d'Équipements
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setShowNewRequestModal(false)}>
                <X size={18} />
              </Button>
            </div>

            <form onSubmit={handleSubmitRequestForm} className="space-y-5">
              {/* Session linkage */}
              <div>
                <Label htmlFor="session_select" className="font-bold text-gray-800">
                  Séance / Entraînement concerné (Optionnel)
                </Label>
                <select
                  id="session_select"
                  value={requestSessionId}
                  onChange={(e) => setRequestSessionId(e.target.value)}
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white mt-1"
                >
                  <option value="">Sélectionner une séance...</option>
                  <option value="other">Autre / Entraînement spécifique non répertorié</option>
                  {availableSessions?.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({new Date(s.session_date).toLocaleDateString('fr-FR')}) - {s.location || 'Stade'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Items Selection */}
              <div className="space-y-3">
                <Label className="font-bold text-gray-800 flex items-center justify-between">
                  <span>Sélectionnez les équipements dans le catalogue :</span>
                  <span className="text-xs text-blue-600 font-normal">{selectedItems.length} équipement(s) choisi(s)</span>
                </Label>

                {/* Selected Items summary list */}
                {selectedItems.length > 0 && (
                  <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 space-y-2">
                    <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">Matériel dans votre panier :</p>
                    <div className="space-y-2">
                      {selectedItems.map((item) => (
                        <div key={item.equipment_id} className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-gray-200 text-sm">
                          <span className="font-bold text-gray-800">{item.equipment_name}</span>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-gray-500">Qté:</span>
                              <input
                                type="number"
                                min="1"
                                value={item.requested_quantity}
                                onChange={(e) => handleQuantityChangeInRequest(item.equipment_id, Number(e.target.value))}
                                className="w-16 h-8 px-2 border border-gray-300 rounded text-center text-xs font-bold"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveItemFromRequest(item.equipment_id)}
                              className="text-gray-400 hover:text-rose-600 p-1"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stock Quick Selector list */}
                <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100 bg-gray-50/30">
                  {equipments?.filter(e => e.status === 'Disponible' && e.quantity > 0).map((eq) => {
                    const isSelected = selectedItems.some(i => i.equipment_id === eq.id);
                    return (
                      <div key={eq.id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                        <div>
                          <p className="font-bold text-sm text-gray-900">{eq.name}</p>
                          <p className="text-xs text-gray-500">Catégorie: {eq.category || 'Général'} — Stock: <strong className="text-emerald-700">{eq.quantity} disponibles</strong></p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={isSelected ? "outline" : "default"}
                          onClick={() => handleAddItemToRequest(eq)}
                          className={isSelected ? "text-xs border-blue-300 bg-blue-50 text-blue-700" : "text-xs bg-blue-600 text-white"}
                        >
                          {isSelected ? 'Ajouter +1' : '+ Choisir'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Coach notes */}
              <div>
                <Label htmlFor="request_notes" className="font-bold text-gray-800">Précisions ou consignes particulières</Label>
                <textarea
                  id="request_notes"
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  placeholder="Ex: Besoin d'extra chasubles de couleur rouge pour l'équipe B."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white mt-1"
                  rows={2}
                />
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
                <Button type="button" variant="outline" onClick={() => setShowNewRequestModal(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmittingRequest} className="bg-blue-600 hover:bg-blue-700 text-white font-bold">
                  {isSubmittingRequest ? 'Envoi...' : 'Transmettre la demande'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* MODAL: ADMIN APPROVAL (Step 2) */}
      {approvingRequest && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <Card className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="text-emerald-600" />
                Valider l'octroi d'équipements
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setApprovingRequest(null)}>
                <X size={18} />
              </Button>
            </div>

            <p className="text-xs text-gray-600">
              Vérifiez le stock disponible et ajustez au besoin la quantité octroyée pour le coach <strong>{approvingRequest.coach_name}</strong>.
            </p>

            <div className="space-y-3 max-h-60 overflow-y-auto p-1">
              {adminAllocatedItems.map((item, idx) => {
                const stockItem = equipments?.find(e => e.id === item.equipment_id);
                return (
                  <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1.5">
                    <div className="font-bold text-gray-900 flex justify-between">
                      <span>{item.equipment_name}</span>
                      <span className="text-gray-500 font-normal">En stock: <strong>{stockItem?.quantity ?? '?'}</strong></span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-gray-600">Quantité demandée: <strong>{item.requested_quantity}</strong></span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-blue-900">Quantité octroyée:</span>
                        <input
                          type="number"
                          min="0"
                          value={item.allocated_quantity}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setAdminAllocatedItems(prev => prev.map((it, i) => i === idx ? { ...it, allocated_quantity: val } : it));
                          }}
                          className="w-16 h-8 border border-gray-300 rounded text-center font-bold text-sm bg-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => setApprovingRequest(null)}>
                Annuler
              </Button>
              <Button onClick={handleConfirmApproval} disabled={isUpdatingRequest} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {isUpdatingRequest ? 'Validation...' : 'Valider & Octroyer le matériel'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: ADMIN INSPECTION / RESTITUTION CONTROL (Step 4) */}
      {inspectingRequest && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <Card className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="text-blue-600" />
                Contrôle de Restitution du Matériel
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setInspectingRequest(null)}>
                <X size={18} />
              </Button>
            </div>

            <p className="text-xs text-gray-600">
              Contrôlez l'état des équipements remis par le coach <strong>{inspectingRequest.coach_name}</strong>. En cas de matériel absent ou abîmé, sélectionnez l'état correspondant pour créer un signalement d'incident.
            </p>

            <div className="space-y-3 max-h-72 overflow-y-auto p-1">
              {adminInspectItems.map((item, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2">
                  <div className="font-bold text-gray-900 flex justify-between">
                    <span>{item.equipment_name}</span>
                    <span className="text-blue-700">Octroyé: {item.allocated_quantity}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[11px] text-gray-500 font-semibold block mb-0.5">Quantité restituée :</label>
                      <input
                        type="number"
                        min="0"
                        max={item.allocated_quantity}
                        value={item.returned_quantity}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setAdminInspectItems(prev => prev.map((it, i) => i === idx ? { ...it, returned_quantity: val } : it));
                        }}
                        className="w-full h-8 border border-gray-300 rounded px-2 font-bold bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-gray-500 font-semibold block mb-0.5">État / Signalement :</label>
                      <select
                        value={item.condition_on_return}
                        onChange={(e: any) => {
                          const val = e.target.value;
                          setAdminInspectItems(prev => prev.map((it, i) => i === idx ? { ...it, condition_on_return: val } : it));
                        }}
                        className="w-full h-8 border border-gray-300 rounded px-2 font-bold bg-white text-xs"
                      >
                        <option value="ok">✅ Intact (Conforme)</option>
                        <option value="missing">❌ Absent / Perdu</option>
                        <option value="damaged">⚠️ Détérioré / Abîmé</option>
                        <option value="broken">💥 Complètement cassé</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <Label htmlFor="admin_notes_input" className="font-bold text-gray-800 text-xs">
                Rapport de contrôle / Remarques d'incident
              </Label>
              <textarea
                id="admin_notes_input"
                value={adminInspectNotes}
                onChange={(e) => setAdminInspectNotes(e.target.value)}
                placeholder="Ex: 1 ballon crevé pendant l'entraînement, restants en bon état."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs bg-white mt-1"
                rows={2}
              />
            </div>

            <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
              <Button variant="outline" onClick={() => setInspectingRequest(null)}>
                Annuler
              </Button>
              <Button onClick={handleConfirmInspection} disabled={isUpdatingRequest} className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs">
                {isUpdatingRequest ? 'Enregistrement...' : 'Valider le contrôle et la restitution'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Equipment Deletion Confirmation Modal */}
      {equipmentToDelete && (
        <ConfirmationDialog
          title="Retirer du stock"
          message={`Êtes-vous sûr de vouloir supprimer définitivement l'équipement "${equipmentToDelete.name}" de l'inventaire ?`}
          onConfirm={() => handleDelete(equipmentToDelete.id)}
          onCancel={() => setEquipmentToDelete(null)}
          isPending={isDeleting}
        />
      )}
    </div>
  );
}
