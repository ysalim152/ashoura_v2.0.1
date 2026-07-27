import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  Users,
  HeartHandshake,
  Activity,
  CheckCircle2,
  Target,
  ShieldCheck,
  Award,
  Sparkles,
  ArrowRight,
  MapPin,
  Mail,
  Phone,
  UserCheck,
  Calendar,
  Flame
} from 'lucide-react';
import { Card } from '../../components/ui/card';

export function About() {
  const stats = [
    { label: 'Adhérents passionnés', value: '500+', icon: Users, color: 'text-blue-600' },
    { label: 'Disciplines & Séances', value: '12+', icon: Activity, color: 'text-emerald-600' },
    { label: 'Coachs & Encadrants', value: '15+', icon: Award, color: 'text-amber-600' },
    { label: 'Taux de satisfaction', value: '98%', icon: Sparkles, color: 'text-purple-600' },
  ];

  const values = [
    {
      title: 'Excellence & Dépassement',
      description: 'Nous proposons un encadrement sportif de haut niveau adapté à chaque rythme, encourageant le développement de soi dans une ambiance stimulante.',
      icon: Trophy,
      badge: 'Performance',
      gradient: 'from-blue-600 to-indigo-700'
    },
    {
      title: 'Inclusivité & Accessibilité',
      description: 'L\'association est ouverte à toutes et tous, sans distinction d\'âge, de genre ou de niveau physique, avec des cotisations accessibles.',
      icon: HeartHandshake,
      badge: 'Solidarité',
      gradient: 'from-emerald-600 to-teal-700'
    },
    {
      title: 'Esprit de Communauté',
      description: 'Plus qu\'un club de sport, ASH est une grande famille où règnent la convivialité, le respect mutuel et le plaisir de se retrouver.',
      icon: Users,
      badge: 'Convivialité',
      gradient: 'from-amber-500 to-orange-600'
    },
    {
      title: 'Santé & Épanouissement',
      description: 'Nous faisons de la santé physique et mentale la priorité absolue en garantissant une pratique sécurisée et régulière.',
      icon: Activity,
      badge: 'Bien-être',
      gradient: 'from-purple-600 to-pink-600'
    },
  ];

  const strengths = [
    'Coachs certifiés et diplômés d\'État',
    'Créneaux horaires variés et flexibles',
    'Infrastructures & matériel sportif de qualité',
    'Organisation régulière de tournois et d\'événements',
    'Gestion et bilans associatifs 100% transparents',
    'Plateforme numérique dédiée pour le suivi et les inscriptions',
  ];

  const bureauMembers = [
    { name: 'Présidence ASH', role: 'Direction & Orientation Stratégique', icon: UserCheck },
    { name: 'Secrétariat Général', role: 'Coordination Administrative & Inscriptions', icon: Calendar },
    { name: 'Trésorerie Générale', role: 'Gestion Financière & Transparence', icon: ShieldCheck },
    { name: 'Direction Technique', role: 'Encadrement & Programmes Sportifs', icon: Flame },
  ];

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Banner Section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 text-white p-8 sm:p-12 shadow-xl border border-blue-900/50"
      >
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Association Sportive Houra (ASH)
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
            Inspirer la santé, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-200">
              unir la communauté par le sport
            </span>
          </h1>

          <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed font-normal">
            L’Association Sportive Houra se consacre avec passion à la promotion du bien-être physique, au dépassement de soi et à l’intégration sociale grâce à des disciplines variées et un encadrement bienveillant.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link to="/dashboard/activities-sessions">
              <button className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer">
                Découvrir nos activités
                <ArrowRight size={16} />
              </button>
            </Link>
            <Link to="/contact">
              <button className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-all cursor-pointer">
                Nous contacter
              </button>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Key Numbers / Stats */}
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

      {/* Mission & Vision Section */}
      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-7 sm:p-8 rounded-3xl border border-blue-100 bg-gradient-to-b from-blue-50/50 to-white shadow-xs space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Notre Mission</h2>
          <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
            Offrir des activités sportives accessibles et structurées qui favorisent la santé physique et mentale, renforcent les liens intergénérationnels et permettent à chaque membre de progresser en toute sécurité.
          </p>
        </Card>

        <Card className="p-7 sm:p-8 rounded-3xl border border-indigo-100 bg-gradient-to-b from-indigo-50/50 to-white shadow-xs space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Notre Vision</h2>
          <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
            Faire d’ASHoura une référence associative dynamique où le sport rime avec convivialité, intégrité et épanouissement personnel, en innovant continuellement dans nos événements et nos services aux adhérents.
          </p>
        </Card>
      </section>

      {/* Core Values */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Nos Valeurs Fondamentales</h2>
          <p className="text-sm text-gray-600">
            Les piliers qui guident chacune de nos actions et le comportement de nos équipes.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((val, idx) => {
            const Icon = val.icon;
            return (
              <motion.div
                key={val.title}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08, duration: 0.3 }}
              >
                <Card className="h-full p-6 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-all bg-white flex flex-col justify-between space-y-4 group">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`p-3 rounded-2xl bg-gradient-to-r ${val.gradient} text-white shadow-sm`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                        {val.badge}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-lg text-gray-900 group-hover:text-blue-700 transition-colors">
                      {val.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {val.description}
                    </p>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Strengths & Features */}
      <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 space-y-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider">
            Pourquoi nous choisir ?
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Les atouts majeurs de l'Association ASHoura
          </h2>
          <p className="text-sm text-slate-300">
            Un cadre structuré pour vous accompagner dans votre pratique sportive en toute sérénité.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
          {strengths.map((item, i) => (
            <div
              key={i}
              className="flex items-start space-x-3 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <span className="text-xs sm:text-sm text-slate-200 font-medium">{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Bureau & Governance */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Gouvernance & Bureau Exécutif</h2>
          <p className="text-sm text-gray-600">
            Une équipe engagée et bénévole au service de l'organisation sportive et du bon fonctionnement de l'association.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bureauMembers.map((member, i) => {
            const Icon = member.icon;
            return (
              <Card key={i} className="p-6 rounded-2xl border border-gray-150 shadow-xs bg-white text-center space-y-3 hover:border-blue-200 transition-colors">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-800 mx-auto flex items-center justify-center font-bold">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-gray-900">{member.name}</h3>
                  <p className="text-xs text-blue-700 font-semibold mt-1">{member.role}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Location & Contact Banner */}
      <section className="rounded-3xl border border-gray-200 bg-white p-8 sm:p-10 shadow-xs flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-4 max-w-xl">
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Prêt à nous rejoindre ?</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Que ce soit pour une reprise du sport, de la compétition ou simplement maintenir votre condition physique dans une ambiance conviviale, les portes d'ASHoura vous sont grandement ouvertes.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-2 text-xs font-semibold text-gray-700">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Complexe Sportif Houra</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span>contact@ashoura.org</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
          <Link to="/register" className="w-full sm:w-auto">
            <button className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-800 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all text-center cursor-pointer">
              S'inscrire maintenant
            </button>
          </Link>
          <Link to="/dashboard/activities-sessions" className="w-full sm:w-auto">
            <button className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm transition-all text-center cursor-pointer">
              Voir le planning
            </button>
          </Link>
        </div>
      </section>
    </div>
  );
}

