import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Mail, ShieldCheck, Lock, ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<1 | 2>(1); // 1 = Request, 2 = Verify & Reset
  const [loading, setLoading] = useState(false);
  const [simulatedEmail, setSimulatedEmail] = useState<{
    to: string;
    code: string;
    receivedAt: string;
  } | null>(null);

  const navigate = useNavigate();

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Veuillez entrer une adresse e-mail.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success(data.message || 'Code généré avec succès !');
        // Save simulation data so the user can easily copy/paste the code in the preview iframe
        if (data.code) {
          setSimulatedEmail({
            to: email,
            code: data.code,
            receivedAt: new Date().toLocaleTimeString()
          });
        }
        setStep(2);
      } else {
        toast.error(data.message || 'Une erreur est survenue.');
      }
    } catch (err) {
      toast.error('Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !newPassword || !confirmPassword) {
      toast.error('Veuillez remplir tous les champs.');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          code,
          newPassword
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Votre mot de passe a été réinitialisé !');
        navigate('/login');
      } else {
        toast.error(data.message || 'Une erreur est survenue.');
      }
    } catch (err) {
      toast.error('Erreur de connexion au serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <Card className="p-8">
        <div className="mb-6 flex items-center gap-2">
          <Link to="/login" className="text-gray-500 hover:text-gray-700">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold">Récupération de mot de passe</h1>
        </div>

        {step === 1 ? (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <p className="text-sm text-gray-600">
              Saisissez l'adresse e-mail associée à votre compte. Nous y enverrons un code de validation à 6 chiffres pour réinitialiser votre mot de passe.
            </p>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-500" />
                Adresse E-mail
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Ex: membre@ash.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full"
              />
            </div>

            <Button type="submit" className="w-full flex justify-center items-center gap-2" disabled={loading}>
              <Send className="w-4 h-4" />
              {loading ? 'Génération du code...' : 'Envoyer le code de réinitialisation'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-sm text-gray-600">
              Un e-mail de réinitialisation a été envoyé à <strong className="text-gray-900">{email}</strong>. 
              Veuillez saisir le code à 6 chiffres ci-dessous pour modifier votre mot de passe.
            </p>

            <div className="space-y-2">
              <Label htmlFor="code" className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gray-500" />
                Code de validation (6 chiffres)
              </Label>
              <Input
                id="code"
                type="text"
                placeholder="Ex: 482910"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                className="text-center font-mono text-lg tracking-widest"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-gray-500" />
                Nouveau mot de passe
              </Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Minimum 6 caractères"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-gray-500" />
                Confirmer le nouveau mot de passe
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Ressaisissez le mot de passe"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div className="flex gap-2">
              <Button 
                type="button" 
                variant="outline" 
                className="w-1/3" 
                onClick={() => {
                  setStep(1);
                  setSimulatedEmail(null);
                }}
              >
                Retour
              </Button>
              <Button type="submit" className="w-2/3" disabled={loading}>
                {loading ? 'Réinitialisation...' : 'Valider le mot de passe'}
              </Button>
            </div>
          </form>
        )}

        <p className="text-center text-gray-600 mt-6 text-sm">
          Retourner à la{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-semibold">
            page de connexion
          </Link>
        </p>
      </Card>

      {/* Interactive Email Inbox Simulator - absolute UI masterclass for testing in sandbox environments */}
      {simulatedEmail && (
        <div className="bg-slate-900 text-white rounded-xl overflow-hidden shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-slate-800 px-4 py-3 border-b border-slate-700 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-3.5 h-3.5 rounded-full bg-red-500"></div>
              <div className="w-3.5 h-3.5 rounded-full bg-yellow-500"></div>
              <div className="w-3.5 h-3.5 rounded-full bg-green-500"></div>
              <span className="text-xs text-slate-400 ml-2 font-mono">Boîte de réception simulée</span>
            </div>
            <span className="text-xs font-mono text-slate-500">{simulatedEmail.receivedAt}</span>
          </div>
          <div className="p-5 space-y-4">
            <div className="text-xs space-y-1.5 font-mono border-b border-slate-800 pb-3 text-slate-300">
              <p><span className="text-slate-500">De :</span> no-reply@appass.fr &lt;Association Sportive&gt;</p>
              <p><span className="text-slate-500">À :</span> {simulatedEmail.to}</p>
              <p><span className="text-slate-500">Objet :</span> Réinitialisation de votre mot de passe</p>
            </div>
            <div className="space-y-4">
              <p className="text-sm">Bonjour,</p>
              <p className="text-sm text-slate-300">
                Vous avez demandé une réinitialisation de votre mot de passe pour votre compte sur <span className="font-semibold text-white">AppAss</span>.
              </p>
              <div className="bg-slate-800 p-4 rounded-lg border border-slate-700 text-center space-y-2">
                <span className="text-xs uppercase tracking-widest text-slate-400 block font-semibold">Votre code secret à 6 chiffres :</span>
                <span className="text-3xl font-mono font-bold text-yellow-400 tracking-widest select-all">{simulatedEmail.code}</span>
                <span className="text-xs text-slate-500 block">Ce code est valide pendant 15 minutes. Ne le partagez jamais.</span>
              </div>
              <p className="text-xs text-slate-500">
                Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail en toute sécurité.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
