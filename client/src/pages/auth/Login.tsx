import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { 
  Shield, 
  User, 
  Sparkles, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle,
  KeyRound,
  CheckCircle2,
  Trophy
} from 'lucide-react';
import { motion } from 'motion/react';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message || 'Identifiants incorrects. Veuillez réessayer.');
    }

    setLoading(false);
  };

  const fillCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 py-6 px-4">
      {/* Header Badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="text-center space-y-2"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-bold uppercase tracking-wider">
          <Trophy className="w-3.5 h-3.5 text-blue-600" />
          Espace Sécurisé ASH
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
          Connexion à votre Compte
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          Accédez à vos inscriptions, vos séances d'entraînement et vos documents sportifs.
        </p>
      </motion.div>

      {/* Main Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="p-6 sm:p-8 rounded-3xl border border-gray-150 shadow-md bg-white space-y-6">
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-start gap-3 text-xs sm:text-sm"
            >
              <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Erreur de connexion</p>
                <p className="mt-0.5 text-red-700">{error}</p>
              </div>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                <Mail size={13} className="text-blue-600" />
                Adresse E-mail *
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder="Ex: membre@appass.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm pl-3.5 pr-4"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                  <Lock size={13} className="text-blue-600" />
                  Mot de passe *
                </Label>
                <Link 
                  to="/forgot-password" 
                  className="text-xs text-blue-700 hover:text-blue-900 font-bold transition-colors"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Saisissez votre mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-600 h-11 text-sm pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                  title={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <Button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-800 hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Connexion en cours...</span>
              ) : (
                <>
                  <span>Se connecter</span>
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-gray-100 text-center">
            <p className="text-gray-600 text-xs sm:text-sm">
              Vous n'avez pas encore de compte ?{' '}
              <Link to="/register" className="text-blue-700 hover:text-blue-900 font-extrabold underline underline-offset-2 transition-colors">
                Inscrivez-vous ici
              </Link>
            </p>
          </div>
        </Card>
      </motion.div>

      {/* Demo Credentials Selector for Testing */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
      >
        <Card className="p-5 sm:p-6 rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-orange-50/30 to-amber-50/50 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-black text-xs sm:text-sm uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>Accès Rapide — Comptes de Démo</span>
            </div>
            <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full border border-amber-200">
              1-Clic
            </span>
          </div>
          
          <p className="text-xs text-amber-800/90 leading-relaxed font-medium">
            Cliquez sur un rôle ci-dessous pour remplir automatiquement le formulaire et tester l'application :
          </p>

          <div className="grid grid-cols-1 gap-2.5">
            {/* Member */}
            <button
              type="button"
              onClick={() => fillCredentials('demo@appass.fr', 'demo123')}
              className="flex items-center justify-between p-3 rounded-2xl border border-amber-200/90 bg-white hover:bg-amber-100/50 text-left transition-all text-xs group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition-colors">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-gray-900">Compte Adhérent / Membre</p>
                  <p className="text-gray-500 font-mono text-[11px]">demo@appass.fr • demo123</p>
                </div>
              </div>
              <span className="text-[10px] bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-1 rounded-full font-bold group-hover:bg-blue-600 group-hover:text-white transition-all">
                Membre
              </span>
            </button>

            {/* Coach */}
            <button
              type="button"
              onClick={() => fillCredentials('coach@ash.fr', 'coach123')}
              className="flex items-center justify-between p-3 rounded-2xl border border-amber-200/90 bg-white hover:bg-amber-100/50 text-left transition-all text-xs group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition-colors">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-gray-900">Compte Coach / Encadreur</p>
                  <p className="text-gray-500 font-mono text-[11px]">coach@ash.fr • coach123</p>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-bold group-hover:bg-emerald-600 group-hover:text-white transition-all">
                Coach
              </span>
            </button>

            {/* Admin */}
            <button
              type="button"
              onClick={() => fillCredentials('admin@ash.fr', 'admin123')}
              className="flex items-center justify-between p-3 rounded-2xl border border-amber-200/90 bg-white hover:bg-amber-100/50 text-left transition-all text-xs group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-700 group-hover:bg-purple-100 transition-colors">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-gray-900">Compte Admin / Bureau</p>
                  <p className="text-gray-500 font-mono text-[11px]">admin@ash.fr • admin123</p>
                </div>
              </div>
              <span className="text-[10px] bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-full font-bold group-hover:bg-purple-600 group-hover:text-white transition-all">
                Admin
              </span>
            </button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
