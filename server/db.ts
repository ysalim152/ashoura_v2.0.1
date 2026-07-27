import { Kysely, SqliteDialect } from 'kysely';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');

export interface DatabaseSchema {
  users: {
    id: number;
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    role: string;
    birth_date?: string | null;
    avatar_url?: string | null;
    phone?: string | null;
    emergency_name?: string | null;
    emergency_phone?: string | null;
    medical_notes?: string | null;
    tshirt_size?: string | null;
    address?: string | null;
    postal_code?: string | null;
    city?: string | null;
    gender?: string | null;
    created_at: string;
    updated_at: string;
  };
  activities: {
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    color: string;
    category: string | null;
    duration_minutes: number | null;
    max_participants: number | null;
    location: string | null;
    requirements: string | null;
    price_info: string | null;
    status: string | null;
    created_at: string;
    updated_at: string;
  };
  sessions: {
    id: number;
    activity_id: number;
    coach_id: number | null;
    title: string;
    description: string | null;
    session_date: string;
    duration_minutes: number | null;
    location: string | null;
    max_participants: number | null;
    level: string | null;
    status: string | null;
    created_at: string;
    updated_at: string;
  };
  session_registrations: {
    id: number;
    session_id: number;
    user_id: number;
    status: string;
    registered_at: string;
  };
  activity_registrations: {
    id: number;
    activity_id: number;
    user_id: number;
    level: string;
    medical_certificate: string;
    extra_insurance: number;
    emergency_contact: string | null;
    comments: string | null;
    status: string;
    registered_at: string;
    payment_status?: string;
    payment_method?: string | null;
    payment_proof?: string | null;
    payment_amount?: number | null;
    payment_reference?: string | null;
    payment_date?: string | null;
    admin_notes?: string | null;
    last_reminder_sent_at?: string | null;
    overdue_reminder_count?: number | null;
  };
  session_feedback: {
    id: number;
    session_id: number;
    user_id: number;
    coach_id: number;
    feedback: string;
    created_at: string;
    updated_at: string;
  };
  contacts: {
    id: number;
    name: string;
    email: string;
    message: string;
    created_at: string;
  };
  audit_logs: {
    id: number;
    user_id: number;
    user_name: string;
    action_type: string;
    target_type: string;
    target_id: number | null;
    target_descriptor: string;
    created_at: string;
  };
  teams: {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    coach_name: string | null;
    schedule: string | null;
    division: string | null;
    max_members: number | null;
    gender: string | null;
    created_at: string;
    updated_at: string;
  };
  equipments: {
    id: number;
    name: string;
    description: string | null;
    quantity: number;
    status: string;
    category: string | null;
    location: string | null;
    brand: string | null;
    purchase_date: string | null;
    last_inspection_date: string | null;
    created_at: string;
    updated_at: string;
  };
  tournaments: {
    id: number;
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
    created_at: string;
    updated_at: string;
  };
  tournament_participants: {
    id: number;
    tournament_id: number;
    user_id: number | null;
    player_name: string;
    registered_at: string;
  };
  tournament_matches: {
    id: number;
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
  };
  finances: {
    id: number;
    type: string; // 'recette' or 'depense'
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
    created_at: string;
    updated_at: string;
  };
  equipment_requests: {
    id: number;
    coach_id: number;
    coach_name: string;
    session_id: number | null;
    session_title: string | null;
    items: string;
    status: string;
    notes: string | null;
    admin_notes: string | null;
    created_at: string;
    updated_at: string;
  };
  settings: {
    key: string;
    value: string;
  };
}

const sqliteDb = new Database(path.join(dataDir, 'database.sqlite'));
sqliteDb.pragma('journal_mode = wal');

// Ensure tables exist
sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    user_name TEXT,
    action_type TEXT,
    target_type TEXT,
    target_id INTEGER,
    target_descriptor TEXT,
    created_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY,
    name TEXT,
    description TEXT,
    category TEXT,
    coach_name TEXT,
    schedule TEXT,
    division TEXT,
    max_members INTEGER,
    gender TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

