import { ReactNode, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { useAuth } from '../hooks/useAuth';
import { 
  LogOut, 
  Menu, 
  X, 
  Home, 
  Info, 
  Calendar, 
  Mail, 
  LayoutDashboard, 
  Users, 
  Dumbbell, 
  Zap, 
  Settings, 
  Trophy, 
  User, 
  Wallet, 
  CreditCard, 
  FileSpreadsheet,
  ChevronRight,
  Sparkles,
  PhoneCall,
  ShieldCheck,
  Building
} from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Close menu on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isAdmin = user?.role === 'admin';
  const isCoach = user?.role === 'coach';

  const navLinks = isAdmin
    ? [
        { label: 'Tableau de bord', path: '/dashboard', icon: LayoutDashboard, category: 'Gestion' },
        { label: 'Membres & Équipes', path: '/dashboard/members-teams', icon: Users, category: 'Gestion' },
        { label: 'Validation des Paiements', path: '/dashboard/admin-payments', icon: CreditCard, category: 'Finance' },
        { label: 'Recettes & Dépenses', path: '/dashboard/finances', icon: Wallet, category: 'Finance' },
        { label: 'Bilan & Inventaire', path: '/dashboard/bilan-moral-financier-inventaire', icon: FileSpreadsheet, category: 'Finance' },
        { label: 'Gérer les Équipements', path: '/dashboard/equipments', icon: Dumbbell, category: 'Sports' },
        { label: 'Activités & Séances', path: '/dashboard/activities-sessions', icon: Zap, category: 'Sports' },
        { label: 'Gérer les Tournois', path: '/dashboard/tournaments', icon: Trophy, category: 'Sports' },
        { label: 'Mon Profil', path: '/dashboard/profile', icon: User, category: 'Compte' },
        { label: 'Paramètres', path: '/dashboard/settings', icon: Settings, category: 'Compte' },
      ]
    : isCoach
    ? [
        { label: 'Tableau de bord', path: '/dashboard', icon: LayoutDashboard, category: 'Espace Coach' },
        { label: 'Équipements Sportifs', path: '/dashboard/equipments', icon: Dumbbell, category: 'Espace Coach' },
        { label: 'Activités & Séances', path: '/dashboard/activity-signup', icon: Zap, category: 'Espace Coach' },
        { label: 'Mon Profil', path: '/dashboard/profile', icon: User, category: 'Compte' },
        { label: 'Paramètres', path: '/dashboard/settings', icon: Settings, category: 'Compte' },
      ]
    : user
    ? [
        { label: 'Tableau de bord', path: '/dashboard', icon: LayoutDashboard, category: 'Espace Membre' },
        { label: 'Inscriptions & Séances', path: '/dashboard/activity-signup', icon: Zap, category: 'Espace Membre' },
        { label: 'Mes Cotisations', path: '/dashboard/payment', icon: CreditCard, category: 'Espace Membre' },
        { label: 'Mon Profil', path: '/dashboard/profile', icon: User, category: 'Compte' },
        { label: 'Paramètres', path: '/dashboard/settings', icon: Settings, category: 'Compte' },
      ]
    : [
        { label: 'Accueil', path: '/', icon: Home },
        { label: 'À propos du Club', path: '/about', icon: Info },
        { label: 'Activités & Tarifs', path: '/activities', icon: Calendar },
        { label: 'Nous Contacter', path: '/contact', icon: Mail },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Toaster position="top-center" reverseOrder={false} />
      
      {/* Header / Navbar */}
      <nav className="bg-white/95 backdrop-blur-md shadow-xs sticky top-0 z-50 border-b border-gray-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link 
              to="/" 
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setMenuOpen(false);
              }}
              className="flex items-center space-x-2.5 group"
            >
              <div className="w-9 h-9 bg-gradient-to-br from-blue-800 to-blue-950 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-sm">
                <span className="text-white font-black text-sm tracking-wider">ASH</span>
              </div>
              <span className="font-black text-base sm:text-lg tracking-tight text-gray-900 group-hover:text-blue-800 transition-colors duration-200">
                <span className="inline sm:hidden">AS Houra</span>
                <span className="hidden sm:inline">Association Sportive Houra</span>
              </span>
            </Link>

            {/* Header Right Actions & Universal Hamburger Button */}
            <div className="flex items-center space-x-3">
              {user ? (
                <>
                  <div className="flex items-center space-x-2 bg-gray-50 border border-gray-200 py-1 px-2.5 rounded-full">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt="Avatar"
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs uppercase">
                        {user.first_name?.[0]}{user.last_name?.[0] || ''}
                      </div>
                    )}
                    <span className="text-xs text-gray-800 font-bold max-w-[110px] xl:max-w-[140px] truncate">
                      {user.first_name}
                    </span>
                  </div>
                  <Button
                    onClick={handleLogout}
                    variant="ghost"
                    size="sm"
                    className="hidden sm:flex text-gray-500 hover:text-red-600 hover:bg-red-50 text-xs cursor-pointer"
                  >
                    <LogOut size={14} className="mr-1" />
                    Déconnexion
                  </Button>
                </>
              ) : (
                <div className="hidden sm:flex items-center space-x-2">
                  <Link to="/login">
                    <Button variant="ghost" size="sm" className="text-gray-700 hover:text-gray-950 font-bold text-xs xl:text-sm cursor-pointer">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="sm" className="bg-blue-800 hover:bg-blue-700 text-white shadow-sm font-bold rounded-xl text-xs xl:text-sm cursor-pointer">
                      S'enregistrer
                    </Button>
                  </Link>
                </div>
              )}

              {/* Universal Hamburger Button (PC & Mobile) */}
              <motion.button
                onClick={() => setMenuOpen(!menuOpen)}
                whileTap={{ scale: 0.92 }}
                className={`flex items-center gap-2 px-3 py-2 rounded-2xl transition-all z-50 focus:outline-none cursor-pointer border ${
                  menuOpen 
                    ? 'bg-blue-50 border-blue-200 text-blue-800' 
                    : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50 shadow-2xs'
                }`}
                aria-label="Toggle navigation menu"
              >
                <div className="flex flex-col gap-1.2 justify-center items-center w-5 h-5 relative">
                  <motion.span
                    animate={menuOpen ? { rotate: 45, y: 6, backgroundColor: "#1e40af" } : { rotate: 0, y: 0, backgroundColor: "#1f2937" }}
                    transition={{ type: "spring", stiffness: 350, damping: 22 }}
                    className="w-5 h-0.5 rounded-full origin-center"
                  />
                  <motion.span
                    animate={menuOpen ? { opacity: 0, x: -10 } : { opacity: 1, x: 0, backgroundColor: "#1f2937" }}
                    transition={{ type: "spring", stiffness: 350, damping: 22 }}
                    className="w-5 h-0.5 rounded-full"
                  />
                  <motion.span
                    animate={menuOpen ? { rotate: -45, y: -6, backgroundColor: "#1e40af" } : { rotate: 0, y: 0, backgroundColor: "#1f2937" }}
                    transition={{ type: "spring", stiffness: 350, damping: 22 }}
                    className="w-5 h-0.5 rounded-full origin-center"
                  />
                </div>
                <span className="text-xs font-black uppercase tracking-wider hidden sm:inline">
                  {menuOpen ? 'Fermer' : 'Menu'}
                </span>
              </motion.button>
            </div>
          </div>
        </div>
      </nav>

      {/* Backdrop Overlay with smooth blur */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[90]"
            onClick={() => setMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Full-Featured Side Drawer Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed top-0 right-0 bottom-0 h-screen w-full max-w-sm sm:max-w-md bg-white z-[100] shadow-2xl flex flex-col border-l border-gray-200 overflow-hidden"
          >
              {/* Drawer Top Bar */}
              <div className="p-4 sm:p-5 border-b border-gray-150 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center font-black text-sm text-white shadow-inner">
                    ASH
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-white tracking-tight">AS Houra Sports</h3>
                    <p className="text-[11px] text-blue-300 flex items-center gap-1 font-medium">
                      <Sparkles size={11} className="text-amber-400" />
                      Menu de Navigation Officiel
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setMenuOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  aria-label="Fermer le menu"
                >
                  <X size={20} />
                </button>
              </div>

              {/* User Identity Card inside Drawer */}
              {user ? (
                <div className="p-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white border-b border-blue-950/40">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 min-w-0">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt="Avatar"
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-2xl object-cover border-2 border-white/30 shrink-0 shadow-sm"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-base uppercase shrink-0 border border-white/20">
                          {user.first_name?.[0]}{user.last_name?.[0] || ''}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-white truncate">
                          {user.first_name} {user.last_name || ''}
                        </div>
                        <div className="text-xs text-blue-200 truncate mt-0.5">
                          {user.email}
                        </div>
                      </div>
                    </div>

                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shrink-0 ${
                      isAdmin 
                        ? 'bg-purple-500/20 text-purple-200 border-purple-400/40' 
                        : isCoach 
                          ? 'bg-teal-500/20 text-teal-200 border-teal-400/40' 
                          : 'bg-blue-500/20 text-blue-200 border-blue-400/40'
                    }`}>
                      {isAdmin ? 'Admin' : isCoach ? 'Coach' : 'Membre'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-blue-50/70 border-b border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-600 text-white">
                      <Building size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-blue-950">Espace Adhérent AS Houra</p>
                      <p className="text-[11px] text-blue-700">Connectez-vous pour accéder à vos licences</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Scrollable Navigation Items */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* Categorized Navigation Links */}
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 px-3 mb-2">
                    {user ? "Navigation & Services" : "Menu Principal"}
                  </p>

                  <div className="space-y-1">
                    {navLinks.map((link, idx) => {
                      const isActive = location.pathname === link.path;
                      const IconComponent = link.icon;
                      return (
                        <motion.div
                          key={link.path}
                          initial={{ opacity: 0, x: 15 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.03, duration: 0.2 }}
                        >
                          <Link
                            to={link.path}
                            onClick={() => setMenuOpen(false)}
                            className={`flex items-center justify-between px-3.5 py-3 rounded-2xl transition-all duration-150 min-h-[46px] group ${
                              isActive
                                ? 'bg-blue-800 text-white font-bold shadow-md'
                                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-950 font-semibold'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div className={`p-2 rounded-xl transition-colors ${
                                isActive 
                                  ? 'bg-white/20 text-white' 
                                  : 'bg-gray-100 text-gray-600 group-hover:bg-blue-50 group-hover:text-blue-700'
                              }`}>
                                <IconComponent size={18} />
                              </div>
                              <span className="text-sm truncate">{link.label}</span>
                            </div>

                            <ChevronRight size={16} className={`transition-transform group-hover:translate-x-0.5 ${
                              isActive ? 'text-white' : 'text-gray-400'
                            }`} />
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Direct Action Badge for Guest / Quick Contact */}
                {!user && (
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 space-y-2 mt-4">
                    <div className="flex items-center gap-2 text-amber-900 font-extrabold text-xs uppercase tracking-wider">
                      <Sparkles size={14} className="text-amber-600" />
                      <span>Rejoignez l'AS Houra</span>
                    </div>
                    <p className="text-xs text-amber-800 leading-relaxed font-medium">
                      Accédez aux cours de Karaté, Handball, Gymnastique, Kickboxing, Musculation et bien d'autres disciplines.
                    </p>
                  </div>
                )}
              </div>

              {/* Drawer Bottom Sticky Footer */}
              <div className="p-4 border-t border-gray-150 bg-gray-50/80 backdrop-blur-xs space-y-2">
                {user ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/dashboard/profile"
                      onClick={() => setMenuOpen(false)}
                      className="px-3.5 py-3 flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-gray-900 font-bold text-xs shadow-2xs transition-all cursor-pointer"
                    >
                      <User size={15} className="text-blue-700" />
                      <span>Mon Profil</span>
                    </Link>

                    <Button
                      onClick={() => {
                        handleLogout();
                        setMenuOpen(false);
                      }}
                      variant="ghost"
                      className="w-full justify-center text-red-600 hover:text-red-700 hover:bg-red-50 px-3.5 py-3 h-auto rounded-xl border border-red-200 bg-white font-bold text-xs shadow-2xs transition-all cursor-pointer"
                    >
                      <LogOut size={15} className="mr-1.5 shrink-0" />
                      <span>Déconnexion</span>
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link to="/login" onClick={() => setMenuOpen(false)}>
                      <Button variant="outline" className="w-full rounded-xl py-3 h-auto font-bold text-xs border-gray-300 cursor-pointer">
                        Se connecter
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)}>
                      <Button className="w-full bg-blue-800 hover:bg-blue-700 text-white rounded-xl py-3 h-auto font-extrabold text-xs shadow-sm cursor-pointer">
                        S'enregistrer
                      </Button>
                    </Link>
                  </div>
                )}

                <div className="pt-2 text-center text-[10px] text-gray-400 font-medium">
                  AS Houra • Bouzeguene Tizi-Ouzou
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-white font-bold mb-4">Association Sportive Houra</h3>
              <p className="text-sm">Association sportive de premier plan proposant des activités et des entraînements de qualité.</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Liens rapides</h4>
              <ul className="text-sm space-y-2">
                <li><Link to="/about" className="hover:text-white">À propos de nous</Link></li>
                <li><Link to="/activities" className="hover:text-white">Activités</Link></li>
                <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Contact</h4>
              <p className="text-sm">Email: contact@association-houra.dz</p>
              <p className="text-sm">Phone: +213 (0) 5 53 41 94 05</p>
              <p className="text-sm">Village Houra Commune Bouzeguene 15140, Tizi-Ouzou</p>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; 2025 Association Sportive Houra. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

