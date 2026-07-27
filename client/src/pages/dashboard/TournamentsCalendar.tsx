import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Tournament } from './tournamentApi';
import { Activity } from './activityApi';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  MapPin, 
  Clock, 
  Users, 
  Trophy, 
  Info,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TournamentsCalendarProps {
  tournaments: Tournament[];
  activities: Activity[];
  onSelectTournament: (tournament: Tournament) => void;
}

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function TournamentsCalendar({ tournaments, activities, onSelectTournament }: TournamentsCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
    setSelectedDay(null);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedDay(null);
  };

  // Helper: Days in month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Helper: First day of month (0-indexed, Mon=0, Sun=6)
  const getFirstDayOfMonth = () => {
    const day = new Date(currentYear, currentMonth, 1).getDay();
    // JS getDay() is Sun=0, Mon=1...
    return day === 0 ? 6 : day - 1;
  };

  const firstDayIndex = getFirstDayOfMonth();

  // Helper: Parse date YYYY-MM-DD safely
  const parseDateParts = (dateStr: string) => {
    const parts = dateStr.split('T')[0].split('-');
    return {
      year: parseInt(parts[0], 10),
      month: parseInt(parts[1], 10) - 1,
      day: parseInt(parts[2], 10)
    };
  };

  // Helper: Check if tournament is active on a specific day
  const isTournamentActiveOnDay = (tournament: Tournament, year: number, month: number, day: number) => {
    const targetDate = new Date(year, month, day);
    
    const start = parseDateParts(tournament.start_date);
    const end = parseDateParts(tournament.end_date);

    const startDate = new Date(start.year, start.month, start.day);
    const endDate = new Date(end.year, end.month, end.day);

    return targetDate >= startDate && targetDate <= endDate;
  };

  // Helper: Calculate tournament duration in days
  const getTournamentDuration = (tournament: Tournament) => {
    const start = parseDateParts(tournament.start_date);
    const end = parseDateParts(tournament.end_date);
    const startDate = new Date(start.year, start.month, start.day);
    const endDate = new Date(end.year, end.month, end.day);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive
  };

  // Status/Phase style helpers
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'Inscriptions':
        return {
          bg: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100',
          dot: 'bg-blue-600',
          badge: 'bg-blue-100 text-blue-800 border-blue-200',
          description: 'Inscriptions ouvertes - Rejoignez la compétition !'
        };
      case 'En cours':
        return {
          bg: 'bg-green-50 text-green-800 border-green-200 hover:bg-green-100',
          dot: 'bg-green-600',
          badge: 'bg-green-100 text-green-800 border-green-200',
          description: 'Matchs en cours - Suivez le tableau de score !'
        };
      case 'Terminé':
        return {
          bg: 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-gray-100',
          dot: 'bg-gray-500',
          badge: 'bg-gray-100 text-gray-800 border-gray-200',
          description: 'Compétition terminée - Résultats disponibles.'
        };
      case 'Annulé':
        return {
          bg: 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100',
          dot: 'bg-red-600',
          badge: 'bg-red-100 text-red-800 border-red-200',
          description: 'Tournoi annulé ou reporté.'
        };
      default:
        return {
          bg: 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100',
          dot: 'bg-indigo-600',
          badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          description: 'Statut inconnu.'
        };
    }
  };

  // Get active tournaments for a specific cell day
  const getTournamentsForDay = (day: number) => {
    return tournaments.filter(t => isTournamentActiveOnDay(t, currentYear, currentMonth, day));
  };

  // Filter tournaments belonging to the CURRENT active month overall
  const getMonthTournaments = () => {
    return tournaments.filter(t => {
      const start = parseDateParts(t.start_date);
      const end = parseDateParts(t.end_date);
      
      const startMonthMatch = start.year === currentYear && start.month === currentMonth;
      const endMonthMatch = end.year === currentYear && end.month === currentMonth;
      const spansMonth = (new Date(start.year, start.month, start.day) <= new Date(currentYear, currentMonth, 1)) &&
                         (new Date(end.year, end.month, end.day) >= new Date(currentYear, currentMonth, daysInMonth));
      
      return startMonthMatch || endMonthMatch || spansMonth;
    });
  };

  const monthTournaments = getMonthTournaments();

  // Selected Day Tournaments
  const selectedDayTournaments = selectedDay ? getTournamentsForDay(selectedDay) : [];

  // Render Days Grid
  const renderDays = () => {
    const cells = [];
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === currentYear && today.getMonth() === currentMonth;

    // Blank cells for preceding month
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(
        <div 
          key={`blank-${i}`} 
          className="h-24 bg-gray-50/50 border border-gray-100 text-gray-400 p-2 select-none"
        />
      );
    }

    // Actual month days
    for (let day = 1; day <= daysInMonth; day++) {
      const dayTournaments = getTournamentsForDay(day);
      const isToday = isCurrentMonth && today.getDate() === day;
      const isSelected = selectedDay === day;

      cells.push(
        <div
          key={`day-${day}`}
          onClick={() => setSelectedDay(day)}
          className={`h-24 border border-gray-100 bg-white p-1.5 transition-all cursor-pointer flex flex-col justify-between hover:bg-indigo-50/20 relative group ${
            isToday ? 'ring-2 ring-indigo-600 ring-offset-1 z-10' : ''
          } ${
            isSelected ? 'bg-indigo-50/40 border-indigo-200 shadow-inner' : ''
          }`}
        >
          {/* Day Number Header */}
          <div className="flex justify-between items-center">
            <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full ${
              isToday ? 'bg-indigo-600 text-white' : 'text-gray-700'
            }`}>
              {day}
            </span>
            {dayTournaments.length > 0 && (
              <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full font-medium">
                {dayTournaments.length} {dayTournaments.length === 1 ? 'tournoi' : 'tournois'}
              </span>
            )}
          </div>

          {/* Day Tournaments Pills */}
          <div className="space-y-1 overflow-y-auto max-h-[64px] scrollbar-thin mt-1">
            {dayTournaments.slice(0, 2).map((t) => {
              const cfg = getStatusConfig(t.status);
              return (
                <div
                  key={t.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTournament(t);
                  }}
                  className={`text-[10px] px-1.5 py-0.5 rounded border leading-tight truncate font-medium transition-all ${cfg.bg}`}
                  title={`${t.name} (${cfg.description})`}
                >
                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${cfg.dot}`} />
                  {t.name}
                </div>
              );
            })}
            {dayTournaments.length > 2 && (
              <div className="text-[9px] text-gray-400 text-center font-medium">
                + {dayTournaments.length - 2} de plus
              </div>
            )}
          </div>
        </div>
      );
    }

    return cells;
  };

  const selectedTournamentsList = selectedDay ? selectedDayTournaments : monthTournaments;

  return (
    <div className="grid lg:grid-cols-3 gap-6 animate-fade-in">
      
      {/* Calendar Grid Section */}
      <Card className="lg:col-span-2 border border-gray-100 shadow-sm bg-white overflow-hidden flex flex-col justify-between">
        <CardHeader className="p-5 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-indigo-600" />
                Planning Mensuel
              </CardTitle>
              <p className="text-xs text-gray-500 mt-1">
                Visualisez les compétitions actives et organisez au mieux vos séances.
              </p>
            </div>
            
            {/* Nav controls */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-start">
              <Button size="xs" variant="outline" onClick={handleToday} className="text-xs">
                Aujourd'hui
              </Button>
              <div className="flex items-center gap-1">
                <Button size="icon" variant="outline" onClick={handlePrevMonth} className="h-8 w-8">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-bold text-gray-800 min-w-[110px] text-center">
                  {MONTHS[currentMonth]} {currentYear}
                </span>
                <Button size="icon" variant="outline" onClick={handleNextMonth} className="h-8 w-8">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Phase Color Legend */}
          <div className="flex flex-wrap gap-4 pt-3 border-t border-gray-50 mt-3 text-xs">
            <span className="text-gray-500 font-semibold">Phases :</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <span className="text-gray-600">Inscriptions</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-600" />
              <span className="text-gray-600">En cours</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gray-500" />
              <span className="text-gray-600">Terminé</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              <span className="text-gray-600">Annulé</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1 text-xs font-bold text-gray-500 uppercase tracking-wider">
            {DAYS_OF_WEEK.map((day) => (
              <div key={day} className="py-2 bg-gray-50 rounded">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Day Grid */}
          <div className="grid grid-cols-7 gap-1 bg-gray-100/50 p-1 rounded-lg">
            {renderDays()}
          </div>
        </CardContent>
      </Card>

      {/* Details Side Panel */}
      <Card className="border border-gray-100 shadow-sm bg-white flex flex-col justify-between">
        <CardHeader className="p-5 border-b border-gray-100">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                {selectedDay ? `Le ${selectedDay} ${MONTHS[currentMonth]}` : 'Ce mois-ci'}
              </CardTitle>
              <CardDescription>
                {selectedDay 
                  ? `${selectedDayTournaments.length} tournoi(s) actif(s) ce jour` 
                  : `${monthTournaments.length} tournoi(s) au calendrier de ce mois`}
              </CardDescription>
            </div>
            {selectedDay && (
              <Button 
                size="xs" 
                variant="ghost" 
                onClick={() => setSelectedDay(null)}
                className="text-indigo-600 hover:text-indigo-700 text-xs font-medium"
              >
                Tout voir
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-5 flex-1 overflow-y-auto max-h-[500px] space-y-4">
          {selectedTournamentsList.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Info className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-medium">Aucun tournoi planifié</p>
              <p className="text-xs text-gray-400 mt-1">
                {selectedDay 
                  ? 'Il n\'y a aucune compétition de programmée à cette date.' 
                  : 'Aucun tournoi n\'est prévu pour ce mois.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedTournamentsList.map((t) => {
                const activityName = activities?.find(a => a.id === t.activity_id)?.name || 'Activité';
                const duration = getTournamentDuration(t);
                const cfg = getStatusConfig(t.status);

                return (
                  <div 
                    key={t.id} 
                    className="p-4 rounded-xl border border-gray-100 hover:border-indigo-100 hover:bg-indigo-50/10 transition-all flex flex-col gap-3 group relative bg-white shadow-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-gray-900 group-hover:text-indigo-900 transition-colors">
                          {t.name}
                        </h4>
                        <span className="inline-flex items-center text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full mt-1">
                          {activityName}
                        </span>
                      </div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${cfg.badge}`}>
                        {t.status}
                      </span>
                    </div>

                    {/* Timeline, Duration & Format info */}
                    <div className="space-y-1.5 text-xs text-gray-600 border-t border-gray-50 pt-2">
                      <div className="flex items-center text-gray-700">
                        <Clock size={13} className="mr-2 text-indigo-500" />
                        <span className="font-medium text-gray-900">Durée : </span>
                        <span className="ml-1 bg-indigo-50/50 text-indigo-700 px-1.5 py-0.2 rounded text-[10px] font-bold border border-indigo-100/30">
                          {duration} {duration === 1 ? 'jour' : 'jours'}
                        </span>
                      </div>
                      <div className="flex items-center text-gray-700">
                        <CalendarIcon size={13} className="mr-2 text-indigo-500" />
                        <span>Du {new Date(t.start_date).toLocaleDateString('fr-FR')} au {new Date(t.end_date).toLocaleDateString('fr-FR')}</span>
                      </div>
                      {t.location && (
                        <div className="flex items-center text-gray-700">
                          <MapPin size={13} className="mr-2 text-indigo-500" />
                          <span>Lieu : {t.location}</span>
                        </div>
                      )}
                      <div className="flex items-center text-gray-700">
                        <Trophy size={13} className="mr-2 text-indigo-500" />
                        <span>Format : {t.format}</span>
                      </div>
                    </div>

                    {/* Phase Stage Note */}
                    <p className="text-[10px] text-gray-500 bg-gray-50 p-2 rounded-lg leading-relaxed flex items-start gap-1">
                      <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{cfg.description}</span>
                    </p>

                    {/* Open Details Link */}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onSelectTournament(t)}
                      className="w-full justify-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50/50 border border-dashed border-indigo-100 group mt-1"
                    >
                      Consulter & Gérer
                      <ArrowRight className="w-3 h-3 ml-1.5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
