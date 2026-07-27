import { useState } from 'react';
import { ActivitiesList } from './Activities';
import { Sessions } from './Sessions';
import { Zap, Calendar } from 'lucide-react';
import { motion } from 'motion/react';

export function ActivitiesAndSessions() {
  const [activeTab, setActiveTab] = useState<'activities' | 'sessions'>('activities');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Module Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 p-6 rounded-2xl border border-indigo-100/40 shadow-sm">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <Zap className="w-8 h-8 text-indigo-800" />
            Activités & Séances
          </h1>
          <p className="text-gray-500 mt-1">
            Gérez le catalogue des disciplines sportives de votre club, planifiez les séances hebdomadaires et suivez les inscriptions.
          </p>
        </div>
      </div>

      {/* Segmented Control Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('activities')}
          className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors relative focus:outline-none ${
            activeTab === 'activities' ? 'text-indigo-800' : 'text-gray-500 hover:text-gray-900'
          }`}
          id="tab-activities"
        >
          <Zap className="w-4 h-4" />
          <span>Catalogue des Activités</span>
          {activeTab === 'activities' && (
            <motion.div
              layoutId="activeActSesTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-800 rounded-full"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>

        <button
          onClick={() => setActiveTab('sessions')}
          className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors relative focus:outline-none ${
            activeTab === 'sessions' ? 'text-indigo-800' : 'text-gray-500 hover:text-gray-900'
          }`}
          id="tab-sessions"
        >
          <Calendar className="w-4 h-4" />
          <span>Séances & Planification</span>
          {activeTab === 'sessions' && (
            <motion.div
              layoutId="activeActSesTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-800 rounded-full"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>
      </div>

      {/* Render Active Component */}
      <div className="pt-2">
        {activeTab === 'activities' ? (
          <ActivitiesList hideHeader={true} />
        ) : (
          <Sessions hideHeader={true} />
        )}
      </div>
    </div>
  );
}
