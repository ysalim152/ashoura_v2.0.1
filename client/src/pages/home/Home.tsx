import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { 
  Calendar, 
  Users, 
  Award, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  ShieldCheck, 
  Activity, 
  Trophy, 
  Flame, 
  UserPlus, 
  Zap, 
  HeartHandshake,
  ChevronRight,
  Star
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth';

export function Home() {
  const { user } = useAuth();

  const stats = [
    { label: 'Adhérents actifs', value: '500+', icon: Users, color: 'text-blue-600' },
    { label: 'Disciplines sportives', value: '12+', icon: Activity, color: 'text-emerald-600' },
    { label: 'Coachs certifiés', value: '15+', icon: Award, color: 'text-amber-600' },
    { label: 'Tournois organisés / an', value: '25+', icon: Trophy, color: 'text-purple-600' },
  ];

  const features = [
    {
      title: "Encadrement Professionnel",
      description: "Des éducateurs et entraîneurs diplômés d'État pour vous guider, corriger vos postures et vous faire progresser en toute sécurité.",
      icon: ShieldCheck,
      badge: "Qualité & Sécurité",
      gradient: "from-blue-600 to-indigo-700"
    },
    {
      title: "Gestion 100% En Ligne",
      description: "Inscrivez-vous aux séances, déposez vos certificats médicaux, réservez des créneaux et téléchargez vos reçus directement depuis votre espace.",
      icon: Zap,
      badge: "Inscriptions Simples",
      gradient: "from-emerald-600 to-teal-700"
    },
    {
      title: "Compétitions & Tournois",
      description: "Des événements sportifs organisés tout au long de l'année avec classement en direct, feuilles de matchs et remises de trophées.",
      icon: Trophy,
      badge: "Esprit de Compétition",
      gradient: "from-amber-500 to-orange-600"
    },
    {
      title: "Convivialité & Esprit d'Équipe",
      description: "Plus qu'un club de sport, une communauté unis par la passion, le respect et l'envie de se dépasser ensemble.",
      icon: HeartHandshake,
      badge: "Vie Associative",
      gradient: "from-purple-600 to-pink-600"
    }
  ];

  const disciplinesPreview = [
    { name: "Football & Futsal", category: "Sports Co", color: "bg-blue-50 text-blue-700 border-blue-200", icon: Flame },
    { name: "Badminton & Raquettes", category: "Sports de Raquette", color: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: Zap },
    { name: "Fitness & Musculation", category: "Forme & Santé", color: "bg-purple-50 text-purple-700 border-purple-200", icon: Activity },
    { name: "Volley-Ball", category: "Sports Co", color: "bg-amber-50 text-amber-700 border-amber-200", icon: Trophy },
    { name: "Athlétisme & Course", category: "Endurance", color: "bg-pink-50 text-pink-700 border-pink-200", icon: Sparkles },
    { name: "Arts Martiaux & Défense", category: "Combat", color: "bg-indigo-50 text-indigo-700 border-indigo-200", icon: ShieldCheck },
  ];

  const steps = [
    {
      number: "01",
      title: "Créez votre compte",
      description: "Remplissez vos informations civiles et créez votre identifiant membre en moins d'une minute."
    },
    {
      number: "02",
      title: "Choisissez vos activités",
      description: "Sélectionnez votre ou vos disciplines favorites et complétez votre dossier médical."
    },
    {
      number: "03",
      title: "Rejoignez le terrain !",
      description: "Consultez le planning interactif, inscrivez-vous aux créneaux et profitez de vos séances."
    }
  ];

  const testimonials = [
    {
      quote: "L'organisation est au top ! La réservation des séances et le suivi sur la plateforme facilitent énormément la vie des adhérents.",
      author: "Sofiane M.",
      role: "Adhérent Football & Badminton"
    },
    {
      quote: "Les coachs sont très attentionnés et l'ambiance pendant les entraînements est à la fois rigoureuse et super conviviale.",
      author: "Amina K.",
      role: "Inscrite Fitness & Gym"
    }
  ];

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Banner Section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 text-white p-8 sm:p-14 shadow-xl border border-blue-900/50"
      >
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Association Sportive Houra (ASH)
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-white">
            Le sport sans limites, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-200">
              la passion en communauté
            </span>
          </h1>

          <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed font-normal">
            Votre club omnisports pour progresser, s'entraîner et s'épanouir dans une ambiance conviviale avec des coachs certifiés d'État.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link to="/activities">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-md rounded-xl px-6 py-3.5 cursor-pointer flex items-center gap-2">
                Découvrir nos activités
                <ArrowRight size={18} />
              </Button>
            </Link>

            {user ? (
              <Link to="/dashboard/activity-signup">
                <Button size="lg" variant="outline" className="bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border-white/20 rounded-xl px-6 py-3.5 cursor-pointer">
                  Mon Espace Adhérent
                </Button>
              </Link>
            ) : (
              <Link to="/register">
                <Button size="lg" variant="outline" className="bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border-white/20 rounded-xl px-6 py-3.5 cursor-pointer flex items-center gap-2">
                  <UserPlus size={18} />
                  S'inscrire au club
                </Button>
              </Link>
            )}
          </div>
        </div>
      </motion.section>

      {/* Key Stats Counter */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.3 }}
            >
              <Card className="p-5 sm:p-6 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-shadow bg-white text-center flex flex-col items-center justify-center space-y-2">
                <div className={`p-3 rounded-2xl bg-gray-50 ${stat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">{stat.value}</div>
                <div className="text-xs font-semibold text-gray-500">{stat.label}</div>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {/* Features Bento Grid */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Pourquoi nous rejoindre ?</h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Une organisation moderne pensée pour simplifier votre pratique et booster vos performances.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08, duration: 0.3 }}
              >
                <Card className="h-full p-6 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-all bg-white flex flex-col justify-between space-y-4 group">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`p-3 rounded-2xl bg-gradient-to-r ${feat.gradient} text-white shadow-xs`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                        {feat.badge}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-lg text-gray-900 group-hover:text-blue-700 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Featured Disciplines Showcase */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-150 pb-4">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Flame className="w-6 h-6 text-blue-700" />
              Disciplines à la Une
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Découvrez nos sections sportives ouvertes aux adhésions cette saison.
            </p>
          </div>

          <Link to="/activities">
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold border-gray-300 hover:bg-gray-100 cursor-pointer flex items-center gap-1.5">
              <span>Voir tout le catalogue</span>
              <ChevronRight size={14} />
            </Button>
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {disciplinesPreview.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Card key={idx} className="p-5 rounded-2xl border border-gray-150 shadow-2xs hover:shadow-sm transition-all bg-white flex items-center justify-between gap-3 group">
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className={`p-3 rounded-2xl border ${item.color} shrink-0`}>
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-gray-900 truncate group-hover:text-blue-700 transition-colors">{item.name}</h3>
                    <span className="text-[11px] font-medium text-gray-500 truncate block">{item.category}</span>
                  </div>
                </div>
                <Link to="/activities">
                  <div className="p-2 rounded-xl bg-gray-50 hover:bg-blue-50 text-gray-400 hover:text-blue-700 transition-colors shrink-0">
                    <ArrowRight size={16} />
                  </div>
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3 Steps Process */}
      <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 space-y-8 shadow-xl relative overflow-hidden">
        <div className="text-center max-w-2xl mx-auto space-y-2 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider">
            Procédure d'Adhésion
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Comment nous rejoindre en 3 étapes ?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Un processus simple et rapide pour démarrer votre pratique sportive.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 relative z-10">
          {steps.map((st, i) => (
            <div key={i} className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3 relative">
              <div className="text-3xl font-black text-blue-400/80 tracking-tight font-mono">{st.number}</div>
              <h3 className="text-lg font-bold text-white">{st.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{st.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials / Community Spirit */}
      <section className="grid md:grid-cols-2 gap-6">
        {testimonials.map((t, idx) => (
          <Card key={idx} className="p-6 sm:p-8 rounded-3xl border border-gray-150 shadow-xs bg-white space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex gap-1 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill="currentColor" />
                ))}
              </div>
              <p className="text-sm sm:text-base text-gray-700 italic leading-relaxed">
                "{t.quote}"
              </p>
            </div>
            <div className="pt-3 border-t border-gray-100">
              <div className="font-extrabold text-sm text-gray-900">{t.author}</div>
              <div className="text-xs font-semibold text-blue-700">{t.role}</div>
            </div>
          </Card>
        ))}
      </section>

      {/* Bottom CTA Banner */}
      <section className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-8 sm:p-10 shadow-lg flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Prêt à enfiler vos baskets ?</h2>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Inscrivez-vous dès aujourd'hui pour réserver vos créneaux d'entraînement et vivre l'aventure sportive ASH.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
          <Link to="/register" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-md rounded-xl px-6 py-3.5 cursor-pointer">
              S'inscrire maintenant
            </Button>
          </Link>
          <Link to="/contact" className="w-full sm:w-auto">
            <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border-white/20 rounded-xl px-6 py-3.5 cursor-pointer">
              Nous contacter
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

