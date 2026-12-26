import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const displayName = (process.env.ADMIN_NAME || "مدير المنصة").trim();

if (!email || !password) {
  console.error("Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=StrongPassword! npm run seed:admin");
  process.exit(1);
}
if (password.length < 8) {
  console.error("ADMIN_PASSWORD must be at least 8 characters long.");
  process.exit(1);
}

function hashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pwd, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function seedSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return false;

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) throw listError;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (createError) throw createError;
    user = created.user;
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    email,
    display_name: displayName,
    role: "admin",
  });
  if (profileError) throw profileError;

  console.log(`Seeded Supabase admin user: ${email}`);
  return true;
}

function seedSqlite() {
  const dbPath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "mama-halima.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT 'مشارك',
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      preferred_reminder_time TEXT NOT NULL DEFAULT '21:00',
      notifications_enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
  const cols = new Set(db.prepare("PRAGMA table_info(users)").all().map((c) => c.name));
  if (!cols.has("preferred_reminder_time")) {
    db.exec("ALTER TABLE users ADD COLUMN preferred_reminder_time TEXT NOT NULL DEFAULT '21:00';");
  }
  if (!cols.has("notifications_enabled")) {
    db.exec("ALTER TABLE users ADD COLUMN notifications_enabled INTEGER NOT NULL DEFAULT 0;");
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    db.prepare("UPDATE users SET password_hash = ?, display_name = ?, role = 'admin' WHERE id = ?").run(
      hashPassword(password),
      displayName,
      existing.id
    );
    console.log(`Updated existing local SQLite admin user: ${email}`);
  } else {
    db.prepare(
      "INSERT INTO users (id, email, password_hash, display_name, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)"
    ).run(crypto.randomUUID(), email, hashPassword(password), displayName, new Date().toISOString());
    console.log(`Created local SQLite admin user: ${email}`);
  }
}

const usedSupabase = await seedSupabase();
if (!usedSupabase) {
  seedSqlite();
}
