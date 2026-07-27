import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from 'react';

export interface AuthUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  avatar_url?: string | null;
  birth_date?: string | null;
  phone?: string | null;
  emergency_name?: string | null;
  emergency_phone?: string | null;
  medical_notes?: string | null;
  tshirt_size?: string | null;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  gender?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  token: string | null;
  register: (email: string, password: string, firstName: string, lastName: string, birthDate: string, role: string, registrationCode?: string) => Promise<{ success: boolean; message?: string }>;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: AuthUser) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const checkAuth = useCallback(async (authToken: string) => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: { 'x-auth-token': authToken }
      });
      const data = await response.json();
      setUser(data.user);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('authToken');
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('authToken');
    if (storedToken) {
      setToken(storedToken);
      checkAuth(storedToken);
    } else {
      setLoading(false);
    }
  }, [checkAuth]);

  const register = useCallback(
    async (email: string, password: string, firstName: string, lastName: string, birthDate: string, role: string, registrationCode?: string) => {
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, firstName, lastName, birthDate, role, registrationCode })
        });
        const data = await response.json();
        if (data.success && data.token) {
          localStorage.setItem('authToken', data.token);
          setToken(data.token);
          setUser(data.user);
          return { success: true };
        }
        return { success: false, message: data.message };
      } catch (error) {
        return { success: false, message: 'Registration failed' };
      }
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password })
        });
        const data = await response.json();
        if (data.success && data.token) {
          localStorage.setItem('authToken', data.token);
          setToken(data.token);
          setUser(data.user);
          return { success: true };
        }
        return { success: false, message: data.message };
      } catch (error) {
        return { success: false, message: 'Login failed' };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'x-auth-token': token }
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    localStorage.removeItem('authToken');
    setToken(null);
    setUser(null);
  }, [token]);

  const updateUser = useCallback((updatedUser: AuthUser) => {
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, token, register, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
