import { db } from './db.js';
import fs from 'fs';
import path from 'path';

let firestoreDb: any = null;
let useFirebase = false;

// Initialize Firebase dynamically if the configuration exists
async function initializeFirebase() {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (config.projectId && config.apiKey) {
        const { initializeApp } = await import('firebase/app');
        const { initializeFirestore, setLogLevel, doc, getDoc } = await import('firebase/firestore');
        
        const app = initializeApp(config);
        const settings = {
          experimentalForceLongPolling: true,
          ignoreUndefinedProperties: true
        };
        firestoreDb = config.firestoreDatabaseId 
          ? initializeFirestore(app, settings, config.firestoreDatabaseId)
          : initializeFirestore(app, settings);
        try {
          setLogLevel('error');
        } catch (e) {
          console.warn('Could not set Firestore log level:', e);
        }

        // Validate Firestore connectivity and quota limits
        try {
          await getDoc(doc(firestoreDb, '_health', 'check'));
          useFirebase = true;
          console.log('🔥 Firebase adapter: Firestore initialized successfully!');
        } catch (healthErr: any) {
          console.warn('⚠️ Firebase adapter health check returned error:', healthErr?.message || healthErr);
          if (
            healthErr?.code === 'resource-exhausted' ||
            healthErr?.message?.includes('RESOURCE_EXHAUSTED') ||
            healthErr?.message?.includes('Quota limit exceeded') ||
            healthErr?.message?.includes('Quota exceeded')
          ) {
            console.error('🛑 Firestore quota limit exceeded at startup! Falling back to local SQLite (Kysely) database.');
          }
          useFirebase = false;
        }
      }
    } catch (error) {
      console.error('❌ Firebase adapter initialization error:', error);
      useFirebase = false;
    }
  } else {
    console.log('ℹ️ Firebase adapter: firebase-applet-config.json not found, using SQLite (Kysely).');
  }
}

// Helper to safely execute Firebase operations with automatic SQLite fallback on quota/network error
export async function runWithFallback<T>(
  firebaseFn: () => Promise<T>,
  sqliteFn: () => Promise<T>
): Promise<T> {
  if (useFirebase) {
    try {
      return await firebaseFn();
    } catch (err: any) {
      console.warn('⚠️ Firestore operation error:', err?.message || err);
      if (
        err?.code === 'resource-exhausted' ||
        err?.code === 'permission-denied' ||
        err?.message?.includes('RESOURCE_EXHAUSTED') ||
        err?.message?.includes('Quota limit exceeded') ||
        err?.message?.includes('resource-exhausted') ||
        err?.message?.includes('Quota exceeded')
      ) {
        console.error('🛑 Firestore quota limit exceeded! Disabling Firebase adapter and switching to SQLite persistence.');
        useFirebase = false;
      }
      return await sqliteFn();
    }
  }
  return await sqliteFn();
}

// Trigger initialization
await initializeFirebase();

export { useFirebase };

function generateId(): number {
  return Date.now() + Math.floor(Math.random() * 1000);
}

// Convert Firestore document to Kysely-compatible objects
function docData(docSnap: any) {
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() };
}

