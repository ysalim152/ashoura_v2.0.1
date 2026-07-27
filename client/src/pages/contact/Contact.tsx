import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  MessageSquare, 
  Clock, 
  Sparkles, 
  HelpCircle, 
  ChevronDown,
  User,
  AtSign,
  FileText,
  Copy,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Renseignement général');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const subjects = [
    "Renseignement général",
    "Demande d'adhésion & Dossier",
    "Planning & Créneaux d'entraînements",
    "Organisation de tournoi",
    "Sponsoring & Partenariat",
    "Autre demande"
  ];

  const faqs = [
    {
      question: "Comment s'inscrire à une activité sportive à l'AS Houra ?",
      answer: "Vous pouvez vous inscrire directement en ligne en créant votre compte sur la plateforme, puis en sélectionnant votre discipline dans la rubrique 'Activités & Séances'. Un formulaire d'adhésion vous permettra de téléverser votre dossier et règlement."
    },
    {
      question: "Quels sont les documents obligatoires pour valider mon dossier ?",
      answer: "Pour toute validation d'adhésion sportive, un certificat médical de non-contre-indication à la pratique (ou le questionnaire de santé) ainsi que le règlement de la cotisation annuelle sont requis."
    },
    {
      question: "Est-il possible de faire une séance d'essai gratuite ?",
      answer: "Oui ! L'Association Sportive Houra propose 1 à 2 séances d'essai gratuites sur rendez-vous pour vous permettre de découvrir nos coachs et nos équipements avant de finaliser votre inscription."
    },
    {
      question: "Quels sont les moyens de paiement acceptés pour les cotisations ?",
      answer: "Nous acceptons les virements bancaires, les chèques à l'ordre de l'Association Sportive Houra, les espèces directement auprès du trésorier, et vous pouvez téléverser vos reçus de paiement depuis votre profil."
    }
  ];

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name, 
          email, 
          subject,
          message: `[Sujet: ${subject}]\n\n${message}` 
        })
      });

      if (response.ok) {
        setSuccess(true);
        setName('');
        setEmail('');
        setMessage('');
        setSubject('Renseignement général');
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.message || 'Échec de l’envoi du message. Veuillez réessayer.');
      }
    } catch (err) {
      setError('Une erreur réseau s’est produite. Veuillez vérifier votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12 pb-12 max-w-7xl mx-auto px-4 py-6">
      {/* Hero Header */}
      <motion.section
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
            Secrétariat & Bureau ASH
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
            Contactez l'Association
          </h1>

          <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed font-normal">
            Une question sur les adhésions, un renseignement sur le planning des séances ou une demande de partenariat ? Notre équipe est à votre entière disposition.
          </p>
        </div>
      </motion.section>

      {/* Main Grid: Contact Info Cards + Form */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Contact Info & Hours (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <h2 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-700" />
            Nos Coordonnées
          </h2>

          <div className="space-y-4">
            {/* Email Card */}
            <Card className="p-5 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-all bg-white relative overflow-hidden group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-blue-50 text-blue-700 shrink-0">
                    <Mail size={20} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Email officiel</span>
                    <a href="mailto:contact@association-houra.dz" className="font-bold text-gray-900 text-sm hover:text-blue-700 transition-colors">
                      contact@association-houra.dz
                    </a>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy('contact@association-houra.dz', 'email')}
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                  title="Copier l'email"
                >
                  {copiedField === 'email' ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                </button>
              </div>
            </Card>

            {/* Phone Card */}
            <Card className="p-5 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-all bg-white relative overflow-hidden group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 shrink-0">
                    <Phone size={20} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Téléphone / Secrétariat</span>
                    <a href="tel:+2130553419405" className="font-bold text-gray-900 text-sm hover:text-emerald-700 transition-colors">
                      +213 (0) 5 53 41 94 05
                    </a>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy('+2130553419405', 'phone')}
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                  title="Copier le numéro"
                >
                  {copiedField === 'phone' ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                </button>
              </div>
            </Card>

            {/* Address Card */}
            <Card className="p-5 rounded-2xl border border-gray-150 shadow-xs hover:shadow-md transition-all bg-white relative overflow-hidden group">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-amber-50 text-amber-700 shrink-0">
                  <MapPin size={20} />
                </div>
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Complexe Sportif</span>
                  <p className="font-bold text-gray-900 text-sm">
                    Houra, Bouzeguene
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">Wilaya de Tizi-Ouzou, Algérie</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Opening Hours Box */}
          <Card className="p-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/60 via-slate-50 to-indigo-50/40 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-blue-900 font-bold text-sm">
              <Clock size={18} className="text-blue-700" />
              <span>Horaires de la Permanence</span>
            </div>

            <div className="space-y-2 text-xs text-gray-700 border-t border-blue-100/80 pt-3">
              <div className="flex justify-between items-center py-1 border-b border-gray-100">
                <span className="font-medium text-gray-600">Samedi – Jeudi</span>
                <span className="font-bold text-gray-900">09h00 – 18h00</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-medium text-gray-600">Vendredi (Jour de match)</span>
                <span className="font-bold text-blue-700">08h00 – 12h00</span>
              </div>
            </div>
            <p className="text-[11px] text-gray-500 italic pt-1">
              * Les séances sportives du soir se poursuivent jusqu'à 21h00 selon le planning.
            </p>
          </Card>
        </div>

        {/* Right Side: Interactive Form (8 cols) */}
        <div className="lg:col-span-8">
          <Card className="p-6 sm:p-8 rounded-3xl border border-gray-150 shadow-sm bg-white space-y-6">
            <div>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">Formulaire de Message Direct</h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Remplissez les champs ci-dessous. Notre équipe vous recontactera sous 24 à 48 heures ouvrées.
              </p>
            </div>

            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-start gap-3 shadow-2xs"
              >
                <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold">Message transmis avec succès !</p>
                  <p className="mt-0.5 text-emerald-700">Merci de nous avoir contactés. Le secrétariat d'ASHoura traitera votre demande dans les plus brefs délais.</p>
                </div>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-start gap-3 shadow-2xs"
              >
                <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold">Erreur lors de l'envoi</p>
                  <p className="mt-0.5 text-red-700">{error}</p>
                </div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <User size={13} className="text-blue-600" />
                    Nom & Prénom *
                  </Label>
                  <Input
                    id="name"
                    placeholder="Ex: Karim Ait-Ahmed"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm"
                  />
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                    <AtSign size={13} className="text-blue-600" />
                    Adresse Email *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Ex: karim@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm"
                  />
                </div>
              </div>

              {/* Subject Dropdown */}
              <div className="space-y-2">
                <Label htmlFor="subject" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                  <FileText size={13} className="text-blue-600" />
                  Objet de votre demande
                </Label>
                <select
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-11 px-3.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium text-gray-800"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label htmlFor="message" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                  <MessageSquare size={13} className="text-blue-600" />
                  Votre Message *
                </Label>
                <textarea
                  id="message"
                  placeholder="Décrivez votre demande en quelques phrases..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  required
                  className="w-full p-3.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 text-gray-800 resize-y"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-800 hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span>Envoi en cours...</span>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Envoyer le Message</span>
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* FAQ Accordion Section */}
      <section className="space-y-6 pt-6 border-t border-gray-150">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider">
            <HelpCircle size={14} />
            Foire Aux Questions
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">Questions Fréquentes</h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Retrouvez rapidement les réponses aux interrogations les plus fréquentes des adhérents.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card
                key={idx}
                className="rounded-2xl border border-gray-150 overflow-hidden bg-white transition-all shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left font-bold text-sm sm:text-base text-gray-900 flex justify-between items-center gap-4 hover:bg-gray-50/80 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs flex items-center justify-center shrink-0 font-extrabold">
                      ?
                    </span>
                    {faq.question}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-gray-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-blue-700' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 sm:p-5 pt-0 text-xs sm:text-sm text-gray-600 border-t border-gray-100 bg-gray-50/40 leading-relaxed">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

