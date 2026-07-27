import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ScrollToTop } from './components/ScrollToTop';
import { Layout } from './pages/Layout';
import { Home } from './pages/home/Home';
import { About } from './pages/about/About';
import { Activities } from './pages/activities/Activities';
import { Contact } from './pages/contact/Contact';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { Dashboard } from './pages/dashboard/Dashboard';
import { ActivitiesAndSessions } from './pages/dashboard/ActivitiesAndSessions';
import { TournamentsPage } from './pages/dashboard/TournamentsPage';
import { MembersAndTeams } from './pages/dashboard/MembersAndTeams';
import { Equipments } from './pages/dashboard/Equipments';
import { AuditLog } from './pages/dashboard/AuditLog';
import { FinancesPage } from './pages/dashboard/FinancesPage';
import { BilanMoralFinancierInventaire } from './pages/dashboard/BilanMoralFinancierInventaire';
import { Settings } from './pages/dashboard/Settings';
import { Profile } from './pages/dashboard/Profile';
import { ActivitySignup } from './pages/dashboard/ActivitySignup';
import { PaymentPage } from './pages/dashboard/PaymentPage';
import { AdminPaymentReview } from './pages/dashboard/AdminPaymentReview';
import { ProtectedRoute } from './pages/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <ScrollToTop />
          <Layout>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            
            {/* Dashboard Routes */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/dashboard/planning" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard/activities-sessions" element={<ProtectedRoute><ActivitiesAndSessions /></ProtectedRoute>} />
            <Route path="/dashboard/activity-signup" element={<ProtectedRoute><ActivitySignup /></ProtectedRoute>} />
            <Route path="/dashboard/payment" element={<ProtectedRoute><PaymentPage /></ProtectedRoute>} />
            <Route path="/dashboard/admin-payments" element={<ProtectedRoute requiredRole="admin"><AdminPaymentReview /></ProtectedRoute>} />
            <Route path="/dashboard/tournaments" element={<ProtectedRoute requiredRole="admin"><TournamentsPage /></ProtectedRoute>} />
            <Route path="/dashboard/activities" element={<Navigate to="/dashboard/activities-sessions" replace />} />
            <Route path="/dashboard/sessions" element={<Navigate to="/dashboard/activities-sessions" replace />} />
            <Route path="/dashboard/members-teams" element={<ProtectedRoute requiredRole="admin"><MembersAndTeams /></ProtectedRoute>} />
            <Route path="/dashboard/members" element={<Navigate to="/dashboard/members-teams" replace />} />
            <Route path="/dashboard/teams" element={<Navigate to="/dashboard/members-teams" replace />} />
            <Route path="/dashboard/equipments" element={<ProtectedRoute allowedRoles={['admin', 'coach']}><Equipments /></ProtectedRoute>} />
            <Route path="/dashboard/finances" element={<ProtectedRoute requiredRole="admin"><FinancesPage /></ProtectedRoute>} />
            <Route path="/dashboard/bilan-moral-financier-inventaire" element={<ProtectedRoute requiredRole="admin"><BilanMoralFinancierInventaire /></ProtectedRoute>} />
            <Route path="/dashboard/bilan" element={<Navigate to="/dashboard/bilan-moral-financier-inventaire" replace />} />
            <Route path="/dashboard/inventaire-bilan" element={<Navigate to="/dashboard/bilan-moral-financier-inventaire" replace />} />
            <Route path="/dashboard/recipes" element={<Navigate to="/dashboard/finances" replace />} />
            <Route path="/dashboard/expenses" element={<Navigate to="/dashboard/finances" replace />} />
            <Route path="/dashboard/audit-log" element={<Navigate to="/dashboard/settings?tab=audit" replace />} />
            <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/dashboard/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </Router>
    </AuthProvider>
  </QueryClientProvider>
  );
}

export default App;
