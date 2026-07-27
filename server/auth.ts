import crypto from 'crypto';
import { dbAdapter } from './db-adapter.js';

const SESSION_SECRET = process.env.SESSION_SECRET || 'houra-sports-secret-key-change-in-production';
const SESSIONS = new Map<string, any>();

export interface AuthUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  avatar_url?: string | null;
  birth_date?: string | null;
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + SESSION_SECRET).digest('hex');
}

export async function createSession(user: AuthUser): Promise<string> {
  const token = generateToken();
  SESSIONS.set(token, {
    user,
    createdAt: Date.now()
  });
  return token;
}

export function getSession(token: string): AuthUser | null {
  const session = SESSIONS.get(token);
  if (!session) return null;
  
  // Session expires after 24 hours
  if (Date.now() - session.createdAt > 24 * 60 * 60 * 1000) {
    SESSIONS.delete(token);
    return null;
  }
  
  return session.user;
}

export function updateSessionUser(token: string, user: AuthUser): void {
  const session = SESSIONS.get(token);
  if (session) {
    session.user = user;
  }
}

export function deleteSession(token: string): void {
  SESSIONS.delete(token);
}

export async function registerUser(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  birthDate?: string,
  role?: string
): Promise<{ success: boolean; message: string; user?: AuthUser }> {
  try {
    const existingUser = await dbAdapter.getUserByEmail(email);

    if (existingUser) {
      return { success: false, message: 'Email already registered' };
    }

    const hashedPassword = hashPassword(password);
    const user = await dbAdapter.createUser({
      email,
      password: hashedPassword,
      first_name: firstName,
      last_name: lastName,
      role: role || 'member',
      birth_date: birthDate || null
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      avatar_url: user.avatar_url || null,
      birth_date: user.birth_date || null
    };

    return { success: true, message: 'User registered successfully', user: authUser };
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, message: 'Registration failed' };
  }
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ success: boolean; message: string; user?: AuthUser }> {
  try {
    const user = await dbAdapter.getUserByEmail(email);

    if (!user) {
      return { success: false, message: 'Invalid email or password' };
    }

    const hashedPassword = hashPassword(password);
    if (user.password !== hashedPassword) {
      return { success: false, message: 'Invalid email or password' };
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      avatar_url: user.avatar_url || null,
      birth_date: user.birth_date || null
    };

    return { success: true, message: 'Login successful', user: authUser };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, message: 'Login failed' };
  }
}

export async function seedAdminUser(): Promise<void> {
  try {
    const existingAdmin = await dbAdapter.getUserByEmail('admin@ash.fr');
    const hashedPassword = hashPassword('admin123');

    if (!existingAdmin) {
      await dbAdapter.createUser({
        email: 'admin@ash.fr',
        password: hashedPassword,
        first_name: 'Admin',
        last_name: 'Demo',
        role: 'admin'
      });
      console.log('Seeded demo admin user: admin@ash.fr / admin123');
    } else {
      // Force update password and role to ensure they match
      await dbAdapter.updateUserPassword('admin@ash.fr', hashedPassword);
      await dbAdapter.updateMemberRole(existingAdmin.id, 'admin');
      console.log('Demo admin user exists, validated password and admin role.');
    }
  } catch (error) {
    console.error('Error seeding admin user:', error);
  }
}

export async function seedDemoUser(): Promise<void> {
  try {
    const existingDemo = await dbAdapter.getUserByEmail('demo@appass.fr');
    const hashedPassword = hashPassword('demo123');

    if (!existingDemo) {
      await dbAdapter.createUser({
        email: 'demo@appass.fr',
        password: hashedPassword,
        first_name: 'Utilisateur',
        last_name: 'Démo',
        role: 'member'
      });
      console.log('Seeded demo user: demo@appass.fr / demo123');
    } else {
      // Force update password and role to ensure they match
      await dbAdapter.updateUserPassword('demo@appass.fr', hashedPassword);
      console.log('Demo user exists, validated password.');
    }
  } catch (error) {
    console.error('Error seeding demo user:', error);
  }
}

export async function seedCoachUser(): Promise<void> {
  try {
    const existingCoach = await dbAdapter.getUserByEmail('coach@ash.fr');
    const hashedPassword = hashPassword('coach123');

    if (!existingCoach) {
      await dbAdapter.createUser({
        email: 'coach@ash.fr',
        password: hashedPassword,
        first_name: 'Karim',
        last_name: 'Zidane',
        role: 'coach'
      });
      console.log('Seeded demo coach user: coach@ash.fr / coach123');
    } else {
      // Force update password and role to ensure they match
      await dbAdapter.updateUserPassword('coach@ash.fr', hashedPassword);
      await dbAdapter.updateMemberRole(existingCoach.id, 'coach');
      console.log('Demo coach user exists, validated password and coach role.');
    }
  } catch (error) {
    console.error('Error seeding coach user:', error);
  }
}


