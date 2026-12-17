import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

type SqlParam = string | number | null;
type RowRecord = Record<string, unknown>;

let pgPool: Pool | null = null;
let pgSchemaReady: Promise<void> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let sqliteInstance: any = null;

export function isPostgresMode(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Converts SQLite-style `?` placeholders outside single quotes to PostgreSQL `$1, $2, ...`.
 */
function toPgPlaceholders(sql: string): string {
  let out = "";
  let idx = 1;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
      continue;
    }
    if (ch === "?" && !inSingleQuote) {
      out += `$${idx++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

const POSTGRES_INIT_DDL = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    college TEXT NOT NULL,
    college_location TEXT NOT NULL,
    department TEXT NOT NULL,
    year_of_study TEXT NOT NULL,
    committee_name TEXT NOT NULL,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_name TEXT NOT NULL,
    event_category TEXT NOT NULL,
    event_date TEXT NOT NULL,
    meal_time TEXT NOT NULL,
    start_time TEXT NOT NULL,
    serving_time TEXT NOT NULL,
    college_name TEXT NOT NULL,
    venue TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pin_code TEXT NOT NULL,
    map_location TEXT NOT NULL,
    attendee_count INTEGER NOT NULL,
    min_attendees INTEGER NOT NULL,
    max_attendees INTEGER NOT NULL,
    vegetarian_count INTEGER NOT NULL,
    jain_count INTEGER NOT NULL,
    other_dietary TEXT NOT NULL,
    total_budget INTEGER NOT NULL,
    budget_per_person INTEGER NOT NULL,
    cuisines TEXT NOT NULL,
    meal_types TEXT NOT NULL,
    dietary_preferences TEXT NOT NULL,
    custom_food_preferences TEXT NOT NULL,
    additional_requirements TEXT NOT NULL,
    special_instructions TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    business_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT NOT NULL,
    gallery_urls TEXT NOT NULL,
    location TEXT NOT NULL,
    city TEXT NOT NULL,
    cuisines TEXT NOT NULL,
    rating DOUBLE PRECISION NOT NULL,
    review_count INTEGER NOT NULL,
    price_per_plate_min INTEGER NOT NULL,
    price_per_plate_max INTEGER NOT NULL,
    minimum_order INTEGER NOT NULL,
    maximum_capacity INTEGER NOT NULL,
    advance_booking_days INTEGER NOT NULL,
    preparation_time_hours DOUBLE PRECISION NOT NULL,
    delivery_radius_km DOUBLE PRECISION NOT NULL,
    delivery_distance_km DOUBLE PRECISION NOT NULL,
    dietary_options TEXT NOT NULL,
    has_vegetarian INTEGER NOT NULL DEFAULT 1,
    has_jain INTEGER NOT NULL DEFAULT 0,
    has_vegan INTEGER NOT NULL DEFAULT 0,
    buffet_setup_available INTEGER NOT NULL DEFAULT 0,
    serving_staff_available INTEGER NOT NULL DEFAULT 0,
    disposable_cutlery_available INTEGER NOT NULL DEFAULT 1,
    food_tasting_available INTEGER NOT NULL DEFAULT 0,
    tasting_charge INTEGER NOT NULL DEFAULT 0,
    availability_status TEXT NOT NULL,
    listing_type TEXT NOT NULL,
    event_ready_status INTEGER NOT NULL DEFAULT 0,
    capacity_verified INTEGER NOT NULL DEFAULT 0,
    dietary_confirmed INTEGER NOT NULL DEFAULT 0,
    additional_services_available INTEGER NOT NULL DEFAULT 0,
    verification_note TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS packages (
    id TEXT PRIMARY KEY,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    package_name TEXT NOT NULL,
    description TEXT NOT NULL,
    menu_items TEXT NOT NULL,
    price_per_person INTEGER NOT NULL,
    minimum_quantity INTEGER NOT NULL,
    dietary_options TEXT NOT NULL,
    meal_types TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS shortlists (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, event_id, vendor_id)
  );
  CREATE TABLE IF NOT EXISTS quotations (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_name TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    event_date TEXT NOT NULL,
    delivery_time TEXT NOT NULL,
    venue TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    vegetarian_count INTEGER NOT NULL,
    jain_count INTEGER NOT NULL,
    budget_per_person INTEGER NOT NULL,
    menu TEXT NOT NULL,
    price_per_plate INTEGER NOT NULL,
    food_subtotal INTEGER NOT NULL,
    delivery_charges INTEGER NOT NULL,
    additional_service_charges INTEGER NOT NULL,
    taxes INTEGER NOT NULL,
    total_amount INTEGER NOT NULL,
    advance_payment INTEGER NOT NULL,
    balance_payment INTEGER NOT NULL,
    selected_services TEXT NOT NULL,
    special_instructions TEXT NOT NULL,
    vendor_notes TEXT NOT NULL,
    validity_date TEXT NOT NULL,
    terms TEXT NOT NULL,
    status TEXT NOT NULL,
    is_simulated INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS tastings (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vendor_name TEXT NOT NULL,
    event_name TEXT NOT NULL,
    sample_dishes TEXT NOT NULL,
    preferred_date TEXT NOT NULL,
    preferred_time TEXT NOT NULL,
    sample_charge INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    notes TEXT NOT NULL,
    is_simulated INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    vendor_id TEXT,
    partner_name TEXT NOT NULL,
    service_name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    estimated_price INTEGER NOT NULL,
    pricing_unit TEXT NOT NULL,
    availability TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    quotation_id TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    booking_reference TEXT UNIQUE NOT NULL,
    event_name TEXT NOT NULL,
    event_date TEXT NOT NULL,
    serving_time TEXT NOT NULL,
    venue TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    vendor_phone TEXT NOT NULL,
    confirmed_menu TEXT NOT NULL,
    attendee_count INTEGER NOT NULL,
    vegetarian_count INTEGER NOT NULL,
    jain_count INTEGER NOT NULL,
    selected_services TEXT NOT NULL,
    price_per_plate INTEGER NOT NULL,
    food_subtotal INTEGER NOT NULL,
    delivery_charges INTEGER NOT NULL,
    service_charges INTEGER NOT NULL,
    taxes INTEGER NOT NULL,
    total_amount INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    booking_status TEXT NOT NULL,
    is_simulated INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS tracking (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    status_label TEXT NOT NULL,
    description TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_simulated INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    college TEXT NOT NULL,
    event_name TEXT NOT NULL,
    food_quality INTEGER NOT NULL,
    taste INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    timeliness INTEGER NOT NULL,
    pricing_transparency INTEGER NOT NULL,
    vendor_coordination INTEGER NOT NULL,
    overall_rating DOUBLE PRECISION NOT NULL,
    tags TEXT NOT NULL,
    feedback TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    link TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS ai_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    event_id TEXT,
    prompt TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS mcp_oauth_clients (
    redirect_uri TEXT PRIMARY KEY,
    issuer TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_secret TEXT,
    registration_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS mcp_oauth_states (
    state TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_verifier TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    client_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS mcp_oauth_tokens (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    issuer TEXT NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    token_type TEXT NOT NULL,
    scope TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

async function getPgPool(): Promise<Pool> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured.");

  if (!pgPool) {
    const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
    pgPool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    });
  }

  if (!pgSchemaReady) {
    pgSchemaReady = pgPool
      .query(POSTGRES_INIT_DDL)
      .then(() => undefined)
      .catch((err) => {
        pgSchemaReady = null;
        throw err;
      });
  }
  await pgSchemaReady;
  return pgPool;
}

function getSqliteDb() {
  if (sqliteInstance) return sqliteInstance;
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "party-mode.db");
  const sqliteMod = process.getBuiltinModule("node:sqlite") as
    | {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        DatabaseSync: new (path: string) => any;
      }
    | undefined;
  if (!sqliteMod?.DatabaseSync) {
    throw new Error(
      "Local SQLite fallback requires Node.js with node:sqlite, or set DATABASE_URL for Neon PostgreSQL."
    );
  }
  const db = new sqliteMod.DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(
    POSTGRES_INIT_DDL.replace(/TIMESTAMPTZ/g, "TEXT")
      .replace(/DOUBLE PRECISION/g, "REAL")
      .replace(/BIGINT/g, "INTEGER")
      .replace(/DEFAULT NOW\(\)/g, "")
  );
  sqliteInstance = db;
  return db;
}

export async function dbAll(sql: string, params: SqlParam[] = []): Promise<RowRecord[]> {
  if (isPostgresMode()) {
    const pool = await getPgPool();
    const res = await pool.query(toPgPlaceholders(sql), params);
    return res.rows as RowRecord[];
  }
  const db = getSqliteDb();
  return db.prepare(sql).all(...params) as RowRecord[];
}

export async function dbGet(sql: string, params: SqlParam[] = []): Promise<RowRecord | undefined> {
  if (isPostgresMode()) {
    const pool = await getPgPool();
    const res = await pool.query(toPgPlaceholders(sql), params);
    return (res.rows[0] as RowRecord | undefined) ?? undefined;
  }
  const db = getSqliteDb();
  return db.prepare(sql).get(...params) as RowRecord | undefined;
}

export async function dbRun(sql: string, params: SqlParam[] = []): Promise<void> {
  if (isPostgresMode()) {
    const pool = await getPgPool();
    await pool.query(toPgPlaceholders(sql), params);
    return;
  }
  const db = getSqliteDb();
  db.prepare(sql).run(...params);
}

export async function dbExec(sql: string): Promise<void> {
  if (isPostgresMode()) {
    const pool = await getPgPool();
    await pool.query(sql);
    return;
  }
  const db = getSqliteDb();
  db.exec(sql);
}
