import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  MapPin,
  User,
  Percent,
  MessageSquare,
  X,
  Award,
  Search,
  Filter,
  TrendingUp,
  Activity
} from 'lucide-react';
import { getMemberAttendanceHistory, MemberAttendanceRecord } from './sessionApi';

interface MemberAttendanceHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: { id: number; name: string; email?: string } | null;
  token: string | null;
  onOpenFeedback?: (userId: number) => void;
}

export function MemberAttendanceHistoryModal({
  isOpen,
  onClose,
  member,
  token,
  onOpenFeedback
}: MemberAttendanceHistoryModalProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'present' | 'absent' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: history = [], isLoading, isError } = useQuery({
    queryKey: ['member-attendance-history', member?.id],
    queryFn: () => {
      if (!token || !member) return Promise.resolve([]);
      return getMemberAttendanceHistory(token, member.id);
    },
    enabled: isOpen && !!member && !!token
  });

  if (!isOpen || !member) return null;

  // Stats calculations
  const totalSessions = history.length;
  const presentCount = history.filter(h => h.status === 'present').length;
  const absentCount = history.filter(h => h.status === 'absent').length;
  const pendingCount = history.filter(h => !h.status || h.status === 'registered').length;
  const attendanceRate = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 0;

  // Filtering
  const filteredHistory = history.filter(record => {
    const matchesSearch =
      record.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.activity_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (record.coach_name && record.coach_name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterStatus === 'present') return record.status === 'present';
    if (filterStatus === 'absent') return record.status === 'absent';
    if (filterStatus === 'pending') return !record.status || record.status === 'registered';

    return true;
  });

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center z-50 p-4 overflow-y-auto animate-fade-in">
      <Card className="p-6 w-full max-w-3xl bg-white shadow-2xl rounded-2xl animate-scale-up my-8 max-h-[90vh] flex flex-col justify-between border border-gray-100">
        <div>
          {/* Header */}
          <div className="flex justify-between items-start border-b pb-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center font-black text-lg shadow-2xs">
                <History className="w-6 h-6 text-teal-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-gray-900">{member.name}</h2>
                  <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full uppercase">
                    Historique de présence
                  </span>
                </div>
                {member.email && (
                  <p className="text-xs text-gray-500 font-mono mt-0.5">{member.email}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenFeedback && (
                <Button
                  onClick={() => {
                    onClose();
                    onOpenFeedback(member.id);
                  }}
                  size="sm"
                  variant="outline"
                  className="border-teal-500 text-teal-700 hover:bg-teal-50 text-xs font-semibold flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                  Feedback Coach
                </Button>
              )}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 p-1.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {/* KPI 1: Rate */}
            <div className="p-3.5 bg-gradient-to-br from-teal-50 to-emerald-50/50 rounded-xl border border-teal-100/80">
              <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">Assiduité</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-teal-900">{attendanceRate}%</span>
                <Percent className="w-3.5 h-3.5 text-teal-600" />
              </div>
              <div className="w-full bg-teal-200/50 h-1.5 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full rounded-full ${
                    attendanceRate >= 80
                      ? 'bg-emerald-500'
                      : attendanceRate >= 50
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${attendanceRate}%` }}
                ></div>
              </div>
            </div>

            {/* KPI 2: Total */}
            <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Total Séances</span>
              <span className="text-2xl font-black text-gray-900 mt-1 block">{totalSessions}</span>
              <span className="text-[10px] text-gray-400">Inscriptions aux séances</span>
            </div>

            {/* KPI 3: Present */}
            <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Présents</span>
              <span className="text-2xl font-black text-emerald-900 mt-1 block">{presentCount}</span>
              <span className="text-[10px] text-emerald-700">Séances honorées</span>
            </div>

            {/* KPI 4: Absent */}
            <div className="p-3.5 bg-red-50/60 rounded-xl border border-red-100">
              <span className="text-[10px] font-bold text-red-800 uppercase tracking-wider block">Absences</span>
              <span className="text-2xl font-black text-red-900 mt-1 block">{absentCount}</span>
              <span className="text-[10px] text-red-700">Manquées / Excusées</span>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-center mb-4">
            <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 gap-1 w-full sm:w-auto text-xs font-bold">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filterStatus === 'all'
                    ? 'bg-white text-teal-800 shadow-2xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Toutes ({totalSessions})
              </button>
              <button
                onClick={() => setFilterStatus('present')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filterStatus === 'present'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Présent ({presentCount})
              </button>
              <button
                onClick={() => setFilterStatus('absent')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filterStatus === 'absent'
                    ? 'bg-white text-red-700 shadow-2xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                Absent ({absentCount})
              </button>
              <button
                onClick={() => setFilterStatus('pending')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  filterStatus === 'pending'
                    ? 'bg-white text-amber-700 shadow-2xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                En attente ({pendingCount})
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher une séance..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 w-full text-xs bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* History List */}
          <div className="overflow-y-auto max-h-[40vh] border border-gray-100 rounded-2xl divide-y divide-gray-100 pr-1">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-gray-500 flex flex-col items-center justify-center gap-2">
                <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                Chargement de l'historique...
              </div>
            ) : isError ? (
              <div className="py-8 text-center text-xs text-red-500">
                Erreur lors de la récupération de l'historique de présence.
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="py-10 text-center text-xs text-gray-400 italic bg-gray-50/50">
                Aucune séance ne correspond aux critères de recherche.
              </div>
            ) : (
              filteredHistory.map((record, idx) => {
                const sDate = new Date(record.session_date);
                const isPresent = record.status === 'present';
                const isAbsent = record.status === 'absent';

                return (
                  <div
                    key={idx}
                    className="p-3.5 hover:bg-gray-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-gray-900 text-sm">{record.title}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-700">
                          {record.activity_name}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-gray-500 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {sDate.toLocaleDateString('fr-FR', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {record.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {record.location}
                          </span>
                        )}
                        {record.coach_name && (
                          <span className="flex items-center gap-1 text-teal-700 font-medium">
                            <User className="w-3 h-3 text-teal-500" />
                            Coach : {record.coach_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 self-start sm:self-center">
                      {isPresent ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Présent
                        </span>
                      ) : isAbsent ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200 flex items-center gap-1.5 shadow-2xs">
                          <XCircle className="w-3.5 h-3.5 text-red-600" />
                          Absent
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          Inscrit (En attente)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t pt-4 mt-5 flex justify-between items-center">
          <p className="text-[11px] text-gray-400 italic">
            Les données de présence sont synchronisées automatiquement à chaque émargement.
          </p>
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs font-semibold">
            Fermer
          </Button>
        </div>
      </Card>
    </div>
  );
}