// Safe column migrations for existing databases
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN birth_date TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN avatar_url TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN phone TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN emergency_name TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN emergency_phone TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN medical_notes TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN tshirt_size TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN address TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN postal_code TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN city TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE users ADD COLUMN gender TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN category TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN coach_name TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN schedule TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN division TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN max_members INTEGER;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE teams ADD COLUMN gender TEXT;`); } catch (e) {}

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS equipments (
    id INTEGER PRIMARY KEY,
    name TEXT,
    description TEXT,
    quantity INTEGER,
    status TEXT,
    category TEXT,
    location TEXT,
    brand TEXT,
    purchase_date TEXT,
    last_inspection_date TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

// Safe column migrations for existing equipments database
try { sqliteDb.exec(`ALTER TABLE equipments ADD COLUMN category TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE equipments ADD COLUMN location TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE equipments ADD COLUMN brand TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE equipments ADD COLUMN purchase_date TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE equipments ADD COLUMN last_inspection_date TEXT;`); } catch (e) {}

// Safe column migrations for existing activities database
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN category TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN duration_minutes INTEGER;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN max_participants INTEGER;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN location TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN requirements TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN price_info TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activities ADD COLUMN status TEXT;`); } catch (e) {}

// Safe column migrations for existing sessions database
try { sqliteDb.exec(`ALTER TABLE sessions ADD COLUMN level TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE sessions ADD COLUMN status TEXT;`); } catch (e) {}

// Create tournaments, tournament_participants and tournament_matches tables
sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS tournaments (
    id INTEGER PRIMARY KEY,
    name TEXT,
    description TEXT,
    activity_id INTEGER,
    start_date TEXT,
    end_date TEXT,
    registration_deadline TEXT,
    format TEXT,
    max_participants INTEGER,
    status TEXT,
    location TEXT,
    price_info TEXT,
    rules TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS tournament_participants (
    id INTEGER PRIMARY KEY,
    tournament_id INTEGER,
    user_id INTEGER,
    player_name TEXT,
    registered_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS tournament_matches (
    id INTEGER PRIMARY KEY,
    tournament_id INTEGER,
    round INTEGER,
    match_index INTEGER,
    player1_id INTEGER,
    player2_id INTEGER,
    player1_name TEXT,
    player2_name TEXT,
    score1 INTEGER,
    score2 INTEGER,
    winner_id INTEGER,
    status TEXT,
    scheduled_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS session_feedback (
    id INTEGER PRIMARY KEY,
    session_id INTEGER,
    user_id INTEGER,
    coach_id INTEGER,
    feedback TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS activity_registrations (
    id INTEGER PRIMARY KEY,
    activity_id INTEGER,
    user_id INTEGER,
    level TEXT,
    medical_certificate TEXT,
    extra_insurance INTEGER,
    emergency_contact TEXT,
    comments TEXT,
    status TEXT,
    registered_at TEXT,
    payment_status TEXT DEFAULT 'pending',
    payment_method TEXT,
    payment_proof TEXT,
    payment_amount REAL,
    payment_reference TEXT,
    payment_date TEXT,
    admin_notes TEXT
  )
`);

try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_status TEXT DEFAULT 'pending';`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_method TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_proof TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_amount REAL;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_reference TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN payment_date TEXT;`); } catch (e) {}
try { sqliteDb.exec(`ALTER TABLE activity_registrations ADD COLUMN admin_notes TEXT;`); } catch (e) {}

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS equipment_requests (
    id INTEGER PRIMARY KEY,
    coach_id INTEGER,
    coach_name TEXT,
    session_id INTEGER,
    session_title TEXT,
    items TEXT,
    status TEXT,
    notes TEXT,
    admin_notes TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS finances (
    id INTEGER PRIMARY KEY,
    type TEXT,
    title TEXT,
    category TEXT,
    amount REAL,
    date TEXT,
    payment_method TEXT,
    status TEXT,
    reference TEXT,
    payer_payee TEXT,
    member_id INTEGER,
    notes TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`);

export const db = new Kysely<DatabaseSchema>({
  dialect: new SqliteDialect({ database: sqliteDb }),
  log: ['query', 'error']
});
