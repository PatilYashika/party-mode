import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

async function runSeed() {
  loadEnvLocal();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.log(
      "DATABASE_URL is not set. Local SQLite auto-seeds on first request to the app."
    );
    process.exit(0);
  }

  const isLocal = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  try {
    const schemaPath = path.join(process.cwd(), "db", "migrations", "001_initial_schema.sql");
    await pool.query(fs.readFileSync(schemaPath, "utf8"));

    const existing = await pool.query("SELECT COUNT(*) as count FROM users");
    if (Number(existing.rows[0]?.count || 0) > 0) {
      console.log("Database already contains users; skipping seed. (Use app Demo Reset to re-seed.)");
      return;
    }

    const now = new Date().toISOString();
    const studentPass = hashPassword(process.env.DEMO_USER_PASSWORD || "demo123");
    const adminPass = hashPassword(
      process.env.DEMO_ADMIN_PASSWORD || crypto.randomBytes(20).toString("hex")
    );

    await pool.query(
      `INSERT INTO users (id, name, email, phone, college, college_location, department, year_of_study, committee_name, role, password_hash, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
      [
        "user-demo-student",
        "Aarav Mehta",
        "aarav.mehta@vjti.edu.in",
        "+91 98204 51120",
        "NMIMS's Mukesh Patel School of Technology Management and Engineering",
        "Vile Parle West, Mumbai",
        "Computer Engineering",
        "Third Year (TY B.Tech)",
        "MPSTME Student Council & Tech Committee",
        "student_organiser",
        studentPass,
        now,
      ]
    );

    await pool.query(
      `INSERT INTO users (id, name, email, phone, college, college_location, department, year_of_study, committee_name, role, password_hash, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
      [
        "user-demo-admin",
        "Priya Nair",
        "admin@partymode.demo",
        "+91 98110 77800",
        "Swiggy Party Mode Operations (Demo)",
        "Bengaluru / Mumbai Ops Hub",
        "Bulk Events & Catering Ops",
        "Staff",
        "Platform Administration",
        "admin",
        adminPass,
        now,
      ]
    );

    console.log(
      "Neon PostgreSQL schema verified and base users seeded. Remaining demo vendors/events auto-seed on first API request."
    );
  } finally {
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
