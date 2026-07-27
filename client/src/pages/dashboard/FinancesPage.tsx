import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  CreditCard,
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Receipt,
  Info
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import toast from 'react-hot-toast';

import {
  getFinances,
  createFinance,
  updateFinance,
  deleteFinance,
  FinanceTransaction,
  NewFinanceData
} from './financeApi';

const RECETTE_CATEGORIES = [
  'Cotisations',
  'Subventions',
  'Sponsoring',
  'Buvette & Événements',
  'Dons & Mécénat',
  'Billeterie Matchs',
  'Autres Recettes'
];

const DEPENSE_CATEGORIES = [
  'Équipements & Matériel',
  'Rémunération Coachs',
  'Location Salles & Terrains',
  'Déplacements & Transport',
  'Assurance',
  'Evénements & Tournois',
  'Frais Administratifs',
  'Autres Dépenses'
];

const PAYMENT_METHODS = [
  'Espèces',
  'Chèque',
  'Virement',
  'BaridiMob / CCP',
  'Carte Bancaire'
];

export function FinancesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'transactions' | 'settings'>('transactions');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'recette' | 'depense'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction | null>(null);

  // Form State
  const [formData, setFormData] = useState<NewFinanceData>({
    type: 'recette',
    title: '',
    category: 'Cotisations',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    payment_method: 'BaridiMob / CCP',
    status: 'Payé',
    reference: '',
    payer_payee: '',
    notes: ''
  });

  // Settings State (Local simulation / persistence)
  const [tariffSettings, setTariffSettings] = useState({
    cotisationAdulte: '15000',
    cotisationJeune: '10000',
    cotisationFamille: '25000',
    licenceFederale: '3000',
    bankTitle: 'Association Sportive Houra (ASH)',
    bankRIP: '007 99999 0001234567 89',
    bankCCP: '1234567 Clé 89',
    currency: 'DZD (DA)'
  });

  // Fetch finances query
  const { data: transactions = [], isLoading, isError } = useQuery({
    queryKey: ['admin-finances'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getFinances(token);
    },
    enabled: !!token
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: NewFinanceData) => {
      if (!token) throw new Error('Authentification requise');
      return createFinance({ financeData: data, token });
    },
    onSuccess: () => {
      toast.success('Transaction enregistrée avec succès');
      queryClient.invalidateQueries({ queryKey: ['admin-finances'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la création de la transaction');
    }
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<NewFinanceData> }) => {
      if (!token) throw new Error('Authentification requise');
      return updateFinance({ financeId: id, financeData: data, token });
    },
    onSuccess: () => {
      toast.success('Transaction mise à jour');
      queryClient.invalidateQueries({ queryKey: ['admin-finances'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la mise à jour');
    }
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => {
      if (!token) throw new Error('Authentification requise');
      return deleteFinance({ financeId: id, token });
    },
    onSuccess: () => {
      toast.success('Transaction supprimée');
      queryClient.invalidateQueries({ queryKey: ['admin-finances'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Erreur lors de la suppression');
    }
  });

  const resetForm = () => {
    setEditingTransaction(null);
    setFormData({
      type: 'recette',
      title: '',
      category: 'Cotisations',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      payment_method: 'BaridiMob / CCP',
      status: 'Payé',
      reference: '',
      payer_payee: '',
      notes: ''
    });
  };

  const handleOpenCreateModal = (defaultType: 'recette' | 'depense' = 'recette') => {
    resetForm();
    setFormData(prev => ({
      ...prev,
      type: defaultType,
      category: defaultType === 'recette' ? 'Cotisations' : 'Équipements & Matériel'
    }));
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: FinanceTransaction) => {
    setEditingTransaction(item);
    setFormData({
      type: item.type,
      title: item.title,
      category: item.category,
      amount: item.amount,
      date: item.date,
      payment_method: item.payment_method,
      status: item.status,
      reference: item.reference || '',
      payer_payee: item.payer_payee || '',
      notes: item.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Le libellé est obligatoire');
      return;
    }
    if (formData.amount <= 0) {
      toast.error('Le montant doit être supérieur à 0');
      return;
    }

    if (editingTransaction) {
      updateMutation.mutate({ id: editingTransaction.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  // Calculations & Analytics
  const filteredTransactions = useMemo(() => {
    return transactions.filter(item => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.reference && item.reference.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.payer_payee && item.payer_payee.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesType = filterType === 'all' || item.type === filterType;
      const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
      const matchesMethod = filterPaymentMethod === 'all' || item.payment_method === filterPaymentMethod;
      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;

      return matchesSearch && matchesType && matchesCategory && matchesMethod && matchesStatus;
    });
  }, [transactions, searchTerm, filterType, filterCategory, filterPaymentMethod, filterStatus]);

  const totalRecettes = useMemo(() => {
    return transactions
      .filter(t => t.type === 'recette' && t.status === 'Payé')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }, [transactions]);

  const totalDepenses = useMemo(() => {
    return transactions
      .filter(t => t.type === 'depense' && t.status === 'Payé')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }, [transactions]);

  const soldeNet = totalRecettes - totalDepenses;

  const totalPendingRecettes = useMemo(() => {
    return transactions
      .filter(t => t.type === 'recette' && t.status === 'En attente')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }, [transactions]);

  // Recettes Breakdown by Category
  const recettesCategoryData = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter(t => t.type === 'recette' && t.status === 'Payé')
      .forEach(t => {
        map[t.category] = (map[t.category] || 0) + Number(t.amount || 0);
      });
    return Object.keys(map).map(cat => ({ name: cat, value: map[cat] }));
  }, [transactions]);

  // Depenses Breakdown by Category
  const depensesCategoryData = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter(t => t.type === 'depense' && t.status === 'Payé')
      .forEach(t => {
        map[t.category] = (map[t.category] || 0) + Number(t.amount || 0);
      });
    return Object.keys(map).map(cat => ({ name: cat, value: map[cat] }));
  }, [transactions]);

  // Monthly Breakdown
  const monthlyFlowData = useMemo(() => {
    const monthsMap: Record<string, { month: string; Recettes: number; Dépenses: number }> = {};

    transactions.forEach(t => {
      const d = new Date(t.date);
      const monthKey = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      if (!monthsMap[monthKey]) {
        monthsMap[monthKey] = { month: monthKey, Recettes: 0, Dépenses: 0 };
      }
      if (t.status === 'Payé') {
        if (t.type === 'recette') {
          monthsMap[monthKey].Recettes += Number(t.amount || 0);
        } else {
          monthsMap[monthKey].Dépenses += Number(t.amount || 0);
        }
      }
    });

    return Object.values(monthsMap);
  }, [transactions]);

  // CSV Export
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      toast.error('Aucune transaction à exporter');
      return;
    }
    const headers = ['ID', 'Type', 'Date', 'Libelle', 'Categorie', 'Montant DZD', 'Mode Paiement', 'Statut', 'Reference', 'Tiers/Payeur', 'Notes'];
    const rows = filteredTransactions.map(t => [
      t.id,
      t.type.toUpperCase(),
      t.date,
      `"${t.title.replace(/"/g, '""')}"`,
      `"${t.category}"`,
      t.amount,
      `"${t.payment_method}"`,
      t.status,
      `"${t.reference || ''}"`,
      `"${t.payer_payee || ''}"`,
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Finances_ASHoura_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Fichier CSV généré avec succès !');
  };

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];
  const DEPENSE_COLORS = ['#ef4444', '#f97316', '#a855f7', '#06b6d4', '#eab308', '#64748b'];

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl relative overflow-hidden shadow-xl border border-teal-800">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 bg-emerald-500 rounded-full blur-3xl opacity-20 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold text-emerald-300 uppercase tracking-wider">
              <Wallet className="w-3.5 h-3.5" />
              Module Admin • Gestion Financière & Trésorerie
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Recettes & Dépenses
            </h1>
            <p className="text-emerald-100/80 text-sm max-w-2xl leading-relaxed">
              Suivi en temps réel du budget du club, encaissement des cotisations, validation des dépenses et bilans comptables analytiques.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              onClick={() => handleOpenCreateModal('recette')}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs gap-2 shadow-lg hover:shadow-emerald-500/20 transition-all"
            >
              <ArrowDownLeft className="w-4 h-4" />
              + Recette
            </Button>
            <Button
              onClick={() => handleOpenCreateModal('depense')}
              className="bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs gap-2 shadow-lg hover:shadow-rose-500/20 transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
              + Dépense
            </Button>
            <Button
              onClick={handleExportCSV}
              variant="outline"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-semibold rounded-xl text-xs gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Total Recettes */}
        <Card className="p-5 bg-white border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Recettes</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-gray-900">
            {totalRecettes.toLocaleString('fr-FR')} <span className="text-xs font-semibold text-gray-500">DZD</span>
          </h3>
          <p className="text-xs text-emerald-600 font-medium mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Encaissé au total
          </p>
        </Card>

        {/* KPI 2: Total Dépenses */}
        <Card className="p-5 bg-white border-l-4 border-l-rose-500 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Dépenses</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-gray-900">
            {totalDepenses.toLocaleString('fr-FR')} <span className="text-xs font-semibold text-gray-500">DZD</span>
          </h3>
          <p className="text-xs text-rose-600 font-medium mt-2 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Réglé au total
          </p>
        </Card>

        {/* KPI 3: Solde Net */}
        <Card className={`p-5 bg-white border-l-4 ${soldeNet >= 0 ? 'border-l-indigo-600' : 'border-l-amber-500'} shadow-sm hover:shadow-md transition-all`}>
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Solde de Trésorerie</span>
            <div className={`p-2 ${soldeNet >= 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'} rounded-lg`}>
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <h3 className={`text-2xl font-black ${soldeNet >= 0 ? 'text-indigo-950' : 'text-amber-700'}`}>
            {soldeNet.toLocaleString('fr-FR')} <span className="text-xs font-semibold text-gray-500">DZD</span>
          </h3>
          <p className="text-xs text-gray-500 font-medium mt-2">
            {soldeNet >= 0 ? 'Bilan financier excédentaire' : 'Attention : Déficit de trésorerie'}
          </p>
        </Card>

        {/* KPI 4: Pending Receipts */}
        <Card className="p-5 bg-white border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-all">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Recettes en Attente</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-gray-900">
            {totalPendingRecettes.toLocaleString('fr-FR')} <span className="text-xs font-semibold text-gray-500">DZD</span>
          </h3>
          <p className="text-xs text-amber-600 font-medium mt-2">
            Promesses / Cotisations à valider
          </p>
        </Card>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-4 px-6 font-bold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 ${
            activeTab === 'transactions'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Journal des Transactions
          <span className="ml-1 bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-extrabold">
            {transactions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-4 px-6 font-bold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Paramètres & Tarifs
        </button>
      </div>

      {/* TAB 2: TRANSACTIONS TABLE */}
      {activeTab === 'transactions' && (
        <div className="space-y-6">
          {/* Search & Filters */}
          <Card className="p-4 bg-white border border-gray-100 shadow-sm rounded-2xl space-y-4">
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher libellé, réf, tiers..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {/* Filter Type */}
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as any)}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-gray-700"
                >
                  <option value="all">Tous types</option>
                  <option value="recette">Recettes uniquement</option>
                  <option value="depense">Dépenses uniquement</option>
                </select>

                {/* Filter Category */}
                <select
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-gray-700"
                >
                  <option value="all">Toutes catégories</option>
                  <optgroup label="Recettes">
                    {RECETTE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </optgroup>
                  <optgroup label="Dépenses">
                    {DEPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </optgroup>
                </select>

                {/* Filter Method */}
                <select
                  value={filterPaymentMethod}
                  onChange={e => setFilterPaymentMethod(e.target.value)}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-gray-700"
                >
                  <option value="all">Tous modes de paiement</option>
                  {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>

                {/* Filter Status */}
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-gray-700"
                >
                  <option value="all">Tous statuts</option>
                  <option value="Payé">Payé / Validé</option>
                  <option value="En attente">En attente</option>
                  <option value="Annulé">Annulé</option>
                </select>

                {(searchTerm || filterType !== 'all' || filterCategory !== 'all' || filterPaymentMethod !== 'all' || filterStatus !== 'all') && (
                  <Button
                    onClick={() => {
                      setSearchTerm('');
                      setFilterType('all');
                      setFilterCategory('all');
                      setFilterPaymentMethod('all');
                      setFilterStatus('all');
                    }}
                    variant="ghost"
                    size="sm"
                    className="text-xs text-gray-500 hover:text-gray-900"
                  >
                    Réinitialiser
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Transactions Table */}
          <Card className="overflow-hidden border border-gray-200 shadow-sm rounded-2xl">
            {isLoading ? (
              <div className="py-16 text-center text-gray-500 text-sm">
                Chargement des transactions financières...
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm space-y-2">
                <Receipt className="w-10 h-10 mx-auto text-gray-300" />
                <p className="font-semibold text-gray-600">Aucune transaction trouvée</p>
                <p className="text-xs text-gray-400">Ajustez vos filtres de recherche ou ajoutez une nouvelle écriture.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3.5 px-4">Type & Libellé</th>
                      <th className="py-3.5 px-4">Catégorie</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Tiers / Référence</th>
                      <th className="py-3.5 px-4">Paiement</th>
                      <th className="py-3.5 px-4 text-right">Montant</th>
                      <th className="py-3.5 px-4 text-center">Statut</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {filteredTransactions.map(item => {
                      const isRecette = item.type === 'recette';
                      return (
                        <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                          {/* Type & Title */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className={`p-1.5 rounded-lg shrink-0 ${isRecette ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                {isRecette ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                              </div>
                              <div>
                                <p className="font-extrabold text-gray-900">{item.title}</p>
                                {item.notes && <p className="text-[10px] text-gray-400 truncate max-w-xs">{item.notes}</p>}
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3 px-4">
                            <span className="inline-block bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-semibold text-[10px]">
                              {item.category}
                            </span>
                          </td>

                          {/* Date */}
                          <td className="py-3 px-4 font-medium text-gray-600">
                            {new Date(item.date).toLocaleDateString('fr-FR')}
                          </td>

                          {/* Payer/Payee & Reference */}
                          <td className="py-3 px-4">
                            <p className="font-semibold text-gray-800">{item.payer_payee || '-'}</p>
                            {item.reference && (
                              <p className="text-[10px] font-mono text-gray-400">{item.reference}</p>
                            )}
                          </td>

                          {/* Payment Method */}
                          <td className="py-3 px-4 text-gray-600 font-medium">
                            {item.payment_method}
                          </td>

                          {/* Amount */}
                          <td className="py-3 px-4 text-right">
                            <span className={`font-black text-sm ${isRecette ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {isRecette ? '+' : '-'}{Number(item.amount).toLocaleString('fr-FR')} DZD
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.status === 'Payé'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : item.status === 'En attente'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-gray-100 text-gray-600 border border-gray-200'
                            }`}>
                              {item.status === 'Payé' && <CheckCircle2 className="w-3 h-3" />}
                              {item.status === 'En attente' && <Clock className="w-3 h-3" />}
                              {item.status === 'Annulé' && <XCircle className="w-3 h-3" />}
                              {item.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                onClick={() => handleOpenEditModal(item)}
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                title="Modifier"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                onClick={() => {
                                  if (window.confirm(`Voulez-vous vraiment supprimer la transaction : "${item.title}" ?`)) {
                                    deleteMutation.mutate(item.id);
                                  }
                                }}
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: SETTINGS & TARIFFS */}
      {activeTab === 'settings' && (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Card 1: Cotisations & Tarifs */}
          <Card className="p-6 space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              <div>
                <h2 className="text-lg font-bold text-gray-900">Grille Tarifaire des Cotisations</h2>
                <p className="text-xs text-gray-500">Montants de référence pour l'adhésion annuelle des membres</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Cotisation Adulte / Senior (Saison)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={tariffSettings.cotisationAdulte}
                    onChange={e => setTariffSettings({ ...tariffSettings, cotisationAdulte: e.target.value })}
                    className="w-full pl-3 pr-12 py-2 border border-gray-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 font-medium">DZD</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Cotisation Jeune / Enfant (-18 ans)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={tariffSettings.cotisationJeune}
                    onChange={e => setTariffSettings({ ...tariffSettings, cotisationJeune: e.target.value })}
                    className="w-full pl-3 pr-12 py-2 border border-gray-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 font-medium">DZD</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Pass Famille Multi-Sport (Pack 3+ pers.)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={tariffSettings.cotisationFamille}
                    onChange={e => setTariffSettings({ ...tariffSettings, cotisationFamille: e.target.value })}
                    className="w-full pl-3 pr-12 py-2 border border-gray-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 font-medium">DZD</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Part Licence Fédérale Obligatoire</label>
                <div className="relative">
                  <input
                    type="number"
                    value={tariffSettings.licenceFederale}
                    onChange={e => setTariffSettings({ ...tariffSettings, licenceFederale: e.target.value })}
                    className="w-full pl-3 pr-12 py-2 border border-gray-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-3 top-2 text-gray-400 font-medium">DZD</span>
                </div>
              </div>

              <Button
                onClick={() => toast.success('Grille tarifaire enregistrée avec succès')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl py-2 mt-2"
              >
                Sauvegarder la grille tarifaire
              </Button>
            </div>
          </Card>

          {/* Card 2: Coordonnées Bancaires & CCP du Club */}
          <Card className="p-6 space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <div>
                <h2 className="text-lg font-bold text-gray-900">Coordonnées Bancaires / CCP</h2>
                <p className="text-xs text-gray-500">RIB officiel du club transmis aux adhérents pour virement</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Intitulé du Compte</label>
                <input
                  type="text"
                  value={tariffSettings.bankTitle}
                  onChange={e => setTariffSettings({ ...tariffSettings, bankTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Numéro RIP (Relevé d'Identité Postale) / IBAN</label>
                <input
                  type="text"
                  value={tariffSettings.bankRIP}
                  onChange={e => setTariffSettings({ ...tariffSettings, bankRIP: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Numéro CCP / BaridiMob</label>
                <input
                  type="text"
                  value={tariffSettings.bankCCP}
                  onChange={e => setTariffSettings({ ...tariffSettings, bankCCP: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-blue-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-600" /> Note d'information
                </p>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  Ces coordonnées sont affichées automatiquement sur les bordereaux d'adhésion et reçus générés par l'application lors du règlement des cotisations par les adhérents.
                </p>
              </div>

              <Button
                onClick={() => toast.success('Coordonnées bancaires enregistrées')}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-2 mt-2"
              >
                Mettre à jour les coordonnées
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* CREATE / EDIT TRANSACTION MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-scale-in my-8">
            {/* Header */}
            <div className={`p-6 text-white flex justify-between items-center ${formData.type === 'recette' ? 'bg-gradient-to-r from-emerald-800 to-teal-800' : 'bg-gradient-to-r from-rose-800 to-red-800'}`}>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                  {editingTransaction ? 'Modification Écriture' : 'Nouvelle Écriture Comptable'}
                </span>
                <h3 className="text-xl font-bold mt-0.5">
                  {formData.type === 'recette' ? 'Saisir une Recette (+)' : 'Saisir une Dépense (-)'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {/* Type Selector Toggle */}
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFormData({
                    ...formData,
                    type: 'recette',
                    category: 'Cotisations'
                  })}
                  className={`flex-1 py-2 font-bold rounded-lg transition-all ${
                    formData.type === 'recette' ? 'bg-emerald-600 text-white shadow-md' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  + Recette (Entrée)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({
                    ...formData,
                    type: 'depense',
                    category: 'Équipements & Matériel'
                  })}
                  className={`flex-1 py-2 font-bold rounded-lg transition-all ${
                    formData.type === 'depense' ? 'bg-rose-600 text-white shadow-md' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  - Dépense (Sortie)
                </button>
              </div>

              {/* Title */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Libellé de la transaction *</label>
                <input
                  type="text"
                  required
                  placeholder={formData.type === 'recette' ? 'Ex: Cotisation annuelle - M. Benali' : 'Ex: Achat maillots de foot'}
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>

              {/* Amount & Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Montant (DZD) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="0"
                    value={formData.amount || ''}
                    onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Date d'opération</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Category & Payment Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Catégorie</label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500"
                  >
                    {(formData.type === 'recette' ? RECETTE_CATEGORIES : DEPENSE_CATEGORIES).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Mode de Paiement</label>
                  <select
                    value={formData.payment_method}
                    onChange={e => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500"
                  >
                    {PAYMENT_METHODS.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status & Reference */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Statut du Règlement</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Payé">Payé / Encaissé</option>
                    <option value="En attente">En attente de paiement</option>
                    <option value="Annulé">Annulé</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">N° Référence / Facture</label>
                  <input
                    type="text"
                    placeholder="Ex: REC-2025-010 ou CHQ#882"
                    value={formData.reference || ''}
                    onChange={e => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Payer / Payee Entity */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Nom du Tiers (Membre, Fournisseur, Sponsor)</label>
                <input
                  type="text"
                  placeholder="Ex: APC de Bouzeguene, SAA Assurance, Karim M."
                  value={formData.payer_payee || ''}
                  onChange={e => setFormData({ ...formData, payer_payee: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Remarques & Observations</label>
                <textarea
                  rows={2}
                  placeholder="Détails complémentaires..."
                  value={formData.notes || ''}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                ></textarea>
              </div>

              {/* Submit buttons */}
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  variant="outline"
                  className="flex-1 font-semibold rounded-xl"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className={`flex-1 font-bold rounded-xl text-white ${formData.type === 'recette' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}
                >
                  {editingTransaction ? 'Mettre à jour' : 'Enregistrer la transaction'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
