import { TournamentsTab } from './TournamentsTab';
import { Trophy } from 'lucide-react';

export function TournamentsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Module Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 p-6 rounded-2xl border border-indigo-100/40 shadow-sm">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <Trophy className="w-8 h-8 text-indigo-800 animate-pulse" />
            Gestion des Tournois
          </h1>
          <p className="text-gray-500 mt-1">
            Organisez des compétitions amicales ou officielles, gérez les inscriptions des participants et générez le calendrier des rencontres.
          </p>
        </div>
      </div>

      {/* Render Standalone Tournaments Tab Workspace */}
      <div className="pt-2">
        <TournamentsTab />
      </div>
    </div>
  );
}