export const dbAdapter = {
  // USER OPERATIONS
  async getUserByEmail(email: string) {
    const emailLower = email.toLowerCase();
    if (useFirebase) {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const q = query(collection(firestoreDb, 'users'), where('email', '==', emailLower));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const doc = snap.docs[0];
      return { id: Number(doc.id), ...doc.data() } as any;
    } else {
      return await db
        .selectFrom('users')
        .selectAll()
        .where('email', '=', emailLower)
        .executeTakeFirst();
    }
  },

  async getUserById(id: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'users', String(id)));
      if (!snap.exists()) return null;
      return { id: Number(snap.id), ...snap.data() } as any;
    } else {
      return await db
        .selectFrom('users')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async createUser(userData: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: string;
    birth_date?: string | null;
    avatar_url?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const emailLower = userData.email.toLowerCase();
    const newUser = {
      id,
      ...userData,
      email: emailLower,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'users', String(id)), {
        email: emailLower,
        password: userData.password,
        first_name: userData.first_name,
        last_name: userData.last_name,
        role: userData.role,
        birth_date: userData.birth_date || null,
        avatar_url: userData.avatar_url || null,
        created_at: now,
        updated_at: now
      });
      return newUser as any;
    } else {
      return await db
        .insertInto('users')
        .values({
          id,
          email: emailLower,
          password: userData.password,
          first_name: userData.first_name,
          last_name: userData.last_name,
          role: userData.role,
          birth_date: userData.birth_date || null,
          avatar_url: userData.avatar_url || null,
          created_at: now,
          updated_at: now
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateUserAvatar(userId: number, avatarUrl: string | null) {
    const now = new Date().toISOString();
    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'users', String(userId)), {
        avatar_url: avatarUrl,
        updated_at: now
      });
    } else {
      await db
        .updateTable('users')
        .set({
          avatar_url: avatarUrl,
          updated_at: now
        })
        .where('id', '=', userId)
        .execute();
    }
  },

  async updateUserPassword(email: string, passwordHash: string) {
    const emailLower = email.toLowerCase();
    if (useFirebase) {
      const { collection, getDocs, query, where, doc, updateDoc } = await import('firebase/firestore');
      const q = query(collection(firestoreDb, 'users'), where('email', '==', emailLower));
      const snap = await getDocs(q);
      if (snap.empty) throw new Error('User not found');
      const userDoc = snap.docs[0];
      await updateDoc(doc(firestoreDb, 'users', userDoc.id), {
        password: passwordHash,
        updated_at: new Date().toISOString()
      });
      return { id: Number(userDoc.id), email: emailLower };
    } else {
      return await db
        .updateTable('users')
        .set({
          password: passwordHash,
          updated_at: new Date().toISOString()
        })
        .where('email', '=', emailLower)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async getMembers() {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'users'));
      return snap.docs.map(doc => ({
        id: Number(doc.id),
        email: doc.data().email,
        first_name: doc.data().first_name,
        last_name: doc.data().last_name,
        role: doc.data().role,
        created_at: doc.data().created_at
      })) as any[];
    } else {
      return await db
        .selectFrom('users')
        .select(['id', 'email', 'first_name', 'last_name', 'role', 'created_at'])
        .execute();
    }
  },

  // ACTIVITY OPERATIONS
  async getActivities() {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'activities'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })) as any[];
    } else {
      return await db
        .selectFrom('activities')
        .selectAll()
        .execute();
    }
  },

  async getActivityById(id: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'activities', String(id)));
      if (!snap.exists()) return null;
      return { id: Number(snap.id), ...snap.data() } as any;
    } else {
      return await db
        .selectFrom('activities')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async createActivity(activityData: {
    name: string;
    description: string | null;
    color: string;
    category?: string | null;
    duration_minutes?: number | null;
    max_participants?: number | null;
    location?: string | null;
    requirements?: string | null;
    price_info?: string | null;
    status?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const newActivity = {
      id,
      name: activityData.name,
      description: activityData.description,
      color: activityData.color,
      category: activityData.category || null,
      duration_minutes: activityData.duration_minutes ? Number(activityData.duration_minutes) : null,
      max_participants: activityData.max_participants ? Number(activityData.max_participants) : null,
      location: activityData.location || null,
      requirements: activityData.requirements || null,
      price_info: activityData.price_info || null,
      status: activityData.status || 'Actif',
      image_url: null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'activities', String(id)), {
        name: activityData.name,
        description: activityData.description,
        color: activityData.color,
        category: activityData.category || null,
        duration_minutes: activityData.duration_minutes ? Number(activityData.duration_minutes) : null,
        max_participants: activityData.max_participants ? Number(activityData.max_participants) : null,
        location: activityData.location || null,
        requirements: activityData.requirements || null,
        price_info: activityData.price_info || null,
        status: activityData.status || 'Actif',
        image_url: null,
        created_at: now,
        updated_at: now
      });
      return newActivity as any;
    } else {
      return await db
        .insertInto('activities')
        .values({
          id,
          name: activityData.name,
          description: activityData.description,
          color: activityData.color,
          category: activityData.category || null,
          duration_minutes: activityData.duration_minutes ? Number(activityData.duration_minutes) : null,
          max_participants: activityData.max_participants ? Number(activityData.max_participants) : null,
          location: activityData.location || null,
          requirements: activityData.requirements || null,
          price_info: activityData.price_info || null,
          status: activityData.status || 'Actif',
          image_url: null,
          created_at: now,
          updated_at: now
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  // SESSION OPERATIONS
  async getSessions(includePast = false) {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const nowStr = new Date().toISOString();

      // Fetch all sessions
      const sessionsSnap = await getDocs(collection(firestoreDb, 'sessions'));
      const rawSessions = sessionsSnap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() }));

      // Filter upcoming sessions if includePast is false
      const sessionsToShow = includePast ? rawSessions : rawSessions.filter((s: any) => s.session_date > nowStr);

      // Fetch activities, registrations and users to resolve joins
      const activitiesSnap = await getDocs(collection(firestoreDb, 'activities'));
      const activitiesMap = new Map(activitiesSnap.docs.map(doc => [Number(doc.id), { id: Number(doc.id), ...doc.data() }]));

      const regsSnap = await getDocs(collection(firestoreDb, 'session_registrations'));
      const regs = regsSnap.docs.map(doc => doc.data());

      const usersSnap = await getDocs(collection(firestoreDb, 'users'));
      const usersMap = new Map(usersSnap.docs.map(doc => [Number(doc.id), { id: Number(doc.id), ...doc.data() }]));

      const enriched = sessionsToShow.map((session: any) => {
        const act = activitiesMap.get(Number(session.activity_id));
        const participantCount = regs.filter((r: any) => Number(r.session_id) === Number(session.id)).length;
        const coach = session.coach_id ? usersMap.get(Number(session.coach_id)) : null;

        return {
          id: session.id,
          title: session.title,
          description: session.description,
          session_date: session.session_date,
          duration_minutes: session.duration_minutes,
          location: session.location,
          max_participants: session.max_participants,
          level: session.level || 'Tous niveaux',
          status: session.status || 'Planifiée',
          activity_name: act ? (act as any).name : 'Autre',
          activity_id: session.activity_id,
          coach_id: session.coach_id,
          coach_first_name: coach ? (coach as any).first_name : null,
          coach_last_name: coach ? (coach as any).last_name : null,
          participant_count: participantCount
        };
      });

      // Sort by date ascending
      enriched.sort((a, b) => a.session_date.localeCompare(b.session_date));
      return enriched as any[];
    } else {
      let query = db
        .selectFrom('sessions')
        .leftJoin('activities', 'sessions.activity_id', 'activities.id')
        .leftJoin('users', 'sessions.coach_id', 'users.id')
        .select([
          'sessions.id',
          'sessions.title',
          'sessions.description',
          'sessions.session_date',
          'sessions.duration_minutes',
          'sessions.location',
          'sessions.max_participants',
          'sessions.level',
          'sessions.status',
          'activities.name as activity_name',
          'activities.id as activity_id',
          'sessions.coach_id',
          'users.first_name as coach_first_name',
          'users.last_name as coach_last_name',
          db.fn.count('session_registrations.id').as('participant_count')
        ])
        .leftJoin('session_registrations', 'sessions.id', 'session_registrations.session_id')
        .groupBy('sessions.id');

      if (!includePast) {
        query = query.where('sessions.session_date', '>', new Date().toISOString());
      }

      return await query.orderBy('sessions.session_date', 'asc').execute();
    }
  },

  async getSessionById(id: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'sessions', String(id)));
      if (!snap.exists()) return null;
      return { id: Number(snap.id), ...snap.data() } as any;
    } else {
      return await db
        .selectFrom('sessions')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async createSession(sessionData: {
    activityId: number;
    coach_id: number | null;
    title: string;
    description: string | null;
    sessionDate: string;
    durationMinutes: number | null;
    location: string | null;
    maxParticipants: number | null;
    level?: string | null;
    status?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const newSession = {
      id,
      activity_id: sessionData.activityId,
      coach_id: sessionData.coach_id,
      title: sessionData.title,
      description: sessionData.description,
      session_date: sessionData.sessionDate,
      duration_minutes: sessionData.durationMinutes,
      location: sessionData.location,
      max_participants: sessionData.maxParticipants,
      level: sessionData.level || 'Tous niveaux',
      status: sessionData.status || 'Planifiée',
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'sessions', String(id)), {
        activity_id: sessionData.activityId,
        coach_id: sessionData.coach_id,
        title: sessionData.title,
        description: sessionData.description,
        session_date: sessionData.sessionDate,
        duration_minutes: sessionData.durationMinutes,
        location: sessionData.location,
        max_participants: sessionData.maxParticipants,
        level: sessionData.level || 'Tous niveaux',
        status: sessionData.status || 'Planifiée',
        created_at: now,
        updated_at: now
      });
      return newSession as any;
    } else {
      return await db
        .insertInto('sessions')
        .values(newSession)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateSession(id: number, sessionData: {
    activityId?: number;
    coach_id?: number | null;
    title?: string;
    description?: string | null;
    sessionDate?: string;
    durationMinutes?: number | null;
    location?: string | null;
    maxParticipants?: number | null;
    level?: string | null;
    status?: string | null;
  }) {
    const now = new Date().toISOString();
    const updateData: any = {
      updated_at: now
    };
    if (sessionData.activityId !== undefined) updateData.activity_id = sessionData.activityId;
    if (sessionData.coach_id !== undefined) updateData.coach_id = sessionData.coach_id;
    if (sessionData.title !== undefined) updateData.title = sessionData.title;
    if (sessionData.description !== undefined) updateData.description = sessionData.description;
    if (sessionData.sessionDate !== undefined) updateData.session_date = sessionData.sessionDate;
    if (sessionData.durationMinutes !== undefined) updateData.duration_minutes = sessionData.durationMinutes;
    if (sessionData.location !== undefined) updateData.location = sessionData.location;
    if (sessionData.maxParticipants !== undefined) updateData.max_participants = sessionData.maxParticipants;
    if (sessionData.level !== undefined) updateData.level = sessionData.level;
    if (sessionData.status !== undefined) updateData.status = sessionData.status;

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'sessions', String(id)), updateData);
      return { id, ...updateData };
    } else {
      return await db
        .updateTable('sessions')
        .set(updateData)
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirst();
    }
  },

  async deleteSession(id: number) {
    if (useFirebase) {
      const { doc, deleteDoc, collection, query, where, getDocs, writeBatch } = await import('firebase/firestore');
      // Delete registrations first
      const q = query(collection(firestoreDb, 'session_registrations'), where('session_id', '==', id));
      const regsSnap = await getDocs(q);
      if (!regsSnap.empty) {
        const batch = writeBatch(firestoreDb);
        regsSnap.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
      }
      // Delete session
      await deleteDoc(doc(firestoreDb, 'sessions', String(id)));
      return true;
    } else {
      // Delete registrations first
      await db.deleteFrom('session_registrations').where('session_id', '=', id).execute();
      const result = await db.deleteFrom('sessions').where('id', '=', id).executeTakeFirst();
      return Number(result.numDeletedRows) > 0;
    }
  },

  // REGISTRATION OPERATIONS
  async registerForSession(sessionId: number, userId: number) {
    const id = generateId();
    const now = new Date().toISOString();

    if (useFirebase) {
      const { collection, query, where, getDocs, doc, setDoc } = await import('firebase/firestore');
      
      // Check unique constraint manually
      const q = query(
        collection(firestoreDb, 'session_registrations'),
        where('session_id', '==', sessionId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        throw new Error('UNIQUE constraint failed');
      }

      const reg = {
        id,
        session_id: sessionId,
        user_id: userId,
        status: 'registered',
        registered_at: now
      };

      await setDoc(doc(firestoreDb, 'session_registrations', String(id)), {
        session_id: sessionId,
        user_id: userId,
        status: 'registered',
        registered_at: now
      });

      return reg as any;
    } else {
      return await db
        .insertInto('session_registrations')
        .values({
          id,
          session_id: sessionId,
          user_id: userId,
          status: 'registered',
          registered_at: now
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async cancelRegistration(sessionId: number, userId: number) {
    if (useFirebase) {
      const { collection, query, where, getDocs, deleteDoc, doc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_registrations'),
        where('session_id', '==', sessionId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(doc(firestoreDb, 'session_registrations', d.id));
      }
      return { success: true };
    } else {
      await db
        .deleteFrom('session_registrations')
        .where('session_id', '=', sessionId)
        .where('user_id', '=', userId)
        .execute();
      return { success: true };
    }
  },

  async getSessionParticipants(sessionId: number) {
    if (useFirebase) {
      const { collection, query, where, getDocs, doc, getDoc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_registrations'),
        where('session_id', '==', sessionId)
      );
      const snap = await getDocs(q);
      const participants = [];

      for (const d of snap.docs) {
        const regData = d.data();
        const userDoc = await getDoc(doc(firestoreDb, 'users', String(regData.user_id)));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          participants.push({
            id: Number(userDoc.id),
            email: userData.email,
            first_name: userData.first_name,
            last_name: userData.last_name,
            registered_at: regData.registered_at,
            status: regData.status || 'registered'
          });
        }
      }

      return participants as any[];
    } else {
      return await db
        .selectFrom('session_registrations')
        .innerJoin('users', 'session_registrations.user_id', 'users.id')
        .select([
          'users.id',
          'users.email',
          'users.first_name',
          'users.last_name',
          'session_registrations.registered_at',
          'session_registrations.status as status'
        ])
        .where('session_id', '=', sessionId)
        .execute();
    }
  },

  async updateAttendance(sessionId: number, userId: number, status: string) {
    if (useFirebase) {
      const { collection, query, where, getDocs, doc, updateDoc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_registrations'),
        where('session_id', '==', sessionId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        await updateDoc(doc(firestoreDb, 'session_registrations', snap.docs[0].id), {
          status,
          updated_at: new Date().toISOString()
        });
      }
      return { success: true };
    } else {
      await db
        .updateTable('session_registrations')
        .set({ status })
        .where('session_id', '=', sessionId)
        .where('user_id', '=', userId)
        .execute();
      return { success: true };
    }
  },

  async getMemberAttendanceHistory(userId: number) {
    if (useFirebase) {
      const { collection, query, where, getDocs, doc, getDoc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_registrations'),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      const history = [];

      for (const d of snap.docs) {
        const regData = d.data();
        const sessionDoc = await getDoc(doc(firestoreDb, 'sessions', String(regData.session_id)));
        if (sessionDoc.exists()) {
          const sData = sessionDoc.data();
          let activityName = 'Discipline sportive';
          if (sData.activity_id) {
            const actDoc = await getDoc(doc(firestoreDb, 'activities', String(sData.activity_id)));
            if (actDoc.exists()) activityName = actDoc.data().name;
          }
          let coachName = 'Non assigné';
          if (sData.coach_id) {
            const coachDoc = await getDoc(doc(firestoreDb, 'users', String(sData.coach_id)));
            if (coachDoc.exists()) coachName = `${coachDoc.data().first_name} ${coachDoc.data().last_name}`;
          }

          history.push({
            session_id: Number(sessionDoc.id),
            title: sData.title,
            activity_name: activityName,
            session_date: sData.session_date,
            location: sData.location,
            coach_name: coachName,
            status: regData.status || 'registered',
            registered_at: regData.registered_at
          });
        }
      }

      return history.sort((a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime());
    } else {
      return await db
        .selectFrom('session_registrations')
        .innerJoin('sessions', 'session_registrations.session_id', 'sessions.id')
        .leftJoin('activities', 'sessions.activity_id', 'activities.id')
        .leftJoin('users as coach', 'sessions.coach_id', 'coach.id')
        .select([
          'sessions.id as session_id',
          'sessions.title as title',
          'sessions.session_date as session_date',
          'sessions.location as location',
          'activities.name as activity_name',
          'coach.first_name as coach_first_name',
          'coach.last_name as coach_last_name',
          'session_registrations.status as status',
          'session_registrations.registered_at as registered_at'
        ])
        .where('session_registrations.user_id', '=', userId)
        .orderBy('sessions.session_date', 'desc')
        .execute();
    }
  },


  // CONTACT OPERATIONS
  async createContact(contactData: {
    name: string;
    email: string;
    message: string;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const newContact = {
      id,
      ...contactData,
      created_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'contacts', String(id)), {
        name: contactData.name,
        email: contactData.email,
        message: contactData.message,
        created_at: now
      });
      return newContact as any;
    } else {
      return await db
        .insertInto('contacts')
        .values({
          id,
          name: contactData.name,
          email: contactData.email,
          message: contactData.message,
          created_at: now
        })
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  // ADMIN OPERATIONS
  async getMemberById(id: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'users', String(id)));
      if (!snap.exists()) return null;
      return { id: Number(snap.id), ...snap.data() } as any;
    } else {
      return await db
        .selectFrom('users')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async getAllMembers() {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'users'));
      return snap.docs.map(doc => ({
        id: Number(doc.id),
        email: doc.data().email,
        first_name: doc.data().first_name,
        last_name: doc.data().last_name,
        role: doc.data().role,
        created_at: doc.data().created_at
      })) as any[];
    } else {
      return await db
        .selectFrom('users')
        .select(['id', 'email', 'first_name', 'last_name', 'role', 'created_at'])
        .orderBy('created_at', 'desc')
        .execute();
    }
  },

  async getMembersPaginated(page: number, limit: number, search: string = '', sortBy: string = 'created_at', sortOrder: 'asc' | 'desc' = 'desc') {
    const offset = (page - 1) * limit;

    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'users'));
      let members = snap.docs.map(doc => ({
        id: Number(doc.id),
        email: doc.data().email,
        first_name: doc.data().first_name,
        last_name: doc.data().last_name,
        role: doc.data().role,
        created_at: doc.data().created_at
      }));

      if (search) {
        const searchLower = search.toLowerCase();
        members = members.filter(m => 
          (m.first_name || '').toLowerCase().includes(searchLower) ||
          (m.last_name || '').toLowerCase().includes(searchLower) ||
          (m.email || '').toLowerCase().includes(searchLower)
        );
      }

      // Sort members
      members.sort((a, b) => {
        let valA = a[sortBy as keyof typeof a] || '';
        let valB = b[sortBy as keyof typeof b] || '';
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortOrder === 'asc' 
          ? (valA < valB ? -1 : 1) 
          : (valB < valA ? -1 : 1);
      });

      const totalCount = members.length;
      const totalPages = Math.ceil(totalCount / limit);
      const paginatedMembers = members.slice(offset, offset + limit);

      return {
        members: paginatedMembers,
        totalPages,
        currentPage: page
      };
    } else {
      let countQuery = db.selectFrom('users').select(db.fn.count('id').as('count'));
      let selectQuery = db.selectFrom('users').select(['id', 'email', 'first_name', 'last_name', 'role', 'created_at']);
      
      if (search) {
        const searchLower = `%${search.toLowerCase()}%`;
        countQuery = countQuery.where((eb) => 
          eb.or([
            eb('first_name', 'like', searchLower),
            eb('last_name', 'like', searchLower),
            eb('email', 'like', searchLower)
          ])
        );
        selectQuery = selectQuery.where((eb) => 
          eb.or([
            eb('first_name', 'like', searchLower),
            eb('last_name', 'like', searchLower),
            eb('email', 'like', searchLower)
          ])
        );
      }

      const totalCountResult = await countQuery.executeTakeFirst();
      const totalCount = Number(totalCountResult?.count || 0);
      const totalPages = Math.ceil(totalCount / limit);

      let orderByCol: 'last_name' | 'email' | 'created_at' = 'created_at';
      if (sortBy === 'last_name' || sortBy === 'email' || sortBy === 'created_at') {
        orderByCol = sortBy;
      }

      const members = await selectQuery
        .orderBy(orderByCol, sortOrder)
        .limit(limit)
        .offset(offset)
        .execute();

      return {
        members,
        totalPages,
        currentPage: page
      };
    }
  },

  async updateMemberRole(memberId: number, role: string) {
    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'users', String(memberId)), {
        role,
        updated_at: new Date().toISOString()
      });
      return { id: memberId, role } as any;
    } else {
      return await db
        .updateTable('users')
        .set({ role, updated_at: new Date().toISOString() })
        .where('id', '=', memberId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateMember(memberId: number, data: { email: string; first_name: string; last_name: string; role: string }) {
    const emailLower = data.email.toLowerCase();
    const now = new Date().toISOString();
    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'users', String(memberId)), {
        email: emailLower,
        first_name: data.first_name,
        last_name: data.last_name,
        role: data.role,
        updated_at: now
      });
      return { id: memberId, ...data, email: emailLower, updated_at: now } as any;
    } else {
      return await db
        .updateTable('users')
        .set({
          email: emailLower,
          first_name: data.first_name,
          last_name: data.last_name,
          role: data.role,
          updated_at: now
        })
        .where('id', '=', memberId)
        .returningAll()
        .executeTakeFirstOrThrow() as any;
    }
  },

  async updateUserProfile(userId: number, data: {
    email: string;
    first_name: string;
    last_name: string;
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
  }) {
    const emailLower = data.email.toLowerCase();
    const now = new Date().toISOString();
    const updateObj: any = {
      email: emailLower,
      first_name: data.first_name,
      last_name: data.last_name,
      birth_date: data.birth_date || null,
      phone: data.phone || null,
      emergency_name: data.emergency_name || null,
      emergency_phone: data.emergency_phone || null,
      medical_notes: data.medical_notes || null,
      tshirt_size: data.tshirt_size || null,
      address: data.address || null,
      postal_code: data.postal_code || null,
      city: data.city || null,
      gender: data.gender || null,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'users', String(userId)), updateObj);
      return { id: userId, ...data, email: emailLower, updated_at: now } as any;
    } else {
      return await db
        .updateTable('users')
        .set(updateObj)
        .where('id', '=', userId)
        .returningAll()
        .executeTakeFirstOrThrow() as any;
    }
  },

  async deleteMember(memberId: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'users', String(memberId)));
    } else {
      await db
        .deleteFrom('users')
        .where('id', '=', memberId)
        .execute();
    }
  },

  async updateActivity(activityId: number, activityData: { 
    name: string; 
    description: string | null; 
    color: string;
    category?: string | null;
    duration_minutes?: number | null;
    max_participants?: number | null;
    location?: string | null;
    requirements?: string | null;
    price_info?: string | null;
    status?: string | null;
  }) {
    const now = new Date().toISOString();
    const updatedFields = {
      name: activityData.name,
      description: activityData.description,
      color: activityData.color,
      category: activityData.category || null,
      duration_minutes: activityData.duration_minutes ? Number(activityData.duration_minutes) : null,
      max_participants: activityData.max_participants ? Number(activityData.max_participants) : null,
      location: activityData.location || null,
      requirements: activityData.requirements || null,
      price_info: activityData.price_info || null,
      status: activityData.status || 'Actif',
      updated_at: now
    };

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'activities', String(activityId)), updatedFields);
      return { id: activityId, ...updatedFields } as any;
    } else {
      return await db
        .updateTable('activities')
        .set(updatedFields)
        .where('id', '=', activityId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async deleteActivity(activityId: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'activities', String(activityId)));
    } else {
      await db
        .deleteFrom('activities')
        .where('id', '=', activityId)
        .execute();
    }
  },

  async createAuditLog(logData: { userId: number; actionType: string; targetType: string; targetId: number | null; targetDescriptor: string }) {
    const id = generateId();
    const now = new Date().toISOString();
    
    let userName = 'Système';
    try {
      const userDoc = await this.getMemberById(logData.userId);
      if (userDoc) {
        userName = `${userDoc.first_name} ${userDoc.last_name}`;
      }
    } catch (e) {
      console.error('Error fetching user for audit log:', e);
    }

    const newLog = {
      id,
      user_id: logData.userId,
      user_name: userName,
      action_type: logData.actionType,
      target_type: logData.targetType,
      target_id: logData.targetId,
      target_descriptor: logData.targetDescriptor,
      created_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'audit_logs', String(id)), {
        user_id: logData.userId,
        user_name: userName,
        action_type: logData.actionType,
        target_type: logData.targetType,
        target_id: logData.targetId,
        target_descriptor: logData.targetDescriptor,
        created_at: now
      });
      return newLog as any;
    } else {
      return await db
        .insertInto('audit_logs')
        .values(newLog)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async getAuditLogs(
    page: number, 
    limit: number, 
    sortBy: string = 'created_at', 
    sortOrder: 'asc' | 'desc' = 'desc',
    filters?: {
      search?: string;
      actionType?: string;
      targetType?: string;
      startDate?: string;
      endDate?: string;
    }
  ) {
    const offset = (page - 1) * limit;

    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'audit_logs'));
      let logs = snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() }));

      // Extract unique action_types and target_types for filters
      const uniqueActions = Array.from(new Set(logs.map((l: any) => l.action_type).filter(Boolean)));
      const uniqueTargets = Array.from(new Set(logs.map((l: any) => l.target_type).filter(Boolean)));

      // Apply filters
      if (filters) {
        const { search, actionType, targetType, startDate, endDate } = filters;
        if (search) {
          const searchLower = search.toLowerCase();
          logs = logs.filter((l: any) => 
            (l.user_name || '').toLowerCase().includes(searchLower) ||
            (l.target_descriptor || '').toLowerCase().includes(searchLower) ||
            (l.action_type || '').toLowerCase().includes(searchLower)
          );
        }
        if (actionType) {
          logs = logs.filter((l: any) => l.action_type === actionType);
        }
        if (targetType) {
          logs = logs.filter((l: any) => l.target_type === targetType);
        }
        if (startDate) {
          logs = logs.filter((l: any) => l.created_at >= startDate);
        }
        if (endDate) {
          logs = logs.filter((l: any) => l.created_at <= endDate);
        }
      }

      // Sort logs
      logs.sort((a: any, b: any) => {
        let valA = a[sortBy] || '';
        let valB = b[sortBy] || '';
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortOrder === 'asc' 
          ? (valA < valB ? -1 : 1) 
          : (valB < valA ? -1 : 1);
      });

      const totalCount = logs.length;
      const totalPages = Math.ceil(totalCount / limit);
      const paginatedLogs = logs.slice(offset, offset + limit);

      return {
        logs: paginatedLogs,
        totalPages,
        currentPage: page,
        totalCount,
        uniqueActions,
        uniqueTargets
      };
    } else {
      // Fetch dynamic lists of action_types and target_types
      const uniqueActionsResult = await db
        .selectFrom('audit_logs')
        .select('action_type')
        .distinct()
        .execute();
      const uniqueTargetsResult = await db
        .selectFrom('audit_logs')
        .select('target_type')
        .distinct()
        .execute();

      const uniqueActions = uniqueActionsResult.map(r => r.action_type).filter(Boolean);
      const uniqueTargets = uniqueTargetsResult.map(r => r.target_type).filter(Boolean);

      let countQuery = db
        .selectFrom('audit_logs')
        .select(db.fn.count('id').as('count'));
      
      let selectQuery = db
        .selectFrom('audit_logs')
        .selectAll();

      if (filters) {
        const { search, actionType, targetType, startDate, endDate } = filters;
        if (search) {
          const searchLower = `%${search.toLowerCase()}%`;
          const filterSearch = (eb: any) => eb.or([
            eb('user_name', 'like', searchLower),
            eb('target_descriptor', 'like', searchLower),
            eb('action_type', 'like', searchLower)
          ]);
          countQuery = countQuery.where(filterSearch);
          selectQuery = selectQuery.where(filterSearch);
        }
        if (actionType) {
          countQuery = countQuery.where('action_type', '=', actionType);
          selectQuery = selectQuery.where('action_type', '=', actionType);
        }
        if (targetType) {
          countQuery = countQuery.where('target_type', '=', targetType);
          selectQuery = selectQuery.where('target_type', '=', targetType);
        }
        if (startDate) {
          countQuery = countQuery.where('created_at', '>=', startDate);
          selectQuery = selectQuery.where('created_at', '>=', startDate);
        }
        if (endDate) {
          countQuery = countQuery.where('created_at', '<=', endDate);
          selectQuery = selectQuery.where('created_at', '<=', endDate);
        }
      }

      const totalCountResult = await countQuery.executeTakeFirst();
      const totalCount = Number(totalCountResult?.count || 0);
      const totalPages = Math.ceil(totalCount / limit);

      let orderByCol: 'user_name' | 'action_type' | 'created_at' = 'created_at';
      if (sortBy === 'user_name' || sortBy === 'action_type' || sortBy === 'created_at') {
        orderByCol = sortBy;
      }

      const logs = await selectQuery
        .orderBy(orderByCol, sortOrder)
        .limit(limit)
        .offset(offset)
        .execute();

      return {
        logs,
        totalPages,
        currentPage: page,
        totalCount,
        uniqueActions,
        uniqueTargets
      };
    }
  },

  async getTeams() {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'teams'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })) as any[];
    } else {
      return await db
        .selectFrom('teams')
        .selectAll()
        .execute() as any[];
    }
  },

  async getTeamById(teamId: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'teams', String(teamId)));
      return snap.exists() ? ({ id: Number(snap.id), ...snap.data() } as any) : null;
    } else {
      return await db
        .selectFrom('teams')
        .selectAll()
        .where('id', '=', teamId)
        .executeTakeFirst() as any;
    }
  },

  async createTeam(teamData: { 
    name: string; 
    description: string | null;
    category?: string | null;
    coach_name?: string | null;
    schedule?: string | null;
    division?: string | null;
    max_members?: number | null;
    gender?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const newTeam = {
      id,
      name: teamData.name,
      description: teamData.description,
      category: teamData.category || null,
      coach_name: teamData.coach_name || null,
      schedule: teamData.schedule || null,
      division: teamData.division || null,
      max_members: teamData.max_members ? Number(teamData.max_members) : null,
      gender: teamData.gender || null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'teams', String(id)), {
        name: teamData.name,
        description: teamData.description,
        category: teamData.category || null,
        coach_name: teamData.coach_name || null,
        schedule: teamData.schedule || null,
        division: teamData.division || null,
        max_members: teamData.max_members ? Number(teamData.max_members) : null,
        gender: teamData.gender || null,
        created_at: now,
        updated_at: now
      });
      return newTeam as any;
    } else {
      return await db
        .insertInto('teams')
        .values(newTeam)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateTeam(teamId: number, teamData: { 
    name: string; 
    description: string | null;
    category?: string | null;
    coach_name?: string | null;
    schedule?: string | null;
    division?: string | null;
    max_members?: number | null;
    gender?: string | null;
  }) {
    const now = new Date().toISOString();
    const updatedData = {
      name: teamData.name,
      description: teamData.description,
      category: teamData.category || null,
      coach_name: teamData.coach_name || null,
      schedule: teamData.schedule || null,
      division: teamData.division || null,
      max_members: teamData.max_members ? Number(teamData.max_members) : null,
      gender: teamData.gender || null,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'teams', String(teamId)), updatedData);
      return { id: teamId, ...updatedData };
    } else {
      return await db
        .updateTable('teams')
        .set(updatedData)
        .where('id', '=', teamId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async deleteTeam(teamId: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'teams', String(teamId)));
    } else {
      await db
        .deleteFrom('teams')
        .where('id', '=', teamId)
        .execute();
    }
  },

  async getEquipments() {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'equipments'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })) as any[];
    } else {
      return await db
        .selectFrom('equipments')
        .selectAll()
        .execute() as any[];
    }
  },

  async getEquipmentById(equipmentId: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'equipments', String(equipmentId)));
      return snap.exists() ? ({ id: Number(snap.id), ...snap.data() } as any) : null;
    } else {
      return await db
        .selectFrom('equipments')
        .selectAll()
        .where('id', '=', equipmentId)
        .executeTakeFirst() as any;
    }
  },

  async createEquipment(equipmentData: { 
    name: string; 
    description: string | null; 
    quantity: number; 
    status: string;
    category?: string | null;
    location?: string | null;
    brand?: string | null;
    purchase_date?: string | null;
    last_inspection_date?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const newEquipment = {
      id,
      name: equipmentData.name,
      description: equipmentData.description,
      quantity: Number(equipmentData.quantity),
      status: equipmentData.status,
      category: equipmentData.category || null,
      location: equipmentData.location || null,
      brand: equipmentData.brand || null,
      purchase_date: equipmentData.purchase_date || null,
      last_inspection_date: equipmentData.last_inspection_date || null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'equipments', String(id)), {
        name: equipmentData.name,
        description: equipmentData.description,
        quantity: Number(equipmentData.quantity),
        status: equipmentData.status,
        category: equipmentData.category || null,
        location: equipmentData.location || null,
        brand: equipmentData.brand || null,
        purchase_date: equipmentData.purchase_date || null,
        last_inspection_date: equipmentData.last_inspection_date || null,
        created_at: now,
        updated_at: now
      });
      return newEquipment as any;
    } else {
      return await db
        .insertInto('equipments')
        .values(newEquipment)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateEquipment(equipmentId: number, equipmentData: { 
    name: string; 
    description: string | null; 
    quantity: number; 
    status: string;
    category?: string | null;
    location?: string | null;
    brand?: string | null;
    purchase_date?: string | null;
    last_inspection_date?: string | null;
  }) {
    const now = new Date().toISOString();
    const updatedData = {
      name: equipmentData.name,
      description: equipmentData.description,
      quantity: Number(equipmentData.quantity),
      status: equipmentData.status,
      category: equipmentData.category || null,
      location: equipmentData.location || null,
      brand: equipmentData.brand || null,
      purchase_date: equipmentData.purchase_date || null,
      last_inspection_date: equipmentData.last_inspection_date || null,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'equipments', String(equipmentId)), updatedData);
      return { id: equipmentId, ...updatedData };
    } else {
      return await db
        .updateTable('equipments')
        .set(updatedData)
        .where('id', '=', equipmentId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async deleteEquipment(equipmentId: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'equipments', String(equipmentId)));
    } else {
      await db
        .deleteFrom('equipments')
        .where('id', '=', equipmentId)
        .execute();
    }
  },

  // EQUIPMENT REQUESTS OPERATIONS
  async getEquipmentRequests(coachId?: number) {
    if (useFirebase) {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      let q = collection(firestoreDb, 'equipment_requests');
      if (coachId) {
        const snap = await getDocs(query(q, where('coach_id', '==', coachId)));
        return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })).sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      } else {
        const snap = await getDocs(q);
        return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })).sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      }
    } else {
      let query = db.selectFrom('equipment_requests').selectAll();
      if (coachId) {
        query = query.where('coach_id', '=', coachId);
      }
      return await query.orderBy('created_at', 'desc').execute() as any[];
    }
  },

  async getEquipmentRequestById(id: number) {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'equipment_requests', String(id)));
      return snap.exists() ? ({ id: Number(snap.id), ...snap.data() } as any) : null;
    } else {
      return await db
        .selectFrom('equipment_requests')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst() as any;
    }
  },

  async createEquipmentRequest(requestData: {
    coach_id: number;
    coach_name: string;
    session_id?: number | null;
    session_title?: string | null;
    items: any[];
    notes?: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const itemsJson = typeof requestData.items === 'string' ? requestData.items : JSON.stringify(requestData.items || []);
    
    const newRequest = {
      id,
      coach_id: requestData.coach_id,
      coach_name: requestData.coach_name,
      session_id: requestData.session_id || null,
      session_title: requestData.session_title || null,
      items: itemsJson,
      status: 'pending',
      notes: requestData.notes || null,
      admin_notes: null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'equipment_requests', String(id)), newRequest);
      return newRequest as any;
    } else {
      return await db
        .insertInto('equipment_requests')
        .values(newRequest)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateEquipmentRequest(id: number, data: {
    status?: string;
    items?: any[];
    notes?: string | null;
    admin_notes?: string | null;
  }) {
    const now = new Date().toISOString();
    const updatePayload: any = { updated_at: now };
    if (data.status !== undefined) updatePayload.status = data.status;
    if (data.items !== undefined) {
      updatePayload.items = typeof data.items === 'string' ? data.items : JSON.stringify(data.items);
    }
    if (data.notes !== undefined) updatePayload.notes = data.notes;
    if (data.admin_notes !== undefined) updatePayload.admin_notes = data.admin_notes;

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'equipment_requests', String(id)), updatePayload);
      return { id, ...updatePayload };
    } else {
      return await db
        .updateTable('equipment_requests')
        .set(updatePayload)
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async deleteEquipmentRequest(id: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'equipment_requests', String(id)));
    } else {
      await db
        .deleteFrom('equipment_requests')
        .where('id', '=', id)
        .execute();
    }
  },

  // TOURNAMENT OPERATIONS
  async getTournaments(): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'tournaments'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() }));
    } else {
      return await db
        .selectFrom('tournaments')
        .selectAll()
        .execute();
    }
  },

  async createTournament(tournamentData: {
    name: string;
    description: string | null;
    activity_id: number;
    start_date: string;
    end_date: string;
    registration_deadline: string;
    format: string;
    max_participants: number | null;
    status: string;
    location: string | null;
    price_info: string | null;
    rules: string | null;
  }) {
    const id = generateId();
    const now = new Date().toISOString();
    const data = {
      id,
      name: tournamentData.name,
      description: tournamentData.description || null,
      activity_id: Number(tournamentData.activity_id),
      start_date: tournamentData.start_date,
      end_date: tournamentData.end_date,
      registration_deadline: tournamentData.registration_deadline,
      format: tournamentData.format,
      max_participants: tournamentData.max_participants ? Number(tournamentData.max_participants) : null,
      status: tournamentData.status || 'Inscriptions',
      location: tournamentData.location || null,
      price_info: tournamentData.price_info || null,
      rules: tournamentData.rules || null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'tournaments', String(id)), data);
      return data;
    } else {
      return await db
        .insertInto('tournaments')
        .values(data)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateTournament(tournamentId: number, tournamentData: {
    name: string;
    description: string | null;
    activity_id: number;
    start_date: string;
    end_date: string;
    registration_deadline: string;
    format: string;
    max_participants: number | null;
    status: string;
    location: string | null;
    price_info: string | null;
    rules: string | null;
  }) {
    const now = new Date().toISOString();
    const data = {
      name: tournamentData.name,
      description: tournamentData.description || null,
      activity_id: Number(tournamentData.activity_id),
      start_date: tournamentData.start_date,
      end_date: tournamentData.end_date,
      registration_deadline: tournamentData.registration_deadline,
      format: tournamentData.format,
      max_participants: tournamentData.max_participants ? Number(tournamentData.max_participants) : null,
      status: tournamentData.status,
      location: tournamentData.location || null,
      price_info: tournamentData.price_info || null,
      rules: tournamentData.rules || null,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'tournaments', String(tournamentId)), data);
      return { id: tournamentId, ...data, updated_at: now };
    } else {
      return await db
        .updateTable('tournaments')
        .set(data)
        .where('id', '=', tournamentId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async deleteTournament(tournamentId: number) {
    if (useFirebase) {
      const { doc, deleteDoc, collection, getDocs, writeBatch } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'tournaments', String(tournamentId)));
      
      // Clean up participants
      const partSnap = await getDocs(collection(firestoreDb, 'tournament_participants'));
      const batch = writeBatch(firestoreDb);
      partSnap.docs.forEach((docSnap) => {
        if (Number(docSnap.data().tournament_id) === tournamentId) {
          batch.delete(docSnap.ref);
        }
      });
      // Clean up matches
      const matchSnap = await getDocs(collection(firestoreDb, 'tournament_matches'));
      matchSnap.docs.forEach((docSnap) => {
        if (Number(docSnap.data().tournament_id) === tournamentId) {
          batch.delete(docSnap.ref);
        }
      });
      await batch.commit();
    } else {
      await db
        .deleteFrom('tournaments')
        .where('id', '=', tournamentId)
        .execute();
      
      await db
        .deleteFrom('tournament_participants')
        .where('tournament_id', '=', tournamentId)
        .execute();

      await db
        .deleteFrom('tournament_matches')
        .where('tournament_id', '=', tournamentId)
        .execute();
    }
  },

  async getTournamentParticipants(tournamentId: number): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'tournament_participants'));
      return snap.docs
        .map(doc => ({ id: Number(doc.id), ...doc.data() }))
        .filter((p: any) => Number(p.tournament_id) === tournamentId);
    } else {
      return await db
        .selectFrom('tournament_participants')
        .selectAll()
        .where('tournament_id', '=', tournamentId)
        .execute();
    }
  },

  async registerParticipant(tournamentId: number, user_id: number | null, player_name: string) {
    const id = generateId();
    const data = {
      id,
      tournament_id: tournamentId,
      user_id: user_id ? Number(user_id) : null,
      player_name,
      registered_at: new Date().toISOString()
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'tournament_participants', String(id)), data);
      return data;
    } else {
      return await db
        .insertInto('tournament_participants')
        .values(data)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async unregisterParticipant(participantId: number) {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'tournament_participants', String(participantId)));
    } else {
      await db
        .deleteFrom('tournament_participants')
        .where('id', '=', participantId)
        .execute();
    }
  },

  async getTournamentMatches(tournamentId: number): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'tournament_matches'));
      return snap.docs
        .map(doc => ({ id: Number(doc.id), ...doc.data() }))
        .filter((m: any) => Number(m.tournament_id) === tournamentId);
    } else {
      return await db
        .selectFrom('tournament_matches')
        .selectAll()
        .where('tournament_id', '=', tournamentId)
        .execute();
    }
  },

  async getAllTournamentParticipants(): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'tournament_participants'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() }));
    } else {
      return await db
        .selectFrom('tournament_participants')
        .selectAll()
        .execute();
    }
  },

  async getAllTournamentMatches(): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'tournament_matches'));
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() }));
    } else {
      return await db
        .selectFrom('tournament_matches')
        .selectAll()
        .execute();
    }
  },

  async createTournamentMatch(matchData: {
    tournament_id: number;
    round: number;
    match_index: number;
    player1_id: number | null;
    player2_id: number | null;
    player1_name: string | null;
    player2_name: string | null;
    score1: number | null;
    score2: number | null;
    winner_id: number | null;
    status: string;
    scheduled_at: string | null;
  }) {
    const id = generateId();
    const data = {
      id,
      tournament_id: Number(matchData.tournament_id),
      round: Number(matchData.round),
      match_index: Number(matchData.match_index),
      player1_id: matchData.player1_id ? Number(matchData.player1_id) : null,
      player2_id: matchData.player2_id ? Number(matchData.player2_id) : null,
      player1_name: matchData.player1_name || null,
      player2_name: matchData.player2_name || null,
      score1: matchData.score1 !== null ? Number(matchData.score1) : null,
      score2: matchData.score2 !== null ? Number(matchData.score2) : null,
      winner_id: matchData.winner_id ? Number(matchData.winner_id) : null,
      status: matchData.status || 'A venir',
      scheduled_at: matchData.scheduled_at || null
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'tournament_matches', String(id)), data);
      return data;
    } else {
      return await db
        .insertInto('tournament_matches')
        .values(data)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async updateTournamentMatch(matchId: number, matchData: {
    player1_id?: number | null;
    player2_id?: number | null;
    player1_name?: string | null;
    player2_name?: string | null;
    score1?: number | null;
    score2?: number | null;
    winner_id?: number | null;
    status?: string;
  }) {
    const data: any = {};
    if (matchData.player1_id !== undefined) data.player1_id = matchData.player1_id;
    if (matchData.player2_id !== undefined) data.player2_id = matchData.player2_id;
    if (matchData.player1_name !== undefined) data.player1_name = matchData.player1_name;
    if (matchData.player2_name !== undefined) data.player2_name = matchData.player2_name;
    if (matchData.score1 !== undefined) data.score1 = matchData.score1 !== null ? Number(matchData.score1) : null;
    if (matchData.score2 !== undefined) data.score2 = matchData.score2 !== null ? Number(matchData.score2) : null;
    if (matchData.winner_id !== undefined) data.winner_id = matchData.winner_id;
    if (matchData.status !== undefined) data.status = matchData.status;

    if (useFirebase) {
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(firestoreDb, 'tournament_matches', String(matchId)), data);
      return { id: matchId, ...data };
    } else {
      return await db
        .updateTable('tournament_matches')
        .set(data)
        .where('id', '=', matchId)
        .returningAll()
        .executeTakeFirstOrThrow();
    }
  },

  async clearTournamentMatches(tournamentId: number) {
    if (useFirebase) {
      const { collection, getDocs, writeBatch } = await import('firebase/firestore');
      const matchSnap = await getDocs(collection(firestoreDb, 'tournament_matches'));
      const batch = writeBatch(firestoreDb);
      let count = 0;
      matchSnap.docs.forEach((docSnap) => {
        if (Number(docSnap.data().tournament_id) === tournamentId) {
          batch.delete(docSnap.ref);
          count++;
        }
      });
      if (count > 0) {
        await batch.commit();
      }
    } else {
      await db
        .deleteFrom('tournament_matches')
        .where('tournament_id', '=', tournamentId)
        .execute();
    }
  },

  async getSettings(): Promise<any> {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const docSnap = await getDoc(doc(firestoreDb, 'settings', 'app_settings'));
      if (docSnap.exists()) {
        return docSnap.data();
      }
      return null;
    } else {
      const row = await db
        .selectFrom('settings')
        .selectAll()
        .where('key', '=', 'app_settings')
        .executeTakeFirst();
      if (row && row.value) {
        try {
          return JSON.parse(row.value);
        } catch (e) {
          console.error('Failed to parse settings JSON:', e);
          return null;
        }
      }
      return null;
    }
  },

  async saveSettings(settingsData: any): Promise<any> {
    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'settings', 'app_settings'), settingsData);
      return settingsData;
    } else {
      const valStr = JSON.stringify(settingsData);
      const exists = await db
        .selectFrom('settings')
        .select('key')
        .where('key', '=', 'app_settings')
        .executeTakeFirst();

      if (exists) {
        await db
          .updateTable('settings')
          .set({ value: valStr })
          .where('key', '=', 'app_settings')
          .execute();
      } else {
        await db
          .insertInto('settings')
          .values({ key: 'app_settings', value: valStr })
          .execute();
      }
      return settingsData;
    }
  },

  async saveSessionFeedback(sessionId: number, userId: number, coachId: number, feedback: string): Promise<any> {
    if (useFirebase) {
      const { collection, query, where, getDocs, doc, setDoc, updateDoc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_feedback'),
        where('session_id', '==', sessionId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      const now = new Date().toISOString();
      if (!snap.empty) {
        const docId = snap.docs[0].id;
        await updateDoc(doc(firestoreDb, 'session_feedback', docId), {
          feedback,
          coach_id: coachId,
          updated_at: now
        });
        return { id: docId, session_id: sessionId, user_id: userId, coach_id: coachId, feedback, updated_at: now };
      } else {
        const id = generateId();
        await setDoc(doc(firestoreDb, 'session_feedback', String(id)), {
          session_id: sessionId,
          user_id: userId,
          coach_id: coachId,
          feedback,
          created_at: now,
          updated_at: now
        });
        return { id, session_id: sessionId, user_id: userId, coach_id: coachId, feedback, created_at: now, updated_at: now };
      }
    } else {
      const now = new Date().toISOString();
      const exists = await db
        .selectFrom('session_feedback')
        .select('id')
        .where('session_id', '=', sessionId)
        .where('user_id', '=', userId)
        .executeTakeFirst();

      if (exists) {
        await db
          .updateTable('session_feedback')
          .set({ feedback, coach_id: coachId, updated_at: now })
          .where('id', '=', exists.id)
          .execute();
        return { id: exists.id, session_id: sessionId, user_id: userId, coach_id: coachId, feedback, updated_at: now };
      } else {
        const id = generateId();
        await db
          .insertInto('session_feedback')
          .values({
            id,
            session_id: sessionId,
            user_id: userId,
            coach_id: coachId,
            feedback,
            created_at: now,
            updated_at: now
          })
          .execute();
        return { id, session_id: sessionId, user_id: userId, coach_id: coachId, feedback, created_at: now, updated_at: now };
      }
    }
  },

  async getSessionFeedback(sessionId: number, userId: number): Promise<any> {
    if (useFirebase) {
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_feedback'),
        where('session_id', '==', sessionId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return { id: snap.docs[0].id, ...snap.docs[0].data() };
      }
      return null;
    } else {
      return await db
        .selectFrom('session_feedback')
        .selectAll()
        .where('session_id', '=', sessionId)
        .where('user_id', '=', userId)
        .executeTakeFirst() || null;
    }
  },

  async getFeedbackForAttendee(userId: number): Promise<any[]> {
    if (useFirebase) {
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_feedback'),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      const feedbacks = [];
      for (const d of snap.docs) {
        feedbacks.push({ id: d.id, ...d.data() });
      }
      return feedbacks;
    } else {
      return await db
        .selectFrom('session_feedback')
        .selectAll()
        .where('user_id', '=', userId)
        .execute();
    }
  },

  async getSessionFeedbackList(sessionId: number): Promise<any[]> {
    if (useFirebase) {
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'session_feedback'),
        where('session_id', '==', sessionId)
      );
      const snap = await getDocs(q);
      const feedbacks = [];
      for (const d of snap.docs) {
        feedbacks.push({ id: d.id, ...d.data() });
      }
      return feedbacks;
    } else {
      return await db
        .selectFrom('session_feedback')
        .selectAll()
        .where('session_id', '=', sessionId)
        .execute();
    }
  },

  async registerForActivity(
    activityId: number,
    userId: number,
    level: string,
    medicalCertificate: string,
    extraInsurance: boolean,
    emergencyContact: string,
    comments: string
  ): Promise<any> {
    const now = new Date().toISOString();
    if (useFirebase) {
      const { collection, query, where, getDocs, doc, setDoc } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'activity_registrations'),
        where('activity_id', '==', activityId),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        throw new Error('Vous êtes déjà inscrit à cette activité.');
      }

      const id = generateId();
      const registration = {
        activity_id: activityId,
        user_id: userId,
        level,
        medical_certificate: medicalCertificate,
        extra_insurance: extraInsurance,
        emergency_contact: emergencyContact || null,
        comments: comments || null,
        status: 'pending',
        registered_at: now
      };
      await setDoc(doc(firestoreDb, 'activity_registrations', String(id)), registration);
      return { id, ...registration };
    } else {
      const exists = await db
        .selectFrom('activity_registrations')
        .select('id')
        .where('activity_id', '=', activityId)
        .where('user_id', '=', userId)
        .executeTakeFirst();
      if (exists) {
        throw new Error('Vous êtes déjà inscrit à cette activité.');
      }

      const id = generateId();
      await db
        .insertInto('activity_registrations')
        .values({
          id,
          activity_id: activityId,
          user_id: userId,
          level,
          medical_certificate: medicalCertificate,
          extra_insurance: extraInsurance ? 1 : 0,
          emergency_contact: emergencyContact || null,
          comments: comments || null,
          status: 'pending',
          registered_at: now
        })
        .execute();

      return {
        id,
        activity_id: activityId,
        user_id: userId,
        level,
        medical_certificate: medicalCertificate,
        extra_insurance: extraInsurance,
        emergency_contact: emergencyContact || null,
        comments: comments || null,
        status: 'pending',
        registered_at: now
      };
    }
  },

  async getActivityRegistrationsForUser(userId: number): Promise<any[]> {
    if (useFirebase) {
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const q = query(
        collection(firestoreDb, 'activity_registrations'),
        where('user_id', '==', userId)
      );
      const snap = await getDocs(q);
      const list = [];
      for (const d of snap.docs) {
        list.push({ id: d.id, ...d.data() });
      }
      return list;
    } else {
      const res = await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('user_id', '=', userId)
        .execute();
      return res.map(r => ({
        ...r,
        extra_insurance: r.extra_insurance === 1
      }));
    }
  },

  async getAllActivityRegistrations(): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs } = await import('firebase/firestore');
      const snap = await getDocs(collection(firestoreDb, 'activity_registrations'));
      const list = [];
      for (const d of snap.docs) {
        list.push({ id: d.id, ...d.data() });
      }
      return list;
    } else {
      const res = await db
        .selectFrom('activity_registrations')
        .selectAll()
        .execute();
      return res.map(r => ({
        ...r,
        extra_insurance: r.extra_insurance === 1
      }));
    }
  },

  async updateActivityRegistrationStatus(registrationId: number, status: string): Promise<any> {
    if (useFirebase) {
      const { doc, updateDoc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'activity_registrations', String(registrationId));
      await updateDoc(ref, { status });
      const snap = await getDoc(ref);
      return { id: registrationId, ...snap.data() };
    } else {
      await db
        .updateTable('activity_registrations')
        .set({ status })
        .where('id', '=', registrationId)
        .execute();

      return await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('id', '=', registrationId)
        .executeTakeFirst();
    }
  },

  async getActivityRegistrationById(registrationId: number): Promise<any> {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'activity_registrations', String(registrationId));
      const snap = await getDoc(ref);
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } else {
      const res = await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('id', '=', registrationId)
        .executeTakeFirst();
      if (!res) return null;
      return {
        ...res,
        extra_insurance: res.extra_insurance === 1
      };
    }
  },

  async submitActivityRegistrationPayment(registrationId: number, paymentData: {
    payment_method: string;
    payment_proof?: string | null;
    payment_amount?: number | null;
    payment_reference?: string | null;
    payment_status?: string;
  }): Promise<any> {
    const now = new Date().toISOString();
    const updatePayload = {
      payment_method: paymentData.payment_method,
      payment_proof: paymentData.payment_proof || null,
      payment_amount: paymentData.payment_amount || null,
      payment_reference: paymentData.payment_reference || `PAY-${Date.now()}`,
      payment_status: paymentData.payment_status || 'submitted',
      payment_date: now
    };

    if (useFirebase) {
      const { doc, updateDoc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'activity_registrations', String(registrationId));
      await updateDoc(ref, updatePayload);
      const snap = await getDoc(ref);
      return { id: registrationId, ...snap.data() };
    } else {
      await db
        .updateTable('activity_registrations')
        .set(updatePayload)
        .where('id', '=', registrationId)
        .execute();

      return await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('id', '=', registrationId)
        .executeTakeFirst();
    }
  },

  async validateActivityRegistrationAndPayment(registrationId: number, data: {
    status: string;
    payment_status: string;
    admin_notes?: string | null;
  }): Promise<any> {
    const updatePayload = {
      status: data.status,
      payment_status: data.payment_status,
      admin_notes: data.admin_notes || null
    };

    if (useFirebase) {
      const { doc, updateDoc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'activity_registrations', String(registrationId));
      await updateDoc(ref, updatePayload);
      const snap = await getDoc(ref);
      return { id: registrationId, ...snap.data() };
    } else {
      await db
        .updateTable('activity_registrations')
        .set(updatePayload)
        .where('id', '=', registrationId)
        .execute();

      return await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('id', '=', registrationId)
        .executeTakeFirst();
    }
  },

  async updateActivityRegistrationReminderInfo(registrationId: number, reminderData: {
    last_reminder_sent_at: string;
    overdue_reminder_count: number;
  }): Promise<any> {
    const updatePayload = {
      last_reminder_sent_at: reminderData.last_reminder_sent_at,
      overdue_reminder_count: reminderData.overdue_reminder_count
    };

    if (useFirebase) {
      const { doc, updateDoc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'activity_registrations', String(registrationId));
      await updateDoc(ref, updatePayload);
      const snap = await getDoc(ref);
      return { id: registrationId, ...snap.data() };
    } else {
      await db
        .updateTable('activity_registrations')
        .set(updatePayload)
        .where('id', '=', registrationId)
        .execute();

      return await db
        .selectFrom('activity_registrations')
        .selectAll()
        .where('id', '=', registrationId)
        .executeTakeFirst();
    }
  },

  // FINANCIAL TRANSACTIONS (RECETTES & DÉPENSES)
  async getFinances(): Promise<any[]> {
    if (useFirebase) {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const snap = await getDocs(query(collection(firestoreDb, 'finances')));
      if (snap.empty) {
        // Seed demo finance transactions
        await this.seedDemoFinances();
        const snap2 = await getDocs(query(collection(firestoreDb, 'finances')));
        return snap2.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }
      return snap.docs.map(doc => ({ id: Number(doc.id), ...doc.data() })).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else {
      const res = await db
        .selectFrom('finances')
        .selectAll()
        .orderBy('date', 'desc')
        .execute();

      if (res.length === 0) {
        await this.seedDemoFinances();
        return await db
          .selectFrom('finances')
          .selectAll()
          .orderBy('date', 'desc')
          .execute();
      }
      return res;
    }
  },

  async seedDemoFinances() {
    const demoItems = [
      {
        type: 'recette',
        title: 'Cotisations Annuelles Adhérents - Trimestre 1',
        category: 'Cotisations',
        amount: 350000,
        date: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'BaridiMob / CCP',
        status: 'Payé',
        reference: 'REC-2025-001',
        payer_payee: 'Adhérents Section Football & Karaté',
        notes: 'Paiement groupé des cotisations de rentrée'
      },
      {
        type: 'recette',
        title: 'Subvention de l\'APC (Commune de Bouzeguene)',
        category: 'Subventions',
        amount: 500000,
        date: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Virement',
        status: 'Payé',
        reference: 'SUBV-2025-01',
        payer_payee: 'Commune de Bouzeguene',
        notes: 'Subvention annuelle d\'aide au développement du sport de jeunesse'
      },
      {
        type: 'depense',
        title: 'Achat équipements maillots & ballons de football',
        category: 'Équipements & Matériel',
        amount: 180000,
        date: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Chèque',
        status: 'Payé',
        reference: 'DEP-2025-042',
        payer_payee: 'Fournisseur SportTech',
        notes: 'Commande de 30 jeux de maillots et 15 ballons homologués'
      },
      {
        type: 'depense',
        title: 'Indemnités d\'encadrement des entraîneurs (Mois courant)',
        category: 'Rémunération Coachs',
        amount: 120000,
        date: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Virement',
        status: 'Payé',
        reference: 'DEP-2025-043',
        payer_payee: 'Éducateurs diplômés AS Houra',
        notes: 'Indemnités mensuelles de coaching et d\'encadrement des séances'
      },
      {
        type: 'recette',
        title: 'Sponsoring Entreprise Locale - Tournoi Inter-Villages',
        category: 'Sponsoring',
        amount: 150000,
        date: new Date(Date.now() - 12 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Espèces',
        status: 'Payé',
        reference: 'SPON-2025-03',
        payer_payee: 'Sarl Houra Matériaux',
        notes: 'Partenariat officiel pour la fourniture des trophées et tenues du tournoi'
      },
      {
        type: 'depense',
        title: 'Assurance responsabilité civile annuelle du club',
        category: 'Assurance',
        amount: 75000,
        date: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Virement',
        status: 'Payé',
        reference: 'DEP-2025-010',
        payer_payee: 'SAA Assurances',
        notes: 'Couverture assurance obligatoire pour la saison sportive'
      },
      {
        type: 'recette',
        title: 'Recettes Buvette & Billetterie - Tournoi Estival',
        category: 'Buvette & Événements',
        amount: 85000,
        date: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Espèces',
        status: 'Payé',
        reference: 'REC-2025-009',
        payer_payee: 'Public & Spectateurs',
        notes: 'Ventes de boissons, sandwichs et tickets lors de la journée de finale'
      },
      {
        type: 'depense',
        title: 'Frais de transport & Déplacement Équipe Basket-Ball',
        category: 'Déplacements',
        amount: 45000,
        date: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
        payment_method: 'Espèces',
        status: 'En attente',
        reference: 'DEP-2025-048',
        payer_payee: 'Transporteur Local Tizi-Ouzou',
        notes: 'Location minibus pour le match extérieur à Azazga'
      }
    ];

    for (const item of demoItems) {
      await this.createFinance(item);
    }
  },

  async getFinanceById(id: number): Promise<any> {
    if (useFirebase) {
      const { doc, getDoc } = await import('firebase/firestore');
      const snap = await getDoc(doc(firestoreDb, 'finances', String(id)));
      if (!snap.exists()) return null;
      return { id, ...snap.data() };
    } else {
      return await db
        .selectFrom('finances')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async createFinance(data: {
    type: string;
    title: string;
    category: string;
    amount: number;
    date: string;
    payment_method: string;
    status: string;
    reference?: string | null;
    payer_payee?: string | null;
    member_id?: number | null;
    notes?: string | null;
  }): Promise<any> {
    const id = generateId();
    const now = new Date().toISOString();
    const item = {
      id,
      type: data.type || 'recette',
      title: data.title,
      category: data.category || 'Autres',
      amount: Number(data.amount) || 0,
      date: data.date || new Date().toISOString().split('T')[0],
      payment_method: data.payment_method || 'Espèces',
      status: data.status || 'Payé',
      reference: data.reference || null,
      payer_payee: data.payer_payee || null,
      member_id: data.member_id ? Number(data.member_id) : null,
      notes: data.notes || null,
      created_at: now,
      updated_at: now
    };

    if (useFirebase) {
      const { doc, setDoc } = await import('firebase/firestore');
      await setDoc(doc(firestoreDb, 'finances', String(id)), item);
      return item;
    } else {
      await db
        .insertInto('finances')
        .values(item)
        .execute();
      return item;
    }
  },

  async updateFinance(id: number, data: Partial<{
    type: string;
    title: string;
    category: string;
    amount: number;
    date: string;
    payment_method: string;
    status: string;
    reference: string | null;
    payer_payee: string | null;
    member_id: number | null;
    notes: string | null;
  }>): Promise<any> {
    const now = new Date().toISOString();
    const updatePayload: any = {
      updated_at: now
    };
    if (data.type !== undefined) updatePayload.type = data.type;
    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.category !== undefined) updatePayload.category = data.category;
    if (data.amount !== undefined) updatePayload.amount = Number(data.amount);
    if (data.date !== undefined) updatePayload.date = data.date;
    if (data.payment_method !== undefined) updatePayload.payment_method = data.payment_method;
    if (data.status !== undefined) updatePayload.status = data.status;
    if (data.reference !== undefined) updatePayload.reference = data.reference;
    if (data.payer_payee !== undefined) updatePayload.payer_payee = data.payer_payee;
    if (data.member_id !== undefined) updatePayload.member_id = data.member_id ? Number(data.member_id) : null;
    if (data.notes !== undefined) updatePayload.notes = data.notes;

    if (useFirebase) {
      const { doc, updateDoc, getDoc } = await import('firebase/firestore');
      const ref = doc(firestoreDb, 'finances', String(id));
      await updateDoc(ref, updatePayload);
      const snap = await getDoc(ref);
      return { id, ...snap.data() };
    } else {
      await db
        .updateTable('finances')
        .set(updatePayload)
        .where('id', '=', id)
        .execute();

      return await db
        .selectFrom('finances')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
    }
  },

  async deleteFinance(id: number): Promise<boolean> {
    if (useFirebase) {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(firestoreDb, 'finances', String(id)));
      return true;
    } else {
      await db
        .deleteFrom('finances')
        .where('id', '=', id)
        .execute();
      return true;
    }
  }
};
