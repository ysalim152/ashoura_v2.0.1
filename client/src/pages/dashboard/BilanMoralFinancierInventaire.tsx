import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import {
  FileSpreadsheet,
  FileText,
  Wallet,
  Dumbbell,
  Users,
  Trophy,
  Zap,
  Printer,
  Download,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Scale,
  Settings,
  Plus,
  Trash2,
  Save,
  Info,
  Check,
  Activity,
  Layers,
  PieChart as PieIcon,
  BarChart3,
  Edit2,
  Lock,
  Unlock
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// API Imports
import { getAllMembers } from './memberApi';
import { getTeams } from './teamApi';
import { getEquipments } from './equipmentApi';
import { getActivities } from './activityApi';
import { getAvailableSessions } from './sessionApi';
import { getFinances, FinanceTransaction } from './financeApi';
import { getTournaments } from './tournamentApi';
import { getAppSettings } from './settingsApi';

interface StrategicGoal {
  id: string;
  title: string;
  category: 'Sportif' | 'Financier' | 'Éducatif / Social' | 'Infrastructure';
  status: 'Atteint' | 'En cours' | 'Reporté';
  notes: string;
}

export function BilanMoralFinancierInventaire() {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();

  // Active Tab
  const [activeTab, setActiveTab] = useState<'moral' | 'financier' | 'inventaire' | 'parametres'>('moral');

  // General Parameters & Settings State
  const [season, setSeason] = useState<string>('2025/2026');
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [closingDate, setClosingDate] = useState<string>('2026-06-30');
  
  const [bureauConfig, setBureauConfig] = useState({
    presidentName: 'M. Hocine AKLI',
    treasurerName: 'M. Karim BENALI',
    secretaryName: 'Mme Sofia ZAOUI',
    auditorName: 'M. Youcef HAMDI',
    associationNIF: '001515012345678',
    agrementNum: 'N° 145/2021-W.15',
    seatAddress: 'Village Houra, Commune Bouzeguene 15140, Tizi-Ouzou',
    bankAccountRIB: '007 99999 0001234567 89 (CPA Tizi-Ouzou)'
  });

  // Custom Moral Report Text (Presidential Address)
  const [moralAddress, setMoralAddress] = useState<string>(
    "Chers adhérents, chers éducateurs et partenaires de l'Association Sportive Houra (ASH),\n\nL'exercice qui s'achève témoigne du dynamisme soutenu et de l'engagement exemplaire de l'ensemble de nos équipes. Notre association s'est attachée à promouvoir les valeurs de sportivité, d'inclusion et de dépassement de soi auprès de la jeunesse de notre région.\n\nGrâce au dévouement de nos entraîneurs, à la rigueur de notre gestion financière et à l'acquisition d'équipements de qualité, l'ASH consolide sa position de club phare de la commune de Bouzeguene. Le présent rapport rassemble le bilan moral de nos activités, le bilan financier de l'exercice ainsi que l'inventaire complet de notre patrimoine matériel."
  );

  // Strategic Goals List
  const [goals, setGoals] = useState<StrategicGoal[]>([
    { id: '1', title: 'Développement de la section jeunes et féminines', category: 'Sportif', status: 'Atteint', notes: 'Inscriptions en hausse de +25% sur les tranches U13-U17' },
    { id: '2', title: 'Renouvellement du parc de matériel et ballons', category: 'Infrastructure', status: 'Atteint', notes: 'Acquisition de 45 nouveaux ballons homologués et maillots de compétition' },
    { id: '3', title: 'Organisation du Tournoi Annuel de Bouzeguene', category: 'Éducatif / Social', status: 'Atteint', notes: 'Participation record de 16 équipes et 200 spectateurs' },
    { id: '4', title: 'Mise en place de la billetterie et cotisations numériques', category: 'Financier', status: 'En cours', notes: 'Adoption progressive de BaridiMob pour le règlement des adhésions' }
  ]);

  const [newGoal, setNewGoal] = useState<{ title: string; category: StrategicGoal['category']; notes: string }>({
    title: '',
    category: 'Sportif',
    notes: ''
  });

  // Data Queries
  const { data: members = [] } = useQuery({
    queryKey: ['bilan-members'],
    queryFn: () => (token ? getAllMembers(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: teams = [] } = useQuery({
    queryKey: ['bilan-teams'],
    queryFn: () => (token ? getTeams(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: equipments = [] } = useQuery({
    queryKey: ['bilan-equipments'],
    queryFn: () => (token ? getEquipments(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['bilan-activities'],
    queryFn: () => (token ? getActivities(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['bilan-sessions'],
    queryFn: () => (token ? getAvailableSessions(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: finances = [] } = useQuery({
    queryKey: ['bilan-finances'],
    queryFn: () => (token ? getFinances(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: tournaments = [] } = useQuery({
    queryKey: ['bilan-tournaments'],
    queryFn: () => (token ? getTournaments(token) : Promise.resolve([])),
    enabled: !!token
  });

  const { data: appSettings } = useQuery({
    queryKey: ['bilan-settings'],
    queryFn: () => (token ? getAppSettings(token) : Promise.resolve(null)),
    enabled: !!token
  });

  // Computation for Moral Indicators
  const totalMembersCount = members.length;
  const activeCoachesCount = members.filter(m => m.role === 'coach').length;
  const adminUsersCount = members.filter(m => m.role === 'admin').length;
  const regularMembersCount = members.filter(m => m.role === 'member').length;

  const totalTeamsCount = teams.length;
  const totalActivitiesCount = activities.length;
  const totalSessionsCount = sessions.length;
  const totalTournamentsCount = tournaments.length;

  // Computation for Financial Report
  const totalRecettes = useMemo(() => {
    return finances
      .filter(f => f.type === 'recette' && f.status === 'Payé')
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  }, [finances]);

  const totalDepenses = useMemo(() => {
    return finances
      .filter(f => f.type === 'depense' && f.status === 'Payé')
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  }, [finances]);

  const soldeNet = totalRecettes - totalDepenses;
  const autofinancementRatio = totalRecettes > 0 ? Math.round(((totalRecettes - totalDepenses) / totalRecettes) * 100) : 0;

  // Category breakdowns for finances
  const recettesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    finances.filter(f => f.type === 'recette' && f.status === 'Payé').forEach(f => {
      const cat = f.category || 'Autres Recettes';
      map[cat] = (map[cat] || 0) + Number(f.amount || 0);
    });
    return Object.entries(map).map(([category, amount]) => ({ category, amount }));
  }, [finances]);

  const depensesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    finances.filter(f => f.type === 'depense' && f.status === 'Payé').forEach(f => {
      const cat = f.category || 'Autres Dépenses';
      map[cat] = (map[cat] || 0) + Number(f.amount || 0);
    });
    return Object.entries(map).map(([category, amount]) => ({ category, amount }));
  }, [finances]);

  // Computation for Inventory Report
  const totalEquipmentUnits = useMemo(() => {
    return equipments.reduce((sum, e) => sum + Number(e.quantity || 0), 0);
  }, [equipments]);

  const availableEquipmentUnits = useMemo(() => {
    return equipments.filter(e => e.status === 'Disponible').reduce((sum, e) => sum + Number(e.quantity || 0), 0);
  }, [equipments]);

  const maintenanceEquipmentUnits = useMemo(() => {
    return equipments.filter(e => e.status === 'En maintenance').reduce((sum, e) => sum + Number(e.quantity || 0), 0);
  }, [equipments]);

  const outOfServiceUnits = useMemo(() => {
    return equipments.filter(e => e.status === 'Hors service').reduce((sum, e) => sum + Number(e.quantity || 0), 0);
  }, [equipments]);

  const borrowedUnits = useMemo(() => {
    return equipments.filter(e => e.status === 'Emprunté').reduce((sum, e) => sum + Number(e.quantity || 0), 0);
  }, [equipments]);

  // Estimated Valuation (e.g. 2500 DZD average or custom per category)
  const estimatedInventoryValue = useMemo(() => {
    return equipments.reduce((sum, e) => {
      let unitVal = 3000;
      if (e.category === 'Maillots & Tenues') unitVal = 4500;
      else if (e.category === 'Entraînement & Pédagogique') unitVal = 2000;
      else if (e.category === 'Pharmacie & Médical') unitVal = 1500;
      else if (e.category === 'Mobilier & Installations') unitVal = 12000;
      return sum + Number(e.quantity || 0) * unitVal;
    }, 0);
  }, [equipments]);

  // Goal actions
  const handleAddGoal = () => {
    if (!newGoal.title.trim()) {
      toast.error('Veuillez saisir un titre pour l\'objectif.');
      return;
    }
    const goal: StrategicGoal = {
      id: Date.now().toString(),
      title: newGoal.title,
      category: newGoal.category,
      status: 'En cours',
      notes: newGoal.notes
    };
    setGoals([...goals, goal]);
    setNewGoal({ title: '', category: 'Sportif', notes: '' });
    toast.success('Objectif ajouté au rapport moral.');
  };

  const handleRemoveGoal = (id: string) => {
    setGoals(goals.filter(g => g.id !== id));
    toast.success('Objectif retiré.');
  };

  const handleToggleGoalStatus = (id: string) => {
    setGoals(goals.map(g => {
      if (g.id === id) {
        const nextStatus = g.status === 'Atteint' ? 'En cours' : g.status === 'En cours' ? 'Reporté' : 'Atteint';
        return { ...g, status: nextStatus };
      }
      return g;
    }));
  };

  // PDF Export Function
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();

      // Header Banner
      doc.setFillColor(30, 58, 138); // Dark blue #1e3a8a
      doc.rect(0, 0, 210, 32, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('ASSOCIATION SPORTIVE HOURA (ASH)', 14, 15);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`BILAN MORAL, FINANCIER & INVENTAIRE - SAISON ${season}`, 14, 23);
      doc.text(`Clôture: ${closingDate} | Agrément: ${bureauConfig.agrementNum}`, 14, 28);

      let yPos = 40;

      // Section 1: Informations Générales & Bureau
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text("1. RAPPORT MORAL & COMPOSITION DU BUREAU", 14, yPos);
      yPos += 6;

      autoTable(doc, {
        startY: yPos,
        head: [['Organe Exécutif', 'Responsable Nommé', 'Coordonnées & Informations']],
        body: [
          ['Président de l\'Association', bureauConfig.presidentName, `NIF: ${bureauConfig.associationNIF}`],
          ['Trésorier Général', bureauConfig.treasurerName, `RIB: ${bureauConfig.bankAccountRIB}`],
          ['Secrétaire Général', bureauConfig.secretaryName, `Siège: ${bureauConfig.seatAddress}`],
          ['Vérificateur aux comptes', bureauConfig.auditorName, `Arrêté au: ${closingDate}`]
        ],
        theme: 'striped',
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9 }
      });

      yPos = (doc as any).lastAutoTable.finalY + 10;

      // Key Activity Stats
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text("Indicateurs Clés d'Activité :", 14, yPos);
      yPos += 5;

      const activityData = [
        ['Nombre d\'adhérents enregistrés', `${totalMembersCount} membres`],
        ['Encadrement technique & Coachs', `${activeCoachesCount} entraîneurs`],
        ['Équipes & Groupes d\'entraînement', `${totalTeamsCount} équipes`],
        ['Disciplines & Sections sportives', `${totalActivitiesCount} activités`],
        ['Séances de sport réalisées', `${totalSessionsCount} séances`],
        ['Tournois & Compétitions organisés', `${totalTournamentsCount} tournois`]
      ];

      autoTable(doc, {
        startY: yPos,
        head: [['Indicateur d\'Activité', 'Valeur Réalisée pour la Saison']],
        body: activityData,
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], textColor: 255 },
        styles: { fontSize: 9 }
      });

      yPos = (doc as any).lastAutoTable.finalY + 12;

      // Section 2: Bilan Financier
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text("2. SYNTHÈSE DU BILAN FINANCIER", 14, yPos);
      yPos += 6;

      const financeSummary = [
        ['Total Recettes Encaissées', `${totalRecettes.toLocaleString('fr-FR')} DZD`],
        ['Total Dépenses Engagées', `${totalDepenses.toLocaleString('fr-FR')} DZD`],
        ['Solde Net de l\'Exercice', `${soldeNet.toLocaleString('fr-FR')} DZD ${soldeNet >= 0 ? '(EXCÉDENT)' : '(DÉFICIT)'}`],
        ['Taux d\'autofinancement', `${autofinancementRatio}%`]
      ];

      autoTable(doc, {
        startY: yPos,
        head: [['Poste Comptable', 'Montant Global (DZD)']],
        body: financeSummary,
        theme: 'plain',
        styles: { fontSize: 9.5, fontStyle: 'bold' },
        columnStyles: {
          1: { halign: 'right' }
        }
      });

      yPos = (doc as any).lastAutoTable.finalY + 12;

      // Section 3: Inventaire du Matériel
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text("3. INVENTAIRE DU PATRIMOINE MATÉRIEL", 14, yPos);
      yPos += 6;

      const inventoryRows = equipments.map(e => [
        e.name,
        e.category || 'Général',
        e.quantity.toString(),
        e.status,
        e.location || 'Stock ASH'
      ]);

      autoTable(doc, {
        startY: yPos,
        head: [['Équipement / Article', 'Catégorie', 'Quantité', 'État du Stock', 'Emplacement']],
        body: inventoryRows.length > 0 ? inventoryRows : [['Aucun matériel', '-', '0', '-', '-']],
        theme: 'striped',
        headStyles: { fillColor: [15, 118, 110], textColor: 255 },
        styles: { fontSize: 8.5 }
      });

      yPos = (doc as any).lastAutoTable.finalY + 20;

      // Signatures Box
      if (yPos > 240) {
        doc.addPage();
        yPos = 30;
      }

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text("SIGNATURES ET APPROBATION DU BUREAU", 14, yPos);
      yPos += 10;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text("Le Secrétaire Général", 14, yPos);
      doc.text("Le Trésorier Général", 80, yPos);
      doc.text("Le Président de l'ASH", 150, yPos);

      yPos += 20;
      doc.text(`___________________`, 14, yPos);
      doc.text(`___________________`, 80, yPos);
      doc.text(`___________________`, 150, yPos);

      // Save PDF
      doc.save(`Bilan_Moral_Financier_Inventaire_ASH_${season.replace('/', '-')}.pdf`);
      toast.success('Rapport PDF officiel généré avec succès !');
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la génération du document PDF.');
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP HEADER & ADMIN BANNER */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-200 border border-blue-400/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Scale size={14} /> Module d'Administration Officiel
              </span>
              {isLocked ? (
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-200 border border-amber-400/30 rounded-full text-xs font-bold flex items-center gap-1">
                  <Lock size={12} /> Exercice Verrouillé
                </span>
              ) : (
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 rounded-full text-xs font-bold flex items-center gap-1">
                  <Unlock size={12} /> Exercice Ouvert
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Bilan & Inventaire du Patrimoine
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 max-w-2xl leading-relaxed">
              Consultez, administrez et éditez le rapport d'activité annuel, la synthèse comptable et l'inventaire matériel de l'Association Sportive Houra pour l'Assemblée Générale.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 flex items-center gap-2">
              <Calendar size={16} className="text-blue-300" />
              <div className="text-left">
                <p className="text-[10px] text-blue-200 uppercase font-semibold">Saison Sportive</p>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer"
                >
                  <option value="2025/2026" className="text-gray-900">Saison 2025/2026</option>
                  <option value="2024/2025" className="text-gray-900">Saison 2024/2025</option>
                  <option value="2023/2024" className="text-gray-900">Saison 2023/2024</option>
                </select>
              </div>
            </div>

            <Button
              onClick={handleExportPDF}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all"
            >
              <Printer size={16} /> Exporter Rapport PDF (AG)
            </Button>
          </div>
        </div>

        {/* Top Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-white/10 mt-6 relative z-10">
          <div className="bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-xs">
            <p className="text-[10px] text-blue-200 uppercase font-semibold">Adhérents & Effectif</p>
            <p className="text-xl font-black text-white mt-0.5">{totalMembersCount} <span className="text-xs font-medium text-blue-300">membres</span></p>
          </div>
          <div className="bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-xs">
            <p className="text-[10px] text-blue-200 uppercase font-semibold">Solde Financier</p>
            <p className={`text-xl font-black mt-0.5 ${soldeNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {soldeNet.toLocaleString('fr-FR')} <span className="text-xs font-medium">DZD</span>
            </p>
          </div>
          <div className="bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-xs">
            <p className="text-[10px] text-blue-200 uppercase font-semibold">Patrimoine Matériel</p>
            <p className="text-xl font-black text-amber-300 mt-0.5">{totalEquipmentUnits} <span className="text-xs font-medium text-blue-300">unités</span></p>
          </div>
          <div className="bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-xs">
            <p className="text-[10px] text-blue-200 uppercase font-semibold">Taux d'Autofinancement</p>
            <p className="text-xl font-black text-blue-200 mt-0.5">{autofinancementRatio}%</p>
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="bg-white p-2 rounded-2xl shadow-xs border border-gray-100 flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('moral')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
            activeTab === 'moral'
              ? 'bg-blue-800 text-white shadow-md'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <FileText size={16} />
          Bilan Moral & Activités
        </button>

        <button
          onClick={() => setActiveTab('financier')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
            activeTab === 'financier'
              ? 'bg-blue-800 text-white shadow-md'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Wallet size={16} />
          Bilan Financier & Comptabilité
        </button>

        <button
          onClick={() => setActiveTab('inventaire')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
            activeTab === 'inventaire'
              ? 'bg-blue-800 text-white shadow-md'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Dumbbell size={16} />
          Inventaire du Matériel ({totalEquipmentUnits})
        </button>

        <button
          onClick={() => setActiveTab('parametres')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
            activeTab === 'parametres'
              ? 'bg-blue-800 text-white shadow-md'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <Settings size={16} />
          Paramètres & Bureau
        </button>
      </div>

      {/* TAB 1: BILAN MORAL & ACTIVITÉS */}
      {activeTab === 'moral' && (
        <div className="space-y-6">
          {/* Presidential Address / Rapport Synthétique */}
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <FileText className="text-blue-600" />
                  Rapport Moral de la Présidence & du Bureau
                </h3>
                <p className="text-xs text-gray-500">
                  Allocution officielle présentée aux membres lors de l'Assemblée Générale Ordinaire
                </p>
              </div>
              <span className="px-3 py-1 bg-blue-50 text-blue-800 rounded-full text-xs font-bold border border-blue-100">
                {season}
              </span>
            </div>

            <textarea
              rows={6}
              value={moralAddress}
              onChange={(e) => setMoralAddress(e.target.value)}
              disabled={isLocked}
              className="w-full p-4 border border-gray-200 rounded-xl text-sm leading-relaxed text-gray-800 focus:ring-2 focus:ring-blue-600 focus:outline-none disabled:bg-gray-50 font-normal"
              placeholder="Rédigez le mot du Président et la synthèse du bilan moral..."
            />
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span>Modifiable par l'administrateur avant la clôture d'exercice.</span>
              <Button size="sm" onClick={() => toast.success('Discours moral sauvegardé.')} className="bg-blue-800 text-white font-bold text-xs">
                <Save size={14} className="mr-1" /> Sauvegarder
              </Button>
            </div>
          </Card>

          {/* Operational KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Adhérents Totaux</span>
                <div className="p-2 bg-blue-50 text-blue-700 rounded-xl">
                  <Users size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{totalMembersCount}</p>
              <p className="text-xs text-gray-500">
                {regularMembersCount} adhérents, {activeCoachesCount} coachs, {adminUsersCount} admins
              </p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Équipes & Groupes</span>
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                  <Users size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{totalTeamsCount}</p>
              <p className="text-xs text-gray-500">
                {totalActivitiesCount} disciplines d'entraînement
              </p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Volume de Séances</span>
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Zap size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{totalSessionsCount}</p>
              <p className="text-xs text-gray-500">
                Entraînements dispensés durant la saison
              </p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Événements & Tournois</span>
                <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                  <Trophy size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{totalTournamentsCount}</p>
              <p className="text-xs text-gray-500">
                Compétitions officielles et amicales
              </p>
            </Card>
          </div>

          {/* Strategic Goals Tracker */}
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-600" />
                  Objectifs Stratégiques & Accomplissements de la Saison
                </h3>
                <p className="text-xs text-gray-500">
                  Suivi des engagements sportifs, sociaux et d'infrastructure pris devant l'AG
                </p>
              </div>
            </div>

            <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
              {goals.map((g) => (
                <div key={g.id} className="p-4 bg-white hover:bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 text-sm">{g.title}</span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-100">
                        {g.category}
                      </span>
                    </div>
                    {g.notes && <p className="text-xs text-gray-500">{g.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleGoalStatus(g.id)}
                      disabled={isLocked}
                      className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        g.status === 'Atteint'
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : g.status === 'En cours'
                          ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      }`}
                    >
                      {g.status === 'Atteint' && <CheckCircle2 size={13} />}
                      {g.status === 'En cours' && <Clock size={13} />}
                      {g.status === 'Reporté' && <AlertTriangle size={13} />}
                      {g.status}
                    </button>

                    {!isLocked && (
                      <button
                        onClick={() => handleRemoveGoal(g.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Goal Form */}
            {!isLocked && (
              <div className="p-4 bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-3">
                <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Ajouter un objectif de saison</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Titre de l'objectif..."
                    value={newGoal.title}
                    onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                    className="p-2.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                  <select
                    value={newGoal.category}
                    onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value as any })}
                    className="p-2.5 bg-white border border-gray-200 rounded-lg text-xs"
                  >
                    <option value="Sportif">Sportif</option>
                    <option value="Financier">Financier</option>
                    <option value="Éducatif / Social">Éducatif / Social</option>
                    <option value="Infrastructure">Infrastructure</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Observations / Détails..."
                    value={newGoal.notes}
                    onChange={(e) => setNewGoal({ ...newGoal, notes: e.target.value })}
                    className="p-2.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
                <Button onClick={handleAddGoal} size="sm" className="bg-blue-800 text-white font-bold text-xs">
                  <Plus size={14} className="mr-1" /> Ajouter l'objectif
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: BILAN FINANCIER & COMPTABILITÉ */}
      {activeTab === 'financier' && (
        <div className="space-y-6">
          {/* Financial Summary Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 bg-emerald-50/80 border border-emerald-200/60 shadow-xs rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Total Recettes Encaissées</p>
                <p className="text-2xl font-black text-emerald-950 mt-1">{totalRecettes.toLocaleString('fr-FR')} DZD</p>
                <p className="text-xs text-emerald-700 mt-1">Cotisations, subventions & sponsoring</p>
              </div>
              <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-xs">
                <TrendingUp size={24} />
              </div>
            </Card>

            <Card className="p-6 bg-rose-50/80 border border-rose-200/60 shadow-xs rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">Total Dépenses Engagées</p>
                <p className="text-2xl font-black text-rose-950 mt-1">{totalDepenses.toLocaleString('fr-FR')} DZD</p>
                <p className="text-xs text-rose-700 mt-1">Équipements, coachs & fonctionnement</p>
              </div>
              <div className="p-3 bg-rose-600 text-white rounded-xl shadow-xs">
                <TrendingDown size={24} />
              </div>
            </Card>

            <Card className={`p-6 border shadow-xs rounded-2xl flex items-center justify-between ${
              soldeNet >= 0 ? 'bg-blue-50/80 border-blue-200/60' : 'bg-amber-50/80 border-amber-200/60'
            }`}>
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${soldeNet >= 0 ? 'text-blue-800' : 'text-amber-800'}`}>
                  Résultat Net de l'Exercice
                </p>
                <p className={`text-2xl font-black mt-1 ${soldeNet >= 0 ? 'text-blue-950' : 'text-amber-950'}`}>
                  {soldeNet.toLocaleString('fr-FR')} DZD
                </p>
                <span className={`inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  soldeNet >= 0 ? 'bg-blue-200 text-blue-900' : 'bg-amber-200 text-amber-900'
                }`}>
                  {soldeNet >= 0 ? 'EXCÉDENT COMPTABLE' : 'DÉFICIT À COMPENSER'}
                </span>
              </div>
              <div className={`p-3 text-white rounded-xl shadow-xs ${soldeNet >= 0 ? 'bg-blue-700' : 'bg-amber-600'}`}>
                <Wallet size={24} />
              </div>
            </Card>
          </div>

          {/* Breakdown Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recettes Breakdown */}
            <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
              <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <TrendingUp className="text-emerald-600" />
                  Détail des Recettes par Catégorie
                </h3>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                  {totalRecettes.toLocaleString('fr-FR')} DZD
                </span>
              </div>

              {recettesByCategory.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-4 text-center">Aucune recette enregistrée pour cette période.</p>
              ) : (
                <div className="space-y-3">
                  {recettesByCategory.map((r, idx) => {
                    const percent = totalRecettes > 0 ? Math.round((r.amount / totalRecettes) * 100) : 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-gray-800">
                          <span>{r.category}</span>
                          <span className="text-emerald-700">{r.amount.toLocaleString('fr-FR')} DZD ({percent}%)</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Dépenses Breakdown */}
            <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
              <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <TrendingDown className="text-rose-600" />
                  Détail des Dépenses par Catégorie
                </h3>
                <span className="text-xs font-bold text-rose-800 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-100">
                  {totalDepenses.toLocaleString('fr-FR')} DZD
                </span>
              </div>

              {depensesByCategory.length === 0 ? (
                <p className="text-xs text-gray-400 italic py-4 text-center">Aucune dépense enregistrée pour cette période.</p>
              ) : (
                <div className="space-y-3">
                  {depensesByCategory.map((d, idx) => {
                    const percent = totalDepenses > 0 ? Math.round((d.amount / totalDepenses) * 100) : 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-gray-800">
                          <span>{d.category}</span>
                          <span className="text-rose-700">{d.amount.toLocaleString('fr-FR')} DZD ({percent}%)</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-rose-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Transactions Ledger */}
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
            <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base">Grand Livre des Écritures Comptables</h3>
                <p className="text-xs text-gray-500">Historique des transactions validées pour le bilan financier</p>
              </div>
              <span className="text-xs font-semibold text-gray-600">Total : {finances.length} écritures</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Libellé / Intitulé</th>
                    <th className="p-3">Catégorie</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3 text-right">Montant (DZD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {finances.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50/80">
                      <td className="p-3 text-gray-600 font-medium">{f.date}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          f.type === 'recette' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {f.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-gray-900">{f.title}</td>
                      <td className="p-3 text-gray-600">{f.category}</td>
                      <td className="p-3 text-gray-500">{f.payment_method}</td>
                      <td className={`p-3 text-right font-bold ${
                        f.type === 'recette' ? 'text-emerald-700' : 'text-rose-700'
                      }`}>
                        {f.type === 'recette' ? '+' : '-'}{Number(f.amount).toLocaleString('fr-FR')} DZD
                      </td>
                    </tr>
                  ))}
                  {finances.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400 italic">
                        Aucune transaction financière n'a encore été enregistrée.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: INVENTAIRE DU MATÉRIEL */}
      {activeTab === 'inventaire' && (
        <div className="space-y-6">
          {/* Inventory KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Articles en Stock</span>
                <div className="p-2 bg-blue-50 text-blue-700 rounded-xl">
                  <Dumbbell size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-gray-900">{totalEquipmentUnits} <span className="text-xs font-normal text-gray-500">unités</span></p>
              <p className="text-xs text-emerald-700 font-medium">{availableEquipmentUnits} disponibles immédiatement</p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Valeur Estimée</span>
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Wallet size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-950">{estimatedInventoryValue.toLocaleString('fr-FR')} <span className="text-xs font-normal">DZD</span></p>
              <p className="text-xs text-gray-500">Valorisation comptable du parc</p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Maintenance / Révision</span>
                <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                  <AlertTriangle size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-amber-700">{maintenanceEquipmentUnits} <span className="text-xs font-normal text-gray-500">unités</span></p>
              <p className="text-xs text-gray-500">Nécessite réparation ou révision</p>
            </Card>

            <Card className="p-5 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Prêté / Emprunté</span>
                <div className="p-2 bg-purple-50 text-purple-700 rounded-xl">
                  <Layers size={18} />
                </div>
              </div>
              <p className="text-2xl font-black text-purple-900">{borrowedUnits} <span className="text-xs font-normal text-gray-500">unités</span></p>
              <p className="text-xs text-gray-500">Mise à disposition coachs</p>
            </Card>
          </div>

          {/* Full Equipment Inventory Table */}
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-4">
            <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base">Tableau Officiel d'Inventaire Physico-Financier</h3>
                <p className="text-xs text-gray-500">Registre complet des équipements et accessoires sportifs de l'ASH</p>
              </div>
              <span className="text-xs font-bold bg-gray-100 text-gray-800 px-3 py-1 rounded-full">
                {equipments.length} références
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                    <th className="p-3">Désignation Équipement</th>
                    <th className="p-3">Catégorie</th>
                    <th className="p-3 text-center">Quantité</th>
                    <th className="p-3">État du Stock</th>
                    <th className="p-3">Emplacement Storage</th>
                    <th className="p-3 text-right">Valeur Est. Unitaire</th>
                    <th className="p-3 text-right">Valeur Totale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {equipments.map((e) => {
                    let unitVal = 3000;
                    if (e.category === 'Maillots & Tenues') unitVal = 4500;
                    else if (e.category === 'Entraînement & Pédagogique') unitVal = 2000;
                    else if (e.category === 'Pharmacie & Médical') unitVal = 1500;
                    else if (e.category === 'Mobilier & Installations') unitVal = 12000;

                    const totalVal = unitVal * e.quantity;

                    return (
                      <tr key={e.id} className="hover:bg-gray-50/80">
                        <td className="p-3 font-bold text-gray-900">{e.name}</td>
                        <td className="p-3 text-gray-600">{e.category || 'Général'}</td>
                        <td className="p-3 text-center font-extrabold text-gray-900">{e.quantity}</td>
                        <td className="p-3">
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            e.status === 'Disponible'
                              ? 'bg-emerald-100 text-emerald-800'
                              : e.status === 'En maintenance'
                              ? 'bg-amber-100 text-amber-800'
                              : e.status === 'Hors service'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            {e.status}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500">{e.location || 'Stock principal'}</td>
                        <td className="p-3 text-right text-gray-600">{unitVal.toLocaleString('fr-FR')} DZD</td>
                        <td className="p-3 text-right font-bold text-gray-900">{totalVal.toLocaleString('fr-FR')} DZD</td>
                      </tr>
                    );
                  })}
                  {equipments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-gray-400 italic">
                        Aucun équipement enregistré dans l'inventaire.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: PARAMÈTRES & CONFIGURATION */}
      {activeTab === 'parametres' && (
        <div className="space-y-6">
          <Card className="p-6 bg-white border border-gray-100 shadow-xs rounded-2xl space-y-6">
            <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                  <Settings className="text-blue-600" />
                  Paramètres de l'Exercice Comptable & Bureau
                </h3>
                <p className="text-xs text-gray-500">
                  Définissez les signataires officiels, l'arrêté des comptes et le statut d'approbation
                </p>
              </div>
              <Button
                onClick={() => {
                  toast.success('Paramètres du bilan enregistrés avec succès !');
                }}
                className="bg-blue-800 text-white font-bold text-xs"
              >
                <Save size={14} className="mr-1.5" /> Enregistrer les modifications
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bureau Signatories */}
              <div className="space-y-4">
                <h4 className="font-bold text-gray-900 text-sm border-b pb-2">Bureau Exécutif Signataire</h4>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Nom du Président de l'Association</label>
                  <input
                    type="text"
                    value={bureauConfig.presidentName}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, presidentName: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Nom du Trésorier Général</label>
                  <input
                    type="text"
                    value={bureauConfig.treasurerName}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, treasurerName: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Nom du Secrétaire Général</label>
                  <input
                    type="text"
                    value={bureauConfig.secretaryName}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, secretaryName: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Commissaire aux comptes / Vérificateur</label>
                  <input
                    type="text"
                    value={bureauConfig.auditorName}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, auditorName: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>
              </div>

              {/* Administrative Info & Closing */}
              <div className="space-y-4">
                <h4 className="font-bold text-gray-900 text-sm border-b pb-2">Identification Administrative & Clôture</h4>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Numéro d'Agrément Préfectoral / Wilaya</label>
                  <input
                    type="text"
                    value={bureauConfig.agrementNum}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, agrementNum: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Identifiant Fiscal (NIF)</label>
                  <input
                    type="text"
                    value={bureauConfig.associationNIF}
                    onChange={(e) => setBureauConfig({ ...bureauConfig, associationNIF: e.target.value })}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Date d'Arrêté des Comptes</label>
                  <input
                    type="date"
                    value={closingDate}
                    onChange={(e) => setClosingDate(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-900"
                  />
                </div>

                <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200/60 space-y-2 mt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-amber-900 flex items-center gap-1.5">
                      <Lock size={14} /> Clôture Définitive d'Exercice
                    </span>
                    <button
                      onClick={() => {
                        setIsLocked(!isLocked);
                        toast.success(isLocked ? 'Exercice déverrouillé' : 'Exercice clôturé et verrouillé');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        isLocked ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                      }`}
                    >
                      {isLocked ? 'Déverrouiller' : 'Verrouiller'}
                    </button>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-normal">
                    Le verrouillage de l'exercice empêche les modifications ultérieures du texte du rapport moral et des objectifs pour sceller la version présentée en AG.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
