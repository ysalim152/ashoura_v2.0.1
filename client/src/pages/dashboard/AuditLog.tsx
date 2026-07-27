import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { 
  Loader, 
  ArrowUpDown, 
  RefreshCw, 
  Search, 
  Calendar, 
  Download, 
  Info, 
  Eye, 
  Tag, 
  Database, 
  SlidersHorizontal,
  XCircle,
  User,
  Clock,
  ShieldAlert
} from 'lucide-react';
import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getAuditLogs, AuditLog as AuditLogType } from './auditLogApi';
import { Button } from '../../components/ui/button';
import toast from 'react-hot-toast';

type SortConfig = {
  key: 'user_name' | 'action_type' | 'created_at';
  direction: 'asc' | 'desc';
};

export function AuditLog() {
  const { token } = useAuth();
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'created_at', direction: 'desc' });

  // Filtering state
  const [search, setSearch] = useState('');
  const [actionType, setActionType] = useState('');
  const [targetType, setTargetType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Log detailed inspector modal state
  const [selectedLog, setSelectedLog] = useState<AuditLogType | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['audit-logs', page, sortConfig, search, actionType, targetType, startDate, endDate],
    queryFn: () => {
      if (!token) {
        return Promise.resolve({ 
          logs: [], 
          totalPages: 0, 
          currentPage: 1, 
          totalCount: 0, 
          uniqueActions: [], 
          uniqueTargets: [] 
        });
      }
      return getAuditLogs(token, page, 15, sortConfig.key, sortConfig.direction, {
        search,
        actionType,
        targetType,
        startDate,
        endDate
      });
    },
    enabled: !!token,
    placeholderData: keepPreviousData,
  });

  const logs = data?.logs;
  const totalPages = data?.totalPages;

  const handleSort = (key: SortConfig['key']) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleClearFilters = () => {
    setSearch('');
    setActionType('');
    setTargetType('');
    setStartDate('');
    setEndDate('');
    setPage(1);
    toast.success('Filtres réinitialisés');
  };

  // Safe client-side UTF-8 BOM CSV export
  const handleExportCSV = async () => {
    if (!token) return;
    try {
      const exportToastId = toast.loading("Préparation de l'exportation des données...");
      const allLogsRes = await getAuditLogs(token, 1, 100000, sortConfig.key, sortConfig.direction, {
        search,
        actionType,
        targetType,
        startDate,
        endDate
      });
      
      const headers = ['ID', 'Date', 'Utilisateur', 'Action', 'Type Cible', 'ID Cible', 'Description Cible'];
      const rows = allLogsRes.logs.map(log => [
        log.id,
        new Date(log.created_at).toLocaleString('fr-FR'),
        log.user_name,
        log.action_type,
        log.target_type,
        log.target_id || '',
        log.target_descriptor
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      // Add standard UTF-8 Byte Order Mark (BOM) to support accent characters inside Excel
      const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `journal_audit_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.dismiss(exportToastId);
      toast.success(`${allLogsRes.logs.length} logs exportés avec succès !`);
    } catch (e: any) {
      toast.error(`Erreur d'exportation : ${e.message || 'Inconnue'}`);
    }
  };

  const getActionBadgeStyle = (actionType: string) => {
    if (actionType.startsWith('CREATE_') || actionType.startsWith('REGISTER_')) {
      return 'bg-emerald-50 border-emerald-100 text-emerald-700';
    }
    if (actionType.startsWith('UPDATE_')) {
      return 'bg-amber-50 border-amber-100 text-amber-700';
    }
    if (actionType.startsWith('DELETE_') || actionType.startsWith('UNREGISTER_')) {
      return 'bg-rose-50 border-rose-100 text-rose-700';
    }
    if (actionType.startsWith('BULK_') || actionType.startsWith('SEND_')) {
      return 'bg-indigo-50 border-indigo-100 text-indigo-700';
    }
    return 'bg-slate-100 border-slate-200 text-slate-700';
  };

  const getTargetBadgeStyle = (targetType: string) => {
    switch (targetType) {
      case 'Member':
        return 'bg-blue-50 border-blue-100 text-blue-700';
      case 'Team':
        return 'bg-purple-50 border-purple-100 text-purple-700';
      case 'Activity':
        return 'bg-cyan-50 border-cyan-100 text-cyan-700';
      case 'Tournament':
        return 'bg-fuchsia-50 border-fuchsia-100 text-fuchsia-700';
      case 'Session':
        return 'bg-orange-50 border-orange-100 text-orange-700';
      default:
        return 'bg-gray-100 border-gray-200 text-gray-700';
    }
  };

  const SortableHeader = ({ columnKey, title }: { columnKey: SortConfig['key'], title: string }) => (
    <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
      <button className="flex items-center gap-1.5 hover:text-gray-700 transition focus:outline-none" onClick={() => handleSort(columnKey)}>
        {title}
        <ArrowUpDown size={14} className={sortConfig.key === columnKey ? 'text-blue-600' : 'text-gray-300'} />
      </button>
    </th>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-4">
        <Loader className="animate-spin text-blue-600" size={32} />
        <span className="text-sm font-semibold text-gray-400">Chargement du journal d'audit...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-950 tracking-tight">Journal d'Audit</h1>
            <p className="text-xs text-gray-500 font-semibold mt-0.5">
              Historique complet et traçabilité de toutes les actions administratives.
            </p>
          </div>
        </div>
        {isFetching && (
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 bg-blue-50/50 px-3 py-1.5 rounded-full border border-blue-100 animate-pulse">
            <RefreshCw size={12} className="animate-spin" /> Synchronisation...
          </div>
        )}
      </div>

      {/* Summary Statistics Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
            <Database size={20} />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Événements Loggés</span>
            <span className="text-2xl font-extrabold text-gray-900 mt-0.5 block">
              {data?.totalCount ?? 0}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
            <Tag size={20} />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Types d'Actions</span>
            <span className="text-2xl font-extrabold text-gray-900 mt-0.5 block">
              {data?.uniqueActions?.length ?? 0}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
            <SlidersHorizontal size={20} />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Catégories de Cibles</span>
            <span className="text-2xl font-extrabold text-gray-900 mt-0.5 block">
              {data?.uniqueTargets?.length ?? 0}
            </span>
          </div>
        </div>
      </div>

      {/* Advanced Filter Panel */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-gray-500" />
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Filtrer & Rechercher</h2>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button 
              variant="outline" 
              onClick={handleClearFilters}
              className="flex-1 sm:flex-initial text-gray-600 border-gray-200 hover:bg-gray-50 hover:text-gray-800 transition rounded-xl text-xs h-9 px-3 font-semibold"
            >
              <XCircle size={14} className="mr-1.5" /> Réinitialiser
            </Button>
            <Button 
              onClick={handleExportCSV}
              disabled={!logs || logs.length === 0}
              className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white transition rounded-xl text-xs h-9 px-3 font-semibold flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Download size={14} /> Exporter CSV
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Chercher par nom, cible..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 pr-4 py-2 w-full text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 bg-gray-50/10 placeholder-gray-400"
            />
          </div>

          {/* Action type filter */}
          <div>
            <select
              value={actionType}
              onChange={(e) => { setActionType(e.target.value); setPage(1); }}
              className="px-3 py-2 w-full text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 bg-white text-gray-700"
            >
              <option value="">Tous types d'action</option>
              {data?.uniqueActions?.map(act => (
                <option key={act} value={act}>{act}</option>
              ))}
            </select>
          </div>

          {/* Target type filter */}
          <div>
            <select
              value={targetType}
              onChange={(e) => { setTargetType(e.target.value); setPage(1); }}
              className="px-3 py-2 w-full text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 bg-white text-gray-700"
            >
              <option value="">Toutes les cibles</option>
              {data?.uniqueTargets?.map(tgt => (
                <option key={tgt} value={tgt}>{tgt}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 bg-white">
            <span className="text-[10px] text-gray-400 font-bold shrink-0 uppercase">Du</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              className="text-xs text-gray-700 bg-transparent focus:outline-none w-full cursor-pointer"
            />
          </div>

          {/* End Date */}
          <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 bg-white">
            <span className="text-[10px] text-gray-400 font-bold shrink-0 uppercase">Au</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
              className="text-xs text-gray-700 bg-transparent focus:outline-none w-full cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border border-gray-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-100">
              <tr className="bg-gray-50/50">
                <SortableHeader columnKey="created_at" title="Date & Heure" />
                <SortableHeader columnKey="user_name" title="Utilisateur" />
                <SortableHeader columnKey="action_type" title="Type d'Action" />
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Type Cible</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Cible d'Action</th>
                <th className="px-6 py-4 text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Inspecter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {logs && logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                    {/* Created At */}
                    <td className="px-6 py-4 text-sm font-medium text-gray-600 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('fr-FR')}
                    </td>
                    {/* User Name */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 font-semibold text-gray-800">
                        <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center text-[10px] font-bold">
                          {log.user_name.charAt(0).toUpperCase()}
                        </div>
                        {log.user_name}
                      </div>
                    </td>
                    {/* Action Type Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold font-mono border ${getActionBadgeStyle(log.action_type)}`}>
                        {log.action_type}
                      </span>
                    </td>
                    {/* Target Type Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold border ${getTargetBadgeStyle(log.target_type)}`}>
                        {log.target_type}
                      </span>
                    </td>
                    {/* Target Descriptor */}
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium max-w-xs truncate">
                      {log.target_descriptor}
                    </td>
                    {/* Action Inspector Button */}
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <button 
                        onClick={() => setSelectedLog(log)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition border border-transparent hover:border-blue-100"
                        title="Inspecter en détail"
                      >
                        <Eye className="w-4.5 h-4.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center p-16 text-gray-500">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="p-3.5 bg-gray-50 text-gray-400 rounded-full border border-gray-100">
                        <ShieldAlert className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">Aucun log d'audit trouvé</p>
                        <p className="text-xs text-gray-400 mt-0.5 max-w-sm">
                          Essayez de réinitialiser vos filtres ou de modifier votre terme de recherche.
                        </p>
                      </div>
                      <Button onClick={handleClearFilters} size="sm" variant="outline" className="mt-2 text-xs">
                        Réinitialiser les filtres
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Section */}
        {logs && logs.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-5 bg-gray-50/50 border-t border-gray-100 gap-4">
            <span className="text-xs font-semibold text-gray-500">
              Page {page} sur {totalPages || '...'} ({data?.totalCount ?? 0} éléments au total)
            </span>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button 
                variant="outline"
                size="sm"
                onClick={() => setPage(old => Math.max(old - 1, 1))} 
                disabled={page === 1}
                className="flex-1 sm:flex-initial h-8.5 rounded-lg font-semibold"
              >
                Précédent
              </Button>
              <Button 
                variant="outline"
                size="sm"
                onClick={() => setPage(old => (data && !data.logs.length ? old : old + 1))} 
                disabled={page === totalPages || !logs?.length}
                className="flex-1 sm:flex-initial h-8.5 rounded-lg font-semibold"
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Inspect Event Detailed Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <Card className="w-full max-w-lg bg-white shadow-2xl rounded-3xl overflow-hidden border border-gray-100 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-gray-50/80 to-white">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
                  <Info size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Détails de l'événement</h3>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">ID: #{selectedLog.id}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition focus:outline-none"
              >
                <XCircle className="w-5.5 h-5.5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4.5 text-sm overflow-y-auto">
              <div className="grid grid-cols-3 py-1.5 border-b border-gray-50">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <Clock size={12} /> Date & Heure
                </span>
                <span className="col-span-2 text-gray-800 font-semibold">
                  {new Date(selectedLog.created_at).toLocaleString('fr-FR')}
                </span>
              </div>
              
              <div className="grid grid-cols-3 py-1.5 border-b border-gray-50">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <User size={12} /> Opérateur
                </span>
                <span className="col-span-2 text-gray-900 font-extrabold flex items-center gap-1.5">
                  {selectedLog.user_name}
                </span>
              </div>
              
              <div className="grid grid-cols-3 py-1.5 border-b border-gray-50">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <Tag size={12} /> Type d'Action
                </span>
                <span className="col-span-2">
                  <span className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold border font-mono ${getActionBadgeStyle(selectedLog.action_type)}`}>
                    {selectedLog.action_type}
                  </span>
                </span>
              </div>
              
              <div className="grid grid-cols-3 py-1.5 border-b border-gray-50">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <SlidersHorizontal size={12} /> Cible de l'Action
                </span>
                <span className="col-span-2">
                  <span className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold border ${getTargetBadgeStyle(selectedLog.target_type)}`}>
                    {selectedLog.target_type}
                  </span>
                </span>
              </div>
              
              <div className="grid grid-cols-3 py-1.5 border-b border-gray-50">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1">
                  <Database size={12} /> Identifiant Cible
                </span>
                <span className="col-span-2 text-gray-500 font-mono text-xs font-semibold">
                  {selectedLog.target_id ? `#${selectedLog.target_id}` : 'N/A'}
                </span>
              </div>
              
              <div className="space-y-1.5 pt-2">
                <span className="text-gray-400 font-bold text-xs uppercase tracking-wider block">
                  Description détaillée
                </span>
                <span className="text-gray-800 bg-gray-50 p-4 rounded-2xl border border-gray-150 font-semibold leading-relaxed block shadow-inner text-sm whitespace-pre-wrap">
                  {selectedLog.target_descriptor}
                </span>
              </div>
            </div>
            
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <Button 
                onClick={() => setSelectedLog(null)}
                className="bg-gray-900 hover:bg-gray-800 text-white font-bold px-5 rounded-xl shadow-xs"
              >
                Fermer
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
