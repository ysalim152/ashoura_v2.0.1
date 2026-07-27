import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { 
  User, 
  Mail, 
  Calendar, 
  Shield, 
  KeyRound, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft,
  AlertCircle, 
  CheckCircle2, 
  UserPlus, 
  Sparkles,
  Award,
  Info,
  Check,
  QrCode,
  FileText,
  BadgeCheck,
  ShieldCheck,
  Building
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function Register() {
  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [role, setRole] = useState('member');
  const [registrationCode, setRegistrationCode] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Settings & Navigation state
  const [isMemberCodeRequired, setIsMemberCodeRequired] = useState(false);
  const [openRegistration, setOpenRegistration] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data) {
          setIsMemberCodeRequired(!!data.isMemberCodeRequired);
          if (data.openRegistration !== undefined) {
            setOpenRegistration(data.openRegistration);
          }
        }
      })
      .catch(err => console.error("Impossible de charger les paramètres publics :", err));
  }, []);

  const { register } = useAuth();
  const navigate = useNavigate();

  // Password validation & strength score calculation
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  
  const calculatePasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-gray-200' };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 10) score += 1;
    if (/[A-Z]/.test(pass) && /[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, label: 'Faible', color: 'bg-red-500', text: 'text-red-600' };
    if (score === 2) return { score: 2, label: 'Moyen', color: 'bg-amber-500', text: 'text-amber-600' };
    if (score === 3) return { score: 3, label: 'Fort', color: 'bg-blue-600', text: 'text-blue-600' };
    return { score: 4, label: 'Très fort', color: 'bg-emerald-500', text: 'text-emerald-600' };
  };

  const pStrength = calculatePasswordStrength(password);

  // Prefill shortcut helpers for demo/testing
  const handleQuickPrefill = (presetRole: string) => {
    setError('');
    if (presetRole === 'member') {
      setFirstName('Julien');
      setLastName('Dupont');
      setEmail(`julien.dupont.${Math.floor(Math.random() * 1000)}@test.fr`);
      setBirthDate('1998-05-14');
      setRole('member');
      setRegistrationCode('');
      setPassword('Password123!');
      setConfirmPassword('Password123!');
    } else if (presetRole === 'coach') {
      setFirstName('Sarah');
      setLastName('Benali');
      setEmail(`sarah.coach.${Math.floor(Math.random() * 1000)}@ash.fr`);
      setBirthDate('1990-11-22');
      setRole('coach');
      setRegistrationCode('COACH123');
      setPassword('CoachPass123!');
      setConfirmPassword('CoachPass123!');
    } else if (presetRole === 'admin') {
      setFirstName('Marc');
      setLastName('Lemoine');
      setEmail(`marc.admin.${Math.floor(Math.random() * 1000)}@ash.fr`);
      setBirthDate('1982-03-08');
      setRole('admin');
      setRegistrationCode('ADMIN123');
      setPassword('AdminPass123!');
      setConfirmPassword('AdminPass123!');
    }
  };

  const handleNextStep = () => {
    setError('');
    if (currentStep === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Veuillez renseigner votre prénom et votre nom.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setError('Veuillez saisir une adresse email valide.');
        return;
      }
      if (!birthDate) {
        setError('La date de naissance est obligatoire.');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      const codeRequired = role === 'admin' || role === 'coach' || isMemberCodeRequired || !openRegistration;
      if (codeRequired && !registrationCode.trim()) {
        setError(`Le code d'accès est obligatoire pour le profil ${role === 'admin' ? 'Administrateur' : role === 'coach' ? 'Coach' : 'Adhérent'}.`);
        return;
      }
      setCurrentStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!agreeTerms) {
      setError('Vous devez accepter les conditions et la charte du club.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setLoading(true);
    const result = await register(email, password, firstName, lastName, birthDate, role, registrationCode);

    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message || 'L\'inscription a échoué. Veuillez vérifier vos informations.');
    }

    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-6 px-4 sm:px-6">
      {/* Top Banner Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="text-center space-y-3 max-w-2xl mx-auto"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-black uppercase tracking-wider">
          <UserPlus className="w-3.5 h-3.5 text-blue-600" />
          Espace d'Inscription Officiel — AS Houra
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">
          Rejoignez la Communauté Sportive
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 max-w-xl mx-auto leading-relaxed">
          Créez votre profil en quelques instants pour gérer vos licences, vos inscriptions aux événements et accéder à votre espace personnalisé.
        </p>
      </motion.div>

      {/* Main Grid: Form + Digital Card Preview Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column (Steps & Form) - 7 cols */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Step Indicator Bar */}
          <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-2xs flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className={`flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer ${
                currentStep === 1 ? 'text-blue-700' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-xs transition-all ${
                currentStep === 1 ? 'bg-blue-600 text-white ring-4 ring-blue-100' : currentStep > 1 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-500'
              }`}>
                {currentStep > 1 ? <Check size={14} /> : '1'}
              </div>
              <span className="hidden sm:inline">Identité</span>
            </button>

            <div className={`h-0.5 flex-1 mx-3 transition-colors ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`} />

            <button
              type="button"
              onClick={() => {
                if (firstName && lastName && email) setCurrentStep(2);
              }}
              className={`flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer ${
                currentStep === 2 ? 'text-blue-700' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-xs transition-all ${
                currentStep === 2 ? 'bg-blue-600 text-white ring-4 ring-blue-100' : currentStep > 2 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-500'
              }`}>
                {currentStep > 2 ? <Check size={14} /> : '2'}
              </div>
              <span className="hidden sm:inline">Rôle & Code</span>
            </button>

            <div className={`h-0.5 flex-1 mx-3 transition-colors ${currentStep >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`} />

            <button
              type="button"
              onClick={() => {
                if (firstName && lastName && email) setCurrentStep(3);
              }}
              className={`flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer ${
                currentStep === 3 ? 'text-blue-700' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-xs transition-all ${
                currentStep === 3 ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-gray-100 text-gray-500'
              }`}>
                3
              </div>
              <span className="hidden sm:inline">Sécurité</span>
            </button>
          </div>

          {/* Form Card */}
          <Card className="p-6 sm:p-8 rounded-3xl border border-gray-150 shadow-md bg-white space-y-6">
            
            {/* Global Error Alert */}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-start gap-3 text-xs sm:text-sm"
              >
                <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Information manquante ou erronée</p>
                  <p className="mt-0.5 text-red-700">{error}</p>
                </div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                
                {/* STEP 1: Personal Info */}
                {currentStep === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div className="border-b border-gray-100 pb-3">
                      <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                        <User className="text-blue-600" size={18} />
                        Étape 1 : Vos Informations Personnelles
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">Ces informations figureront sur votre licence sportive officielle.</p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-xs font-bold uppercase tracking-wider text-gray-700">
                          Prénom *
                        </Label>
                        <Input
                          id="firstName"
                          placeholder="Ex: Karim"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          required
                          className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-xs font-bold uppercase tracking-wider text-gray-700">
                          Nom *
                        </Label>
                        <Input
                          id="lastName"
                          placeholder="Ex: Ait-Ahmed"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          required
                          className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                        <Mail size={13} className="text-blue-600" />
                        Adresse E-mail *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Ex: karim.aitahmed@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="birthDate" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                        <Calendar size={13} className="text-blue-600" />
                        Date de naissance *
                      </Label>
                      <Input
                        id="birthDate"
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        required
                        className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm text-gray-800"
                      />
                    </div>

                    <div className="pt-2">
                      <Button
                        type="button"
                        onClick={handleNextStep}
                        className="w-full bg-blue-800 hover:bg-blue-700 text-white font-bold h-11 rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Continuer vers le Choix du Rôle</span>
                        <ArrowRight size={16} />
                      </Button>
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: Role & Registration Code */}
                {currentStep === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div className="border-b border-gray-100 pb-3">
                      <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                        <Shield className="text-blue-600" size={18} />
                        Étape 2 : Profil & Code d'Accès
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">Choisissez le rôle correspondant à votre statut dans l'association.</p>
                    </div>

                    {/* Role Selection Interactive Grid */}
                    <div className="space-y-2">
                      <Label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                        Sélectionnez votre Profil *
                      </Label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => setRole('member')}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            role === 'member'
                              ? 'bg-blue-50/80 border-blue-600 ring-2 ring-blue-600/20 text-blue-900 font-bold'
                              : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                              <User size={18} />
                            </div>
                            {role === 'member' && <CheckCircle2 size={18} className="text-blue-600" />}
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-gray-900">Adhérent</p>
                            <p className="text-[11px] text-gray-500 leading-tight mt-1 font-normal">
                              Joueur, athlète ou pratiquant régulier du club.
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRole('coach')}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            role === 'coach'
                              ? 'bg-teal-50/80 border-teal-600 ring-2 ring-teal-600/20 text-teal-900 font-bold'
                              : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                              <Award size={18} />
                            </div>
                            {role === 'coach' && <CheckCircle2 size={18} className="text-teal-600" />}
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-gray-900">Coach / Éducateur</p>
                            <p className="text-[11px] text-gray-500 leading-tight mt-1 font-normal">
                              Encadrement des équipes et gestion des entraînements.
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRole('admin')}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            role === 'admin'
                              ? 'bg-purple-50/80 border-purple-600 ring-2 ring-purple-600/20 text-purple-900 font-bold'
                              : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-medium'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
                              <Shield size={18} />
                            </div>
                            {role === 'admin' && <CheckCircle2 size={18} className="text-purple-600" />}
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-gray-900">Admin / Bureau</p>
                            <p className="text-[11px] text-gray-500 leading-tight mt-1 font-normal">
                              Dirigeant, gestion des membres et paramétrage.
                            </p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Registration Code Input */}
                    <div className="space-y-2">
                      <Label htmlFor="registrationCode" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <KeyRound size={13} className="text-blue-600" />
                          Code d'accès / Clé d'invitation
                        </span>
                        <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded-full text-gray-600 font-medium">
                          {(role === 'admin' || role === 'coach' || isMemberCodeRequired || !openRegistration) ? 'Obligatoire' : 'Optionnel'}
                        </span>
                      </Label>
                      <Input
                        id="registrationCode"
                        type="text"
                        value={registrationCode}
                        onChange={(e) => setRegistrationCode(e.target.value)}
                        placeholder={
                          role === 'admin'
                            ? "Entrez le code ADMIN (Ex: ADMIN123)"
                            : role === 'coach'
                              ? "Entrez le code COACH (Ex: COACH123)"
                              : isMemberCodeRequired 
                                ? "Entrez la clé Adhérent" 
                                : !openRegistration 
                                  ? "Clé d'invitation requise" 
                                  : "Code d'accès (optionnel)"
                        }
                        required={role === 'admin' || role === 'coach' || isMemberCodeRequired || !openRegistration}
                        className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm font-mono uppercase"
                      />

                      {role === 'admin' && (
                        <p className="text-xs text-purple-800 bg-purple-50 p-3 rounded-xl border border-purple-200 flex items-start gap-2">
                          <Info size={16} className="text-purple-600 shrink-0 mt-0.5" />
                          <span>Le rôle Administrateur nécessite le code d'accès sécurisé du bureau de l'AS Houra.</span>
                        </p>
                      )}
                      {role === 'coach' && (
                        <p className="text-xs text-teal-800 bg-teal-50 p-3 rounded-xl border border-teal-200 flex items-start gap-2">
                          <Info size={16} className="text-teal-600 shrink-0 mt-0.5" />
                          <span>Le rôle Coach requiert la clé d'encadrement sportive transmise par le responsable technique.</span>
                        </p>
                      )}
                      {role === 'member' && !openRegistration && !isMemberCodeRequired && (
                        <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200 flex items-start gap-2">
                          <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
                          <span>Les inscriptions publiques sont actuellement restreintes. Renseignez votre code d'invitation pour forcer la création de votre compte.</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        variant="outline"
                        className="w-1/3 rounded-xl h-11 text-sm font-semibold cursor-pointer border-gray-200 flex items-center justify-center gap-1"
                      >
                        <ArrowLeft size={16} />
                        <span>Retour</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={handleNextStep}
                        className="w-2/3 bg-blue-800 hover:bg-blue-700 text-white font-bold h-11 rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Étape Suivante : Sécurité</span>
                        <ArrowRight size={16} />
                      </Button>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: Passwords & Legal Charter */}
                {currentStep === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div className="border-b border-gray-100 pb-3">
                      <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                        <Lock className="text-blue-600" size={18} />
                        Étape 3 : Sécurité de votre Compte
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">Choisissez un mot de passe robuste pour sécuriser l'accès à vos données.</p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {/* Password */}
                      <div className="space-y-2">
                        <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                          Mot de passe *
                        </Label>
                        <div className="relative">
                          <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="6 caractères min."
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>

                      {/* Confirm Password */}
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                          Confirmation *
                        </Label>
                        <div className="relative">
                          <Input
                            id="confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="Répétez le mot de passe"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                          >
                            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Password Strength Meter */}
                    {password && (
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-150 space-y-2 text-xs">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-gray-600">Niveau de sécurité :</span>
                          <span className={pStrength.text}>{pStrength.label}</span>
                        </div>
                        <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden flex gap-1 p-0.5">
                          {[1, 2, 3, 4].map((step) => (
                            <div
                              key={step}
                              className={`h-full flex-1 rounded-full transition-all ${
                                step <= pStrength.score ? pStrength.color : 'bg-transparent'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                          <span className={password.length >= 6 ? 'text-emerald-600 font-bold' : 'text-gray-400'}>
                            ✓ 6 caractères minimum
                          </span>
                          <span className={passwordsMatch ? 'text-emerald-600 font-bold' : 'text-gray-400'}>
                            ✓ Confirmation identique
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Checkbox Terms & Conditions */}
                    <div className="pt-2">
                      <label className="flex items-start gap-3 p-3 rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-gray-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={agreeTerms}
                          onChange={(e) => setAgreeTerms(e.target.checked)}
                          className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                        />
                        <span className="text-xs text-gray-600 leading-normal">
                          J'accepte le <strong className="text-gray-800">Règlement Intérieur de l'AS Houra</strong>, la charte éthique du club ainsi que le traitement de mes données personnelles dans le cadre de ma licence.
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        variant="outline"
                        className="w-1/3 rounded-xl h-12 text-sm font-semibold cursor-pointer border-gray-200 flex items-center justify-center gap-1"
                      >
                        <ArrowLeft size={16} />
                        <span>Retour</span>
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={loading || !agreeTerms}
                        className="w-2/3 bg-blue-800 hover:bg-blue-700 text-white font-extrabold h-12 rounded-xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <span>Création du compte...</span>
                        ) : (
                          <>
                            <span>Valider et Créer mon Compte</span>
                            <CheckCircle2 size={18} />
                          </>
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </form>

            <div className="pt-4 border-t border-gray-100 text-center">
              <p className="text-gray-600 text-xs sm:text-sm">
                Vous possédez déjà un compte ?{' '}
                <Link to="/login" className="text-blue-700 hover:text-blue-900 font-extrabold underline underline-offset-2 transition-colors">
                  Connectez-vous à votre espace
                </Link>
              </p>
            </div>
          </Card>
        </div>

        {/* Right Column (Live Member Card Preview & Shortcuts) - 5 cols */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Dynamic Digital Member Card Preview */}
          <Card className="p-6 rounded-3xl border border-blue-200/80 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white shadow-xl relative overflow-hidden space-y-5">
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-600/30 border border-blue-400/30 text-blue-300">
                  <Building size={18} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-blue-300">AS Houra Sports</p>
                  <p className="text-[10px] text-gray-400">Carte Membre Virtuelle 2026-2027</p>
                </div>
              </div>

              <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                role === 'admin' 
                  ? 'bg-purple-500/20 text-purple-300 border-purple-400/30' 
                  : role === 'coach' 
                    ? 'bg-teal-500/20 text-teal-300 border-teal-400/30' 
                    : 'bg-blue-500/20 text-blue-300 border-blue-400/30'
              }`}>
                {role === 'admin' ? 'Administrateur' : role === 'coach' ? 'Coach' : 'Adhérent'}
              </span>
            </div>

            {/* Member Details */}
            <div className="space-y-3 py-1">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Titulaire du Compte</p>
                <p className="text-lg font-black text-white tracking-wide truncate">
                  {firstName || lastName ? `${firstName} ${lastName}` : 'Prénom Nom'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Adresse Email</p>
                  <p className="text-gray-200 font-medium truncate">{email || 'exemple@ash.fr'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase">Naissance</p>
                  <p className="text-gray-200 font-medium">{birthDate || 'JJ/MM/AAAA'}</p>
                </div>
              </div>
            </div>

            {/* Simulated Barcode & Footer */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode size={28} className="text-blue-300 opacity-90" />
                <div className="text-[9px] text-gray-400 font-mono">
                  <p>ID: ASH-{Math.floor(Math.random() * 8999 + 1000)}</p>
                  <p className="text-emerald-400 font-semibold">● Inscription active</p>
                </div>
              </div>
              <BadgeCheck size={22} className="text-blue-400 opacity-80" />
            </div>
          </Card>

          {/* Role Privileges Card */}
          <Card className="p-5 rounded-3xl border border-gray-200 bg-white shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-gray-900 font-extrabold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Avantages inclus avec le rôle ({role})</span>
            </div>

            <ul className="text-xs text-gray-600 space-y-2 pt-1">
              {role === 'member' && (
                <>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Inscriptions en 1-clic aux séances d'entraînement.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Suivi de cotisation et gestion des pièces justificatives.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Accès aux événements et tournois réservés aux membres.</span>
                  </li>
                </>
              )}

              {role === 'coach' && (
                <>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Gestion des listes d'émargement et pointage en direct.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Planification et animation des séances d'entraînement.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Communication directe avec les membres de l'équipe.</span>
                  </li>
                </>
              )}

              {role === 'admin' && (
                <>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Supervision globale du club, des effectifs et du budget.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Configuration des ouvertures d'inscriptions et des clés.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    <span>Export des rapports statistiques et comptables.</span>
                  </li>
                </>
              )}
            </ul>
          </Card>

          {/* Quick Demo Shortcuts Panel */}
          <Card className="p-5 rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-orange-50/30 to-amber-50/50 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Remplissage Automatique (Test Démo)</span>
              </div>
              <span className="text-[10px] bg-amber-200/80 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                1-Clic
              </span>
            </div>

            <p className="text-xs text-amber-800 leading-relaxed font-medium">
              Afin d'évaluer ou tester la création de compte rapidement, cliquez sur une configuration préremplie :
            </p>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickPrefill('member')}
                className="p-2.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-100/60 text-center transition-all cursor-pointer shadow-2xs group"
              >
                <p className="text-xs font-bold text-gray-900 group-hover:text-blue-700">Adhérent</p>
                <p className="text-[10px] text-gray-500">Julien Dupont</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickPrefill('coach')}
                className="p-2.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-100/60 text-center transition-all cursor-pointer shadow-2xs group"
              >
                <p className="text-xs font-bold text-gray-900 group-hover:text-teal-700">Coach</p>
                <p className="text-[10px] text-gray-500">Code COACH123</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickPrefill('admin')}
                className="p-2.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-100/60 text-center transition-all cursor-pointer shadow-2xs group"
              >
                <p className="text-xs font-bold text-gray-900 group-hover:text-purple-700">Admin</p>
                <p className="text-[10px] text-gray-500">Code ADMIN123</p>
              </button>
            </div>
          </Card>

        </div>

      </div>
    </div>
  );
}

