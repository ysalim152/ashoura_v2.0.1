import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { 
  Loader, 
  Clock, 
  Users, 
  MapPin, 
  Tag, 
  ShieldAlert, 
  Search,
  Sparkles,
  Calendar,
  ChevronRight,
  Bookmark,
  Zap,
  Filter,
  X,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAvailableSessions } from '../dashboard/sessionApi';
import { Session } from '../../types';
import { getActivities } from '../dashboard/activityApi';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export function Activities() {
  const { token } = useAuth();
  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fetch activities
  const { data: activities, isLoading: isLoadingActivities } = useQuery({
    queryKey: ['activities-public'],
    queryFn: () => getActivities(token || ''),
  });

  // Fetch sessions
  const { data: sessions = [], isLoading: isLoadingSessions, error } = useQuery<Session[]>({ 
    queryKey: ['sessions-public'], 
    queryFn: () => getAvailableSessions(token || undefined) 
  });

  const categories = ['Tous', 'Tous publics', 'Adultes', 'Jeunes (Ado/Enfant)', 'Séniors', 'Compétition', 'Loisir'];

  // Filter activities based on search and category
  const filteredActivities = activities?.filter((activity) => {
    const matchesCategory = selectedCategory === 'Tous' || activity.category === selectedCategory;
    const matchesSearch = activity.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (activity.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filter sessions based on selected activity
  const filteredSessions = sessions?.filter((session) => {
    if (selectedActivityId === null) return true;
    return Number(session.activity_id) === selectedActivityId;
  });

  const isLoading = isLoadingActivities || isLoadingSessions;

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-4">
        <Loader className="animate-spin text-blue-600" size={36} />
        <p className="text-sm text-gray-500 font-medium">Chargement du catalogue des activités...</p>
      </div>
    );
  }

  const selectedActivityName = activities?.find(a => a.id === selectedActivityId)?.name;

  return (
    <div className="space-y-12 max-w-7xl mx-auto px-4 py-8">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 text-white p-8 sm:p-12 shadow-xl border border-blue-900/50"
      >
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Catalogue Sportif ASH
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
            Activités & Séances d'Entraînement
          </h1>

          <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed font-normal">
            Explorez nos disciplines sportives encadrées par des coachs certifiés, consultez les créneaux disponibles et réservez vos séances en toute simplicité.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-blue-200 font-medium">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>{activities?.length || 0} disciplines actives</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>{sessions?.length || 0} séances programmées</span>
            </div>
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-700 text-center font-medium text-sm">
          {error instanceof Error ? error.message : 'Une erreur est survenue lors de la récupération des séances.'}
        </div>
      )}

      {/* 1. Catalogue d'Activités Section */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-150 pb-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center">
              <Bookmark className="mr-2 text-blue-700" size={24} />
              Catalogue des Disciplines
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Sélectionnez une discipline ci-dessous pour filtrer les séances correspondantes.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher une activité..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-9 py-2 w-full border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-gray-900 shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 shrink-0 mr-1">
            <Filter size={13} />
            Public :
          </span>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-blue-800 text-white shadow-xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Activities Grid */}
        {!filteredActivities || filteredActivities.length === 0 ? (
          <Card className="p-12 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3">
              <Search size={24} />
            </div>
            <p className="text-gray-700 font-bold text-base">Aucune activité trouvée</p>
            <p className="text-xs text-gray-500 mt-1">Essayez de modifier votre mot-clé ou votre filtre de catégorie.</p>
            {(searchQuery || selectedCategory !== 'Tous') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setSearchQuery(''); setSelectedCategory('Tous'); }}
                className="mt-4 rounded-xl text-xs font-bold"
              >
                Réinitialiser les filtres
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredActivities.map((activity) => {
              const isSelected = selectedActivityId === activity.id;
              const accentColor = activity.color || '#1D4ED8';

              return (
                <motion.div
                  key={activity.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.15 }}
                >
                  <Card 
                    onClick={() => setSelectedActivityId(isSelected ? null : activity.id)}
                    className={`overflow-hidden border cursor-pointer transition-all flex flex-col justify-between rounded-2xl ${
                      isSelected 
                        ? 'ring-2 ring-blue-700 border-transparent shadow-md bg-blue-50/20' 
                        : 'border-gray-150 shadow-xs hover:shadow-md bg-white'
                    }`}
                  >
                    <div>
                      <div className="h-2 w-full" style={{ backgroundColor: accentColor }} />
                      <div className="p-5 space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-lg font-black text-gray-900 leading-snug">{activity.name}</h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-100/80 shrink-0">
                            {activity.category || 'Tous publics'}
                          </span>
                        </div>

                        <p className="text-gray-600 text-xs sm:text-sm line-clamp-2 leading-relaxed">
                          {activity.description || 'Découvrez cette activité passionnante au sein de l’Association Sportive Houra.'}
                        </p>

                        <div className="space-y-2 text-xs text-gray-600 pt-3 border-t border-gray-100 font-medium">
                          {activity.duration_minutes && (
                            <div className="flex items-center">
                              <Clock size={14} className="mr-2 text-blue-600 shrink-0" />
                              <span>Durée : <strong className="text-gray-900">{activity.duration_minutes} min</strong></span>
                            </div>
                          )}
                          {activity.location && (
                            <div className="flex items-center">
                              <MapPin size={14} className="mr-2 text-blue-600 shrink-0" />
                              <span className="truncate">Lieu : <strong className="text-gray-900">{activity.location}</strong></span>
                            </div>
                          )}
                          {activity.requirements && (
                            <div className="flex items-start">
                              <ShieldAlert size={14} className="mr-2 text-blue-600 mt-0.5 shrink-0" />
                              <span className="line-clamp-1">Équipement : {activity.requirements}</span>
                            </div>
                          )}
                          {activity.price_info && (
                            <div className="flex items-center">
                              <Tag size={14} className="mr-2 text-blue-600 shrink-0" />
                              <span>Tarif : <strong className="text-gray-900">{activity.price_info}</strong></span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className={`px-5 py-3 border-t text-xs font-bold flex justify-between items-center transition-colors ${
                      isSelected ? 'bg-blue-800 text-white border-blue-800' : 'bg-gray-50 text-blue-700 border-gray-100 hover:bg-gray-100'
                    }`}>
                      <span>{isSelected ? 'Filtre des séances actif' : 'Voir les séances programmées'}</span>
                      <ChevronRight size={15} className={`transition-transform duration-200 ${isSelected ? 'rotate-90' : ''}`} />
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Prochaines Séances Section */}
      <div className="space-y-6 pt-6 border-t border-gray-150">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center">
              <Calendar className="mr-2 text-blue-700" size={24} />
              Prochaines Séances {selectedActivityId !== null && <span className="text-blue-800 ml-1.5">— {selectedActivityName}</span>}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              {selectedActivityId !== null 
                ? `Affichage restreint aux séances de "${selectedActivityName}".`
                : 'Toutes les séances de sport à venir au club.'
              }
            </p>
          </div>

          {selectedActivityId !== null && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setSelectedActivityId(null)}
              className="text-xs font-bold rounded-xl border-gray-300 hover:bg-gray-100 cursor-pointer"
            >
              <X size={14} className="mr-1.5" />
              Effacer le filtre discipline
            </Button>
          )}
        </div>

        {!filteredSessions || filteredSessions.length === 0 ? (
          <Card className="p-12 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
            <p className="text-gray-800 font-extrabold text-base mb-1">Aucune séance programmée</p>
            <p className="text-xs text-gray-500">Aucun créneau d'entraînement n'est planifié pour ce filtre pour le moment.</p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredSessions.map((session) => {
              const isFull = session.max_participants && session.participant_count >= session.max_participants;
              const matchingActivityColor = activities?.find(a => a.name === session.activity_name)?.color || '#1D4ED8';

              return (
                <Card key={session.id} className="p-6 hover:shadow-md transition-all border border-gray-150 bg-white rounded-2xl relative overflow-hidden flex flex-col md:flex-row justify-between md:items-center gap-6">
                  {/* Color strip */}
                  <div className="absolute left-0 top-0 bottom-0 w-2" style={{ backgroundColor: matchingActivityColor }} />

                  <div className="space-y-3 flex-grow pl-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                          {session.activity_name}
                        </span>
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                          isFull ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}>
                          {session.participant_count}/{session.max_participants || '∞'} inscrits
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-gray-900">{session.title}</h3>
                    </div>

                    <p className="text-gray-600 text-xs sm:text-sm max-w-3xl leading-relaxed">
                      {session.description || "Aucune description spécifique fournie pour cette séance. Rejoignez-nous pour passer un excellent moment sportif !"}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs text-gray-600 pt-1">
                      <div>
                        <p className="font-bold text-gray-900 flex items-center gap-1.5">
                          <Calendar size={13} className="text-blue-600" />
                          Date & Horaires
                        </p>
                        <p className="mt-0.5 text-gray-700 font-medium">
                          {new Date(session.session_date).toLocaleString('fr-FR', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      
                      {session.location && (
                        <div>
                          <p className="font-bold text-gray-900 flex items-center gap-1.5">
                            <MapPin size={13} className="text-blue-600" />
                            Lieu
                          </p>
                          <p className="mt-0.5 text-gray-700 font-medium truncate">{session.location}</p>
                        </div>
                      )}

                      {session.duration_minutes && (
                        <div>
                          <p className="font-bold text-gray-900 flex items-center gap-1.5">
                            <Clock size={13} className="text-blue-600" />
                            Durée
                          </p>
                          <p className="mt-0.5 text-gray-700 font-medium">{session.duration_minutes} minutes</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center pl-2 md:pl-0 border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
                    {token ? (
                      <Link to="/dashboard/activities-sessions">
                        <Button className="bg-blue-800 hover:bg-blue-700 text-white shadow-xs font-bold text-xs rounded-xl px-5 py-2.5 cursor-pointer flex items-center gap-2">
                          S'inscrire / Réserver
                          <ArrowRight size={14} />
                        </Button>
                      </Link>
                    ) : (
                      <Link to="/login">
                        <Button variant="outline" className="text-xs font-bold rounded-xl border-gray-300 hover:bg-gray-50 cursor-pointer">
                          Connexion pour s'inscrire
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

