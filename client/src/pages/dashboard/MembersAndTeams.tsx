import { useState } from 'react';
import { Members } from './Members';
import { Teams } from './Teams';
import { Users, Users2 } from 'lucide-react';
import { motion } from 'motion/react';

export function MembersAndTeams() {
  const [activeTab, setActiveTab] = useState<'members' | 'teams'>('members');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unified Module Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 p-6 rounded-2xl border border-blue-100/40 shadow-sm">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-800" />
            Membres & Équipes
          </h1>
          <p className="text-gray-500 mt-1">
            Supervisez tous les adhérents, les rôles d'accès ainsi que l'organisation des équipes sportives et créneaux du club.
          </p>
        </div>
      </div>

      {/* Segmented Control Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('members')}
          className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors relative focus:outline-none ${
            activeTab === 'members' ? 'text-blue-800' : 'text-gray-500 hover:text-gray-900'
          }`}
          id="tab-members"
        >
          <Users className="w-4 h-4" />
          <span>Membres du Club</span>
          {activeTab === 'members' && (
            <motion.div
              layoutId="activeSubNavTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-800 rounded-full"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors relative focus:outline-none ${
            activeTab === 'teams' ? 'text-blue-800' : 'text-gray-500 hover:text-gray-900'
          }`}
          id="tab-teams"
        >
          <Users2 className="w-4 h-4" />
          <span>Équipes & Groupes</span>
          {activeTab === 'teams' && (
            <motion.div
              layoutId="activeSubNavTab"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-800 rounded-full"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>
      </div>

      {/* Render Active Component */}
      <div className="pt-2">
        {activeTab === 'members' ? (
          <Members hideHeader={true} />
        ) : (
          <Teams hideHeader={true} />
        )}
      </div>
    </div>
  );
}
