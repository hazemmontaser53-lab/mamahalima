import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword, verifyPassword } from "@/lib/auth";
import {
  calculateStreakDays,
  dayIndexFromDate,
  DEFAULT_TIMEZONE,
  getTodayDateString,
} from "@/lib/constants";
import {
  DEFAULT_APP_SETTINGS,
  SEED_DUAS,
  SEED_MESSAGES,
  SEED_NOTIFICATION_TEMPLATES,
} from "@/lib/seed-data";
import type {
  AdminDashboardData,
  AppSettings,
  CommunityStats,
  DailyMessage,
  DuaCategory,
  DuaItem,
  DuaSourceType,
  FeedbackReport,
  KhatmaJuzRecord,
  KhatmaRecord,
  NotificationLogRecord,
  NotificationSubscriptionRecord,
  NotificationTemplate,
  PersonalAchievements,
  QuranBookmark,
  ReadingProgress,
  ReadingSession,
  SessionUser,
} from "@/lib/types";

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath =
    process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "mama-halima.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchemaAndSeed(db);
  dbInstance = db;
  return db;
}

function initSchemaAndSeed(db: DatabaseSync): void {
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

  const userCols = new Set(
    (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((c) => c.name)
  );
  if (!userCols.has("preferred_reminder_time")) {
    db.exec("ALTER TABLE users ADD COLUMN preferred_reminder_time TEXT NOT NULL DEFAULT '21:00';");
  }
  if (!userCols.has("notifications_enabled")) {
    db.exec("ALTER TABLE users ADD COLUMN notifications_enabled INTEGER NOT NULL DEFAULT 0;");
  }

  db.exec(`

    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      welcome_title TEXT NOT NULL,
      welcome_body TEXT NOT NULL,
      dedication_text TEXT NOT NULL,
      slogan_text TEXT NOT NULL,
      default_reminder_time TEXT NOT NULL DEFAULT '21:00',
      timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
      auto_create_next_khatma INTEGER NOT NULL DEFAULT 1,
      announcement_text TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_duas (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      source_type TEXT NOT NULL,
      title TEXT,
      text_ar TEXT NOT NULL,
      reference TEXT NOT NULL,
      is_daily_eligible INTEGER NOT NULL DEFAULT 0,
      scheduled_date TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dua_prayers (
      id TEXT PRIMARY KEY,
      dua_id TEXT NOT NULL REFERENCES daily_duas(id) ON DELETE CASCADE,
      actor_key TEXT NOT NULL,
      user_id TEXT,
      prayed_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (dua_id, actor_key, prayed_date)
    );

    CREATE TABLE IF NOT EXISTS daily_messages (
      id TEXT PRIMARY KEY,
      text_ar TEXT NOT NULL,
      subtitle_ar TEXT,
      scheduled_date TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id TEXT PRIMARY KEY,
      title_ar TEXT NOT NULL,
      body_ar TEXT NOT NULL,
      target_url TEXT NOT NULL DEFAULT '/',
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reading_progress (
      actor_key TEXT PRIMARY KEY,
      user_id TEXT,
      surah_number INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      page_number INTEGER NOT NULL,
      juz_number INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quran_bookmarks (
      id TEXT PRIMARY KEY,
      actor_key TEXT NOT NULL,
      user_id TEXT,
      surah_number INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      page_number INTEGER NOT NULL,
      juz_number INTEGER NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (actor_key, surah_number, ayah_number)
    );

    CREATE TABLE IF NOT EXISTS reading_sessions (
      id TEXT PRIMARY KEY,
      actor_key TEXT NOT NULL,
      user_id TEXT,
      surah_number INTEGER NOT NULL,
      start_ayah INTEGER NOT NULL,
      end_ayah INTEGER NOT NULL,
      pages_count INTEGER NOT NULL DEFAULT 1,
      juz_number INTEGER,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      session_date TEXT NOT NULL,
      dedup_key TEXT UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS khatmas (
      id TEXT PRIMARY KEY,
      khatma_number INTEGER UNIQUE NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS khatma_juz (
      id TEXT PRIMARY KEY,
      khatma_id TEXT NOT NULL REFERENCES khatmas(id) ON DELETE CASCADE,
      juz_number INTEGER NOT NULL CHECK (juz_number BETWEEN 1 AND 30),
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'completed')),
      reader_name TEXT NOT NULL DEFAULT 'مشارك',
      owner_key TEXT,
      user_id TEXT,
      reserved_at TEXT,
      completed_at TEXT,
      UNIQUE (khatma_id, juz_number)
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      actor_key TEXT NOT NULL,
      user_id TEXT,
      endpoint TEXT UNIQUE NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      preferred_time TEXT NOT NULL DEFAULT '21:00',
      timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
      enabled INTEGER NOT NULL DEFAULT 1,
      last_sent_date TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id TEXT PRIMARY KEY,
      subscription_id TEXT,
      title_ar TEXT NOT NULL,
      body_ar TEXT NOT NULL,
      status TEXT NOT NULL,
      error_message TEXT,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback_reports (
      id TEXT PRIMARY KEY,
      actor_key TEXT,
      user_id TEXT,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      page_url TEXT,
      contact_email TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  // Settings singleton
  const hasSettings = db.prepare("SELECT id FROM app_settings WHERE id = 1").get();
  if (!hasSettings) {
    db.prepare(`
      INSERT INTO app_settings (
        id, welcome_title, welcome_body, dedication_text, slogan_text,
        default_reminder_time, timezone, auto_create_next_khatma, announcement_text, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      DEFAULT_APP_SETTINGS.welcome_title,
      DEFAULT_APP_SETTINGS.welcome_body,
      DEFAULT_APP_SETTINGS.dedication_text,
      DEFAULT_APP_SETTINGS.slogan_text,
      DEFAULT_APP_SETTINGS.default_reminder_time,
      DEFAULT_APP_SETTINGS.timezone,
      DEFAULT_APP_SETTINGS.auto_create_next_khatma ? 1 : 0,
      DEFAULT_APP_SETTINGS.announcement_text,
      now
    );
  }

  // Authentic seed duas (content catalog only — zero fake user/community records!)
  const insertDua = db.prepare(`
    INSERT OR IGNORE INTO daily_duas (
      id, category, source_type, title, text_ar, reference, is_daily_eligible, scheduled_date, sort_order, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 1, ?)
  `);
  for (const d of SEED_DUAS) {
    insertDua.run(
      d.id,
      d.category,
      d.source_type,
      d.title,
      d.text_ar,
      d.reference,
      d.is_daily_eligible ? 1 : 0,
      d.sort_order,
      now
    );
  }

  const insertMsg = db.prepare(`
    INSERT OR IGNORE INTO daily_messages (
      id, text_ar, subtitle_ar, scheduled_date, sort_order, active, created_at
    ) VALUES (?, ?, ?, NULL, ?, 1, ?)
  `);
  for (const m of SEED_MESSAGES) {
    insertMsg.run(m.id, m.text_ar, m.subtitle_ar, m.sort_order, now);
  }

  const insertTpl = db.prepare(`
    INSERT OR IGNORE INTO notification_templates (
      id, title_ar, body_ar, target_url, sort_order, active, created_at
    ) VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  for (const t of SEED_NOTIFICATION_TEMPLATES) {
    insertTpl.run(t.id, t.title_ar, t.body_ar, t.target_url, t.sort_order, now);
  }

  // Ensure initial active Khatma #1 exists with 30 REAL available Juz (0 completed!)
  const khatmaCount = db.prepare("SELECT COUNT(*) AS c FROM khatmas").get() as { c: number };
  if (Number(khatmaCount.c) === 0) {
    createKhatmaInternal(db, 1, "الختمة الجماعية الأولى");
  }
}

function khatmaTitleAr(num: number): string {
  const ordinals: Record<number, string> = {
    1: "الأولى",
    2: "الثانية",
    3: "الثالثة",
    4: "الرابعة",
    5: "الخامسة",
    6: "السادسة",
    7: "السابعة",
    8: "الثامنة",
    9: "التاسعة",
    10: "العاشرة",
  };
  return ordinals[num] ? `الختمة الجماعية ${ordinals[num]}` : `الختمة الجماعية رقم ${num}`;
}

function createKhatmaInternal(db: DatabaseSync, khatmaNumber: number, title?: string): string {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO khatmas (id, khatma_number, title, status, created_at, completed_at) VALUES (?, ?, ?, 'active', ?, NULL)"
  ).run(id, khatmaNumber, title || khatmaTitleAr(khatmaNumber), now);

  const insertJuz = db.prepare(
    "INSERT INTO khatma_juz (id, khatma_id, juz_number, status, reader_name) VALUES (?, ?, ?, 'available', 'مشارك')"
  );
  for (let j = 1; j <= 30; j += 1) {
    insertJuz.run(crypto.randomUUID(), id, j);
  }
  return id;
}

function rowToSettings(row: Record<string, unknown> | undefined): AppSettings {
  if (!row) return { ...DEFAULT_APP_SETTINGS };
  return {
    welcome_title: String(row.welcome_title),
    welcome_body: String(row.welcome_body),
    dedication_text: String(row.dedication_text),
    slogan_text: String(row.slogan_text),
    default_reminder_time: String(row.default_reminder_time),
    timezone: String(row.timezone),
    auto_create_next_khatma: Boolean(row.auto_create_next_khatma),
    announcement_text: String(row.announcement_text || ""),
  };
}

function rowToDua(row: Record<string, unknown>, prayedToday = false): DuaItem {
  return {
    id: String(row.id),
    category: row.category as DuaCategory,
    source_type: row.source_type as DuaSourceType,
    title: row.title ? String(row.title) : null,
    text_ar: String(row.text_ar),
    reference: String(row.reference),
    is_daily_eligible: Boolean(row.is_daily_eligible),
    scheduled_date: row.scheduled_date ? String(row.scheduled_date) : null,
    sort_order: Number(row.sort_order ?? 0),
    active: Boolean(row.active),
    prayers_count: Number(row.prayers_count ?? 0),
    prayed_today: prayedToday,
    created_at: String(row.created_at),
  };
}

export const sqliteRepo = {
  // ---------------- Settings ----------------
  getSettings(): AppSettings {
    const db = getDb();
    const row = db.prepare("SELECT * FROM app_settings WHERE id = 1").get() as
      | Record<string, unknown>
      | undefined;
    return rowToSettings(row);
  },

  updateSettings(settings: AppSettings): AppSettings {
    const db = getDb();
    db.prepare(`
      UPDATE app_settings SET
        welcome_title = ?, welcome_body = ?, dedication_text = ?, slogan_text = ?,
        default_reminder_time = ?, timezone = ?, auto_create_next_khatma = ?,
        announcement_text = ?, updated_at = ?
      WHERE id = 1
    `).run(
      settings.welcome_title,
      settings.welcome_body,
      settings.dedication_text,
      settings.slogan_text,
      settings.default_reminder_time,
      settings.timezone,
      settings.auto_create_next_khatma ? 1 : 0,
      settings.announcement_text,
      new Date().toISOString()
    );
    return sqliteRepo.getSettings();
  },

  // ---------------- Auth ----------------
  getUserById(id: string): SessionUser | null {
    const db = getDb();
    const row = db
      .prepare(
        "SELECT id, email, display_name, role, preferred_reminder_time, notifications_enabled FROM users WHERE id = ?"
      )
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      display_name: String(row.display_name),
      role: row.role === "admin" ? "admin" : "user",
      preferred_reminder_time: String(row.preferred_reminder_time),
      notifications_enabled: Boolean(row.notifications_enabled),
    };
  },

  registerUser(
    email: string,
    password: string,
    displayName: string,
    guestActorKey?: string
  ): SessionUser {
    const db = getDb();
    const normalized = email.trim().toLowerCase();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(normalized);
    if (existing) {
      throw new Error("EMAIL_EXISTS");
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, display_name, role, preferred_reminder_time, notifications_enabled, created_at)
       VALUES (?, ?, ?, ?, 'user', '21:00', 0, ?)`
    ).run(id, normalized, hashPassword(password), displayName || "مشارك", now);

    if (guestActorKey) {
      sqliteRepo.mergeGuestIntoUser(guestActorKey, id);
    }
    return sqliteRepo.getUserById(id)!;
  },

  loginUser(email: string, password: string, guestActorKey?: string): SessionUser | null {
    const db = getDb();
    const normalized = email.trim().toLowerCase();
    const row = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(normalized) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (!verifyPassword(password, String(row.password_hash))) return null;

    const userId = String(row.id);
    if (guestActorKey) {
      sqliteRepo.mergeGuestIntoUser(guestActorKey, userId);
    }
    return sqliteRepo.getUserById(userId);
  },

  mergeGuestIntoUser(guestActorKey: string, userId: string): void {
    const db = getDb();
    const userActorKey = `user:${userId}`;
    if (!guestActorKey || guestActorKey === userActorKey) return;

    // Move progress only if user doesn't have a newer record
    const guestProg = db
      .prepare("SELECT * FROM reading_progress WHERE actor_key = ?")
      .get(guestActorKey) as Record<string, unknown> | undefined;
    const userProg = db
      .prepare("SELECT * FROM reading_progress WHERE actor_key = ?")
      .get(userActorKey) as Record<string, unknown> | undefined;

    if (
      guestProg &&
      (!userProg || String(guestProg.updated_at) > String(userProg.updated_at))
    ) {
      db.prepare(`
        INSERT INTO reading_progress (actor_key, user_id, surah_number, ayah_number, page_number, juz_number, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(actor_key) DO UPDATE SET
          user_id = excluded.user_id,
          surah_number = excluded.surah_number,
          ayah_number = excluded.ayah_number,
          page_number = excluded.page_number,
          juz_number = excluded.juz_number,
          updated_at = excluded.updated_at
      `).run(
        userActorKey,
        userId,
        Number(guestProg.surah_number),
        Number(guestProg.ayah_number),
        Number(guestProg.page_number),
        Number(guestProg.juz_number),
        String(guestProg.updated_at)
      );
    }

    // Migrate bookmarks without duplicates
    db.prepare(`
      INSERT OR IGNORE INTO quran_bookmarks (id, actor_key, user_id, surah_number, ayah_number, page_number, juz_number, note, created_at)
      SELECT lower(hex(randomblob(16))), ?, ?, surah_number, ayah_number, page_number, juz_number, note, created_at
      FROM quran_bookmarks WHERE actor_key = ?
    `).run(userActorKey, userId, guestActorKey);

    // Reassign sessions, prayers, khatma_juz, push subscriptions
    db.prepare("UPDATE reading_sessions SET actor_key = ?, user_id = ? WHERE actor_key = ?").run(
      userActorKey,
      userId,
      guestActorKey
    );
    db.prepare(
      "UPDATE OR IGNORE dua_prayers SET actor_key = ?, user_id = ? WHERE actor_key = ?"
    ).run(userActorKey, userId, guestActorKey);
    db.prepare("UPDATE khatma_juz SET owner_key = ?, user_id = ? WHERE owner_key = ?").run(
      userActorKey,
      userId,
      guestActorKey
    );
    db.prepare(
      "UPDATE push_subscriptions SET actor_key = ?, user_id = ? WHERE actor_key = ?"
    ).run(userActorKey, userId, guestActorKey);
  },

  updateUserPreferences(
    userId: string,
    preferredTime: string,
    notificationsEnabled: boolean
  ): SessionUser | null {
    const db = getDb();
    db.prepare(
      "UPDATE users SET preferred_reminder_time = ?, notifications_enabled = ? WHERE id = ?"
    ).run(preferredTime, notificationsEnabled ? 1 : 0, userId);
    return sqliteRepo.getUserById(userId);
  },

  // ---------------- Duas & Daily Messages ----------------
  listDuas(opts: {
    category?: DuaCategory;
    includeInactive?: boolean;
    actorKey?: string;
    today?: string;
  }): DuaItem[] {
    const db = getDb();
    const today = opts.today || getTodayDateString(DEFAULT_TIMEZONE);
    const clauses: string[] = [];
    const params: (string | number)[] = [];
    if (!opts.includeInactive) clauses.push("d.active = 1");
    if (opts.category) {
      clauses.push("d.category = ?");
      params.push(opts.category);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = db
      .prepare(
        `SELECT d.*, (SELECT COUNT(*) FROM dua_prayers p WHERE p.dua_id = d.id) AS prayers_count
         FROM daily_duas d ${where}
         ORDER BY d.category ASC, d.sort_order ASC, d.created_at ASC`
      )
      .all(...params) as Record<string, unknown>[];

    const prayedSet = new Set<string>();
    if (opts.actorKey) {
      const prayed = db
        .prepare("SELECT dua_id FROM dua_prayers WHERE actor_key = ? AND prayed_date = ?")
        .all(opts.actorKey, today) as { dua_id: string }[];
      for (const r of prayed) prayedSet.add(r.dua_id);
    }
    return rows.map((r) => rowToDua(r, prayedSet.has(String(r.id))));
  },

  getDailyDuaAndPrevious(actorKey?: string, dateStr?: string): {
    todayDua: DuaItem | null;
    previousDuas: DuaItem[];
    todayDate: string;
  } {
    const db = getDb();
    const settings = sqliteRepo.getSettings();
    const today = dateStr || getTodayDateString(settings.timezone);

    // Check explicit scheduled dua for today
    const allEligible = db
      .prepare(
        `SELECT d.*, (SELECT COUNT(*) FROM dua_prayers p WHERE p.dua_id = d.id) AS prayers_count
         FROM daily_duas d
         WHERE d.active = 1 AND d.is_daily_eligible = 1
         ORDER BY d.sort_order ASC, d.created_at ASC`
      )
      .all() as Record<string, unknown>[];

    const prayedSet = new Set<string>();
    if (actorKey) {
      const prayed = db
        .prepare("SELECT dua_id FROM dua_prayers WHERE actor_key = ? AND prayed_date = ?")
        .all(actorKey, today) as { dua_id: string }[];
      for (const r of prayed) prayedSet.add(r.dua_id);
    }

    if (allEligible.length === 0) {
      return { todayDua: null, previousDuas: [], todayDate: today };
    }

    const scheduledToday = db
      .prepare(
        `SELECT d.*, (SELECT COUNT(*) FROM dua_prayers p WHERE p.dua_id = d.id) AS prayers_count
         FROM daily_duas d
         WHERE d.active = 1 AND d.scheduled_date = ?
         LIMIT 1`
      )
      .get(today) as Record<string, unknown> | undefined;

    const todayIdx = dayIndexFromDate(today);
    const chosenRow = scheduledToday || allEligible[todayIdx % allEligible.length];
    const todayDua = rowToDua(chosenRow, prayedSet.has(String(chosenRow.id)));

    const previousDuas: DuaItem[] = [];
    const seen = new Set<string>([todayDua.id]);
    for (let offset = 1; offset <= 7; offset += 1) {
      const idx = (todayIdx - offset + allEligible.length * 100) % allEligible.length;
      const r = allEligible[idx];
      const rid = String(r.id);
      if (!seen.has(rid)) {
        seen.add(rid);
        previousDuas.push(rowToDua(r, prayedSet.has(rid)));
      }
    }

    return { todayDua, previousDuas, todayDate: today };
  },

  recordDuaPrayer(
    duaId: string,
    actorKey: string,
    userId: string | null,
    today?: string
  ): { alreadyPrayed: boolean; prayersCount: number } {
    const db = getDb();
    const settings = sqliteRepo.getSettings();
    const dateStr = today || getTodayDateString(settings.timezone);

    const exists = db.prepare("SELECT id FROM daily_duas WHERE id = ?").get(duaId);
    if (!exists) throw new Error("NOT_FOUND");

    const info = db
      .prepare(
        `INSERT OR IGNORE INTO dua_prayers (id, dua_id, actor_key, user_id, prayed_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), duaId, actorKey, userId, dateStr, new Date().toISOString());

    const countRow = db
      .prepare("SELECT COUNT(*) AS c FROM dua_prayers WHERE dua_id = ?")
      .get(duaId) as { c: number };

    return {
      alreadyPrayed: info.changes === 0,
      prayersCount: Number(countRow.c),
    };
  },

  getDailyMessage(dateStr?: string): DailyMessage | null {
    const db = getDb();
    const settings = sqliteRepo.getSettings();
    const today = dateStr || getTodayDateString(settings.timezone);

    const scheduled = db
      .prepare("SELECT * FROM daily_messages WHERE active = 1 AND scheduled_date = ? LIMIT 1")
      .get(today) as Record<string, unknown> | undefined;
    if (scheduled) {
      return {
        id: String(scheduled.id),
        text_ar: String(scheduled.text_ar),
        subtitle_ar: scheduled.subtitle_ar ? String(scheduled.subtitle_ar) : null,
        scheduled_date: scheduled.scheduled_date ? String(scheduled.scheduled_date) : null,
        sort_order: Number(scheduled.sort_order ?? 0),
        active: Boolean(scheduled.active),
        created_at: String(scheduled.created_at),
      };
    }

    const active = db
      .prepare("SELECT * FROM daily_messages WHERE active = 1 ORDER BY sort_order ASC, created_at ASC")
      .all() as Record<string, unknown>[];
    if (active.length === 0) return null;
    const row = active[dayIndexFromDate(today) % active.length];
    return {
      id: String(row.id),
      text_ar: String(row.text_ar),
      subtitle_ar: row.subtitle_ar ? String(row.subtitle_ar) : null,
      scheduled_date: row.scheduled_date ? String(row.scheduled_date) : null,
      sort_order: Number(row.sort_order ?? 0),
      active: Boolean(row.active),
      created_at: String(row.created_at),
    };
  },

  // ---------------- Reading Progress, Bookmarks, Sessions ----------------
  getReadingProgress(actorKey: string): ReadingProgress | null {
    const db = getDb();
    const row = db
      .prepare("SELECT * FROM reading_progress WHERE actor_key = ?")
      .get(actorKey) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      surah_number: Number(row.surah_number),
      ayah_number: Number(row.ayah_number),
      page_number: Number(row.page_number),
      juz_number: Number(row.juz_number),
      updated_at: String(row.updated_at),
    };
  },

  saveReadingProgress(
    actorKey: string,
    userId: string | null,
    input: Omit<ReadingProgress, "updated_at">
  ): ReadingProgress {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO reading_progress (actor_key, user_id, surah_number, ayah_number, page_number, juz_number, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(actor_key) DO UPDATE SET
        user_id = COALESCE(excluded.user_id, reading_progress.user_id),
        surah_number = excluded.surah_number,
        ayah_number = excluded.ayah_number,
        page_number = excluded.page_number,
        juz_number = excluded.juz_number,
        updated_at = excluded.updated_at
    `).run(
      actorKey,
      userId,
      input.surah_number,
      input.ayah_number,
      input.page_number,
      input.juz_number,
      now
    );
    return { ...input, updated_at: now };
  },

  listBookmarks(actorKey: string): QuranBookmark[] {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM quran_bookmarks WHERE actor_key = ? ORDER BY created_at DESC")
      .all(actorKey) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      surah_number: Number(r.surah_number),
      ayah_number: Number(r.ayah_number),
      page_number: Number(r.page_number),
      juz_number: Number(r.juz_number),
      note: r.note ? String(r.note) : null,
      created_at: String(r.created_at),
    }));
  },

  toggleBookmark(
    actorKey: string,
    userId: string | null,
    input: {
      surah_number: number;
      ayah_number: number;
      page_number: number;
      juz_number: number;
      note?: string | null;
    }
  ): { bookmarked: boolean; bookmarks: QuranBookmark[] } {
    const db = getDb();
    const existing = db
      .prepare(
        "SELECT id FROM quran_bookmarks WHERE actor_key = ? AND surah_number = ? AND ayah_number = ?"
      )
      .get(actorKey, input.surah_number, input.ayah_number) as { id: string } | undefined;

    if (existing) {
      db.prepare("DELETE FROM quran_bookmarks WHERE id = ?").run(existing.id);
      return { bookmarked: false, bookmarks: sqliteRepo.listBookmarks(actorKey) };
    }

    db.prepare(`
      INSERT INTO quran_bookmarks (id, actor_key, user_id, surah_number, ayah_number, page_number, juz_number, note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      actorKey,
      userId,
      input.surah_number,
      input.ayah_number,
      input.page_number,
      input.juz_number,
      input.note || null,
      new Date().toISOString()
    );
    return { bookmarked: true, bookmarks: sqliteRepo.listBookmarks(actorKey) };
  },

  deleteBookmark(actorKey: string, bookmarkId: string): boolean {
    const db = getDb();
    const info = db
      .prepare("DELETE FROM quran_bookmarks WHERE id = ? AND actor_key = ?")
      .run(bookmarkId, actorKey);
    return info.changes > 0;
  },

  recordReadingSession(
    actorKey: string,
    userId: string | null,
    input: {
      surah_number: number;
      start_ayah: number;
      end_ayah: number;
      pages_count: number;
      juz_number?: number | null;
      duration_seconds: number;
      dedup_key?: string | null;
    }
  ): { created: boolean; session: ReadingSession | null } {
    const db = getDb();
    const settings = sqliteRepo.getSettings();
    const sessionDate = getTodayDateString(settings.timezone);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const info = db
      .prepare(`
        INSERT OR IGNORE INTO reading_sessions (
          id, actor_key, user_id, surah_number, start_ayah, end_ayah,
          pages_count, juz_number, duration_seconds, session_date, dedup_key, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        actorKey,
        userId,
        input.surah_number,
        input.start_ayah,
        Math.max(input.start_ayah, input.end_ayah),
        input.pages_count,
        input.juz_number ?? null,
        input.duration_seconds,
        sessionDate,
        input.dedup_key || null,
        now
      );

    if (info.changes === 0) {
      return { created: false, session: null };
    }

    return {
      created: true,
      session: {
        id,
        surah_number: input.surah_number,
        start_ayah: input.start_ayah,
        end_ayah: Math.max(input.start_ayah, input.end_ayah),
        pages_count: input.pages_count,
        juz_number: input.juz_number ?? null,
        duration_seconds: input.duration_seconds,
        session_date: sessionDate,
        created_at: now,
      },
    };
  },

  // ---------------- Community Stats ----------------
  getCommunityStats(): CommunityStats {
    const db = getDb();
    const participants = db
      .prepare(`
        SELECT COUNT(DISTINCT actor_key) AS c FROM (
          SELECT actor_key FROM reading_sessions
          UNION
          SELECT owner_key AS actor_key FROM khatma_juz WHERE owner_key IS NOT NULL AND status IN ('reserved', 'completed')
          UNION
          SELECT actor_key FROM dua_prayers
        )
      `)
      .get() as { c: number };

    const sessions = db.prepare("SELECT COUNT(*) AS c FROM reading_sessions").get() as {
      c: number;
    };
    const completedJuz = db
      .prepare("SELECT COUNT(*) AS c FROM khatma_juz WHERE status = 'completed'")
      .get() as { c: number };
    const completedKhatmas = db
      .prepare("SELECT COUNT(*) AS c FROM khatmas WHERE status = 'completed'")
      .get() as { c: number };
    const prayers = db.prepare("SELECT COUNT(*) AS c FROM dua_prayers").get() as {
      c: number;
    };

    const active = db
      .prepare(`
        SELECT k.khatma_number,
          SUM(CASE WHEN j.status = 'completed' THEN 1 ELSE 0 END) AS completed_cnt,
          SUM(CASE WHEN j.status = 'reserved' THEN 1 ELSE 0 END) AS reserved_cnt
        FROM khatmas k
        LEFT JOIN khatma_juz j ON j.khatma_id = k.id
        WHERE k.status = 'active'
        GROUP BY k.id
        ORDER BY k.khatma_number DESC
        LIMIT 1
      `)
      .get() as
      | { khatma_number: number; completed_cnt: number; reserved_cnt: number }
      | undefined;

    return {
      participants_count: Number(participants.c ?? 0),
      reading_sessions_count: Number(sessions.c ?? 0),
      completed_juz_count: Number(completedJuz.c ?? 0),
      completed_khatmas_count: Number(completedKhatmas.c ?? 0),
      dua_prayers_count: Number(prayers.c ?? 0),
      active_khatma_number: Number(active?.khatma_number ?? 1),
      active_khatma_completed_juz: Number(active?.completed_cnt ?? 0),
      active_khatma_reserved_juz: Number(active?.reserved_cnt ?? 0),
    };
  },

  // ---------------- Personal Achievements ----------------
  getPersonalAchievements(actorKey: string): PersonalAchievements {
    const db = getDb();
    const settings = sqliteRepo.getSettings();
    const today = getTodayDateString(settings.timezone);

    const agg = db
      .prepare(
        "SELECT COUNT(*) AS sessions_count, COALESCE(SUM(pages_count), 0) AS pages_read FROM reading_sessions WHERE actor_key = ?"
      )
      .get(actorKey) as { sessions_count: number; pages_read: number };

    const juzCompleted = db
      .prepare(
        "SELECT COUNT(*) AS c FROM khatma_juz WHERE owner_key = ? AND status = 'completed'"
      )
      .get(actorKey) as { c: number };

    const prayers = db
      .prepare("SELECT COUNT(*) AS c FROM dua_prayers WHERE actor_key = ?")
      .get(actorKey) as { c: number };

    const sessionDates = db
      .prepare(
        "SELECT DISTINCT session_date FROM reading_sessions WHERE actor_key = ? ORDER BY session_date DESC LIMIT 120"
      )
      .all(actorKey) as { session_date: string }[];

    const recentRows = db
      .prepare(
        "SELECT * FROM reading_sessions WHERE actor_key = ? ORDER BY created_at DESC LIMIT 15"
      )
      .all(actorKey) as Record<string, unknown>[];

    return {
      sessions_count: Number(agg.sessions_count ?? 0),
      pages_read_count: Number(agg.pages_read ?? 0),
      completed_juz_count: Number(juzCompleted.c ?? 0),
      streak_days: calculateStreakDays(
        sessionDates.map((d) => d.session_date),
        today
      ),
      prayers_count: Number(prayers.c ?? 0),
      progress: sqliteRepo.getReadingProgress(actorKey),
      bookmarks: sqliteRepo.listBookmarks(actorKey),
      recent_sessions: recentRows.map((r) => ({
        id: String(r.id),
        surah_number: Number(r.surah_number),
        start_ayah: Number(r.start_ayah),
        end_ayah: Number(r.end_ayah),
        pages_count: Number(r.pages_count),
        juz_number: r.juz_number ? Number(r.juz_number) : null,
        duration_seconds: Number(r.duration_seconds),
        session_date: String(r.session_date),
        created_at: String(r.created_at),
      })),
    };
  },

  // ---------------- Collective Khatma ----------------
  getKhatmaOverview(actorKey?: string): {
    activeKhatma: KhatmaRecord | null;
    archivedKhatmas: KhatmaRecord[];
  } {
    const db = getDb();
    const allKhatmas = db
      .prepare("SELECT * FROM khatmas ORDER BY khatma_number DESC")
      .all() as Record<string, unknown>[];

    const mapKhatma = (k: Record<string, unknown>, includeJuz: boolean): KhatmaRecord => {
      const id = String(k.id);
      const juzRows = db
        .prepare("SELECT * FROM khatma_juz WHERE khatma_id = ? ORDER BY juz_number ASC")
        .all(id) as Record<string, unknown>[];

      const juz: KhatmaJuzRecord[] = juzRows.map((j) => ({
        id: String(j.id),
        khatma_id: id,
        juz_number: Number(j.juz_number),
        status: j.status as "available" | "reserved" | "completed",
        reader_name: String(j.reader_name || "مشارك"),
        owner_id: j.user_id ? String(j.user_id) : null,
        owner_is_self: Boolean(actorKey && j.owner_key === actorKey),
        reserved_at: j.reserved_at ? String(j.reserved_at) : null,
        completed_at: j.completed_at ? String(j.completed_at) : null,
      }));

      return {
        id,
        khatma_number: Number(k.khatma_number),
        title: String(k.title),
        status: k.status as "active" | "completed",
        completed_juz_count: juz.filter((j) => j.status === "completed").length,
        reserved_juz_count: juz.filter((j) => j.status === "reserved").length,
        created_at: String(k.created_at),
        completed_at: k.completed_at ? String(k.completed_at) : null,
        juz: includeJuz ? juz : undefined,
      };
    };

    const activeRow = allKhatmas.find((k) => k.status === "active");
    const archivedRows = allKhatmas.filter((k) => k.status === "completed");

    return {
      activeKhatma: activeRow ? mapKhatma(activeRow, true) : null,
      archivedKhatmas: archivedRows.map((k) => mapKhatma(k, false)),
    };
  },

  performKhatmaAction(opts: {
    khatmaId: string;
    juzNumber: number;
    action: "reserve" | "release" | "complete";
    actorKey: string;
    userId: string | null;
    readerName?: string;
    isAdmin?: boolean;
  }): { completedKhatma: boolean; newKhatmaCreated: boolean } {
    const db = getDb();
    const now = new Date().toISOString();
    const cleanName = (opts.readerName || "").trim() || "مشارك";

    db.exec("BEGIN IMMEDIATE");
    try {
      const khatma = db
        .prepare("SELECT * FROM khatmas WHERE id = ?")
        .get(opts.khatmaId) as Record<string, unknown> | undefined;
      if (!khatma) throw new Error("KHATMA_NOT_FOUND");
      if (khatma.status !== "active" && !opts.isAdmin) {
        throw new Error("KHATMA_ALREADY_COMPLETED");
      }

      const juz = db
        .prepare("SELECT * FROM khatma_juz WHERE khatma_id = ? AND juz_number = ?")
        .get(opts.khatmaId, opts.juzNumber) as Record<string, unknown> | undefined;
      if (!juz) throw new Error("JUZ_NOT_FOUND");

      if (opts.action === "reserve") {
        if (juz.status !== "available") {
          throw new Error(
            juz.status === "completed" ? "JUZ_ALREADY_COMPLETED" : "JUZ_ALREADY_RESERVED"
          );
        }
        db.prepare(
          `UPDATE khatma_juz
           SET status = 'reserved', reader_name = ?, owner_key = ?, user_id = ?, reserved_at = ?
           WHERE id = ? AND status = 'available'`
        ).run(cleanName, opts.actorKey, opts.userId, now, String(juz.id));
      } else if (opts.action === "release") {
        if (juz.status === "available") {
          db.exec("COMMIT");
          return { completedKhatma: false, newKhatmaCreated: false };
        }
        if (juz.status === "completed" && !opts.isAdmin) {
          throw new Error("JUZ_ALREADY_COMPLETED");
        }
        if (juz.owner_key !== opts.actorKey && !opts.isAdmin) {
          throw new Error("NOT_OWNER");
        }
        db.prepare(
          `UPDATE khatma_juz
           SET status = 'available', reader_name = 'مشارك', owner_key = NULL, user_id = NULL, reserved_at = NULL, completed_at = NULL
           WHERE id = ?`
        ).run(String(juz.id));
      } else if (opts.action === "complete") {
        if (juz.status === "completed") {
          throw new Error("JUZ_ALREADY_COMPLETED");
        }
        if (
          juz.status === "reserved" &&
          juz.owner_key !== opts.actorKey &&
          !opts.isAdmin
        ) {
          throw new Error("JUZ_RESERVED_BY_OTHER");
        }
        const finalName =
          juz.status === "reserved" && juz.reader_name && !opts.readerName
            ? String(juz.reader_name)
            : cleanName;

        db.prepare(
          `UPDATE khatma_juz
           SET status = 'completed', reader_name = ?, owner_key = ?, user_id = ?,
               reserved_at = COALESCE(reserved_at, ?), completed_at = ?
           WHERE id = ? AND status != 'completed'`
        ).run(finalName, opts.actorKey, opts.userId, now, now, String(juz.id));
      }

      // Check strict real completion: ALL 30 Juz must be status = 'completed'
      let completedKhatma = false;
      let newKhatmaCreated = false;
      if (opts.action === "complete" && khatma.status === "active") {
        const done = db
          .prepare(
            "SELECT COUNT(*) AS c FROM khatma_juz WHERE khatma_id = ? AND status = 'completed'"
          )
          .get(opts.khatmaId) as { c: number };

        if (Number(done.c) === 30) {
          completedKhatma = true;
          db.prepare(
            "UPDATE khatmas SET status = 'completed', completed_at = ? WHERE id = ?"
          ).run(now, opts.khatmaId);

          const settings = sqliteRepo.getSettings();
          if (settings.auto_create_next_khatma) {
            const maxRow = db
              .prepare("SELECT COALESCE(MAX(khatma_number), 0) AS m FROM khatmas")
              .get() as { m: number };
            createKhatmaInternal(db, Number(maxRow.m) + 1);
            newKhatmaCreated = true;
          }
        }
      }

      db.exec("COMMIT");
      return { completedKhatma, newKhatmaCreated };
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  },

  createNewActiveKhatma(): KhatmaRecord {
    const db = getDb();
    const maxRow = db
      .prepare("SELECT COALESCE(MAX(khatma_number), 0) AS m FROM khatmas")
      .get() as { m: number };
    const nextNum = Number(maxRow.m) + 1;
    createKhatmaInternal(db, nextNum);
    return sqliteRepo.getKhatmaOverview().activeKhatma!;
  },

  // ---------------- Push Subscriptions & Logs ----------------
  upsertPushSubscription(input: {
    actorKey: string;
    userId: string | null;
    endpoint: string;
    p256dh: string;
    auth: string;
    preferredTime: string;
    timezone: string;
  }): NotificationSubscriptionRecord {
    const db = getDb();
    const now = new Date().toISOString();
    const existing = db
      .prepare("SELECT id, created_at FROM push_subscriptions WHERE endpoint = ?")
      .get(input.endpoint) as { id: string; created_at: string } | undefined;

    const id = existing?.id || crypto.randomUUID();
    db.prepare(`
      INSERT INTO push_subscriptions (
        id, actor_key, user_id, endpoint, p256dh, auth, preferred_time, timezone, enabled, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET
        actor_key = excluded.actor_key,
        user_id = COALESCE(excluded.user_id, push_subscriptions.user_id),
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        preferred_time = excluded.preferred_time,
        timezone = excluded.timezone,
        enabled = 1,
        updated_at = excluded.updated_at
    `).run(
      id,
      input.actorKey,
      input.userId,
      input.endpoint,
      input.p256dh,
      input.auth,
      input.preferredTime,
      input.timezone,
      existing?.created_at || now,
      now
    );

    if (input.userId) {
      db.prepare(
        "UPDATE users SET preferred_reminder_time = ?, notifications_enabled = 1 WHERE id = ?"
      ).run(input.preferredTime, input.userId);
    }

    const row = db
      .prepare("SELECT * FROM push_subscriptions WHERE id = ?")
      .get(id) as Record<string, unknown>;
    return {
      id: String(row.id),
      endpoint: String(row.endpoint),
      preferred_time: String(row.preferred_time),
      timezone: String(row.timezone),
      enabled: Boolean(row.enabled),
      last_sent_date: row.last_sent_date ? String(row.last_sent_date) : null,
      created_at: String(row.created_at),
    };
  },

  disablePushSubscription(endpoint: string, actorKey?: string): boolean {
    const db = getDb();
    const info = actorKey
      ? db
          .prepare(
            "UPDATE push_subscriptions SET enabled = 0, updated_at = ? WHERE endpoint = ? AND actor_key = ?"
          )
          .run(new Date().toISOString(), endpoint, actorKey)
      : db
          .prepare("UPDATE push_subscriptions SET enabled = 0, updated_at = ? WHERE endpoint = ?")
          .run(new Date().toISOString(), endpoint);
    return info.changes > 0;
  },

  getActivePushSubscriptions(actorKey?: string): (NotificationSubscriptionRecord & {
    p256dh: string;
    auth: string;
    actor_key: string;
  })[] {
    const db = getDb();
    const rows = actorKey
      ? (db
          .prepare("SELECT * FROM push_subscriptions WHERE enabled = 1 AND actor_key = ?")
          .all(actorKey) as Record<string, unknown>[])
      : (db
          .prepare("SELECT * FROM push_subscriptions WHERE enabled = 1")
          .all() as Record<string, unknown>[]);
    return rows.map((r) => ({
      id: String(r.id),
      actor_key: String(r.actor_key),
      endpoint: String(r.endpoint),
      p256dh: String(r.p256dh),
      auth: String(r.auth),
      preferred_time: String(r.preferred_time),
      timezone: String(r.timezone),
      enabled: Boolean(r.enabled),
      last_sent_date: r.last_sent_date ? String(r.last_sent_date) : null,
      created_at: String(r.created_at),
    }));
  },

  markPushSent(id: string, dateStr: string): void {
    const db = getDb();
    db.prepare(
      "UPDATE push_subscriptions SET last_sent_date = ?, updated_at = ? WHERE id = ?"
    ).run(dateStr, new Date().toISOString(), id);
  },

  logNotification(input: {
    subscriptionId: string | null;
    title: string;
    body: string;
    status: "sent" | "failed" | "expired";
    error?: string;
  }): void {
    const db = getDb();
    db.prepare(
      `INSERT INTO notification_logs (id, subscription_id, title_ar, body_ar, status, error_message, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      input.subscriptionId,
      input.title,
      input.body,
      input.status,
      input.error || null,
      new Date().toISOString()
    );
  },

  listNotificationTemplates(includeInactive = false): NotificationTemplate[] {
    const db = getDb();
    const rows = (
      includeInactive
        ? db.prepare("SELECT * FROM notification_templates ORDER BY sort_order ASC").all()
        : db
            .prepare(
              "SELECT * FROM notification_templates WHERE active = 1 ORDER BY sort_order ASC"
            )
            .all()
    ) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      title_ar: String(r.title_ar),
      body_ar: String(r.body_ar),
      target_url: String(r.target_url),
      sort_order: Number(r.sort_order ?? 0),
      active: Boolean(r.active),
      created_at: String(r.created_at),
    }));
  },

  // ---------------- Feedback ----------------
  createFeedback(input: {
    actorKey?: string | null;
    userId?: string | null;
    category: "content" | "bug" | "suggestion" | "other";
    message: string;
    pageUrl?: string | null;
    contactEmail?: string | null;
  }): FeedbackReport {
    const db = getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO feedback_reports (id, actor_key, user_id, category, message, page_url, contact_email, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    ).run(
      id,
      input.actorKey || null,
      input.userId || null,
      input.category,
      input.message,
      input.pageUrl || null,
      input.contactEmail || null,
      now
    );
    return {
      id,
      category: input.category,
      message: input.message,
      page_url: input.pageUrl || null,
      contact_email: input.contactEmail || null,
      status: "open",
      created_at: now,
    };
  },

  // ---------------- Admin CRUD ----------------
  saveDua(input: {
    id?: string;
    category: DuaCategory;
    source_type: DuaSourceType;
    title?: string | null;
    text_ar: string;
    reference: string;
    is_daily_eligible: boolean;
    scheduled_date?: string | null;
    sort_order: number;
    active: boolean;
  }): DuaItem {
    const db = getDb();
    const id = input.id || `dua-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const sched = input.scheduled_date || null;

    db.prepare(`
      INSERT INTO daily_duas (
        id, category, source_type, title, text_ar, reference,
        is_daily_eligible, scheduled_date, sort_order, active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        category = excluded.category,
        source_type = excluded.source_type,
        title = excluded.title,
        text_ar = excluded.text_ar,
        reference = excluded.reference,
        is_daily_eligible = excluded.is_daily_eligible,
        scheduled_date = excluded.scheduled_date,
        sort_order = excluded.sort_order,
        active = excluded.active
    `).run(
      id,
      input.category,
      input.source_type,
      input.title || null,
      input.text_ar,
      input.reference,
      input.is_daily_eligible ? 1 : 0,
      sched,
      input.sort_order,
      input.active ? 1 : 0,
      now
    );

    const row = db
      .prepare(
        "SELECT d.*, (SELECT COUNT(*) FROM dua_prayers p WHERE p.dua_id = d.id) AS prayers_count FROM daily_duas d WHERE d.id = ?"
      )
      .get(id) as Record<string, unknown>;
    return rowToDua(row);
  },

  deleteDua(id: string): void {
    getDb().prepare("DELETE FROM daily_duas WHERE id = ?").run(id);
  },

  saveMessage(input: {
    id?: string;
    text_ar: string;
    subtitle_ar?: string | null;
    scheduled_date?: string | null;
    sort_order: number;
    active: boolean;
  }): DailyMessage {
    const db = getDb();
    const id = input.id || `msg-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO daily_messages (id, text_ar, subtitle_ar, scheduled_date, sort_order, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        text_ar = excluded.text_ar,
        subtitle_ar = excluded.subtitle_ar,
        scheduled_date = excluded.scheduled_date,
        sort_order = excluded.sort_order,
        active = excluded.active
    `).run(
      id,
      input.text_ar,
      input.subtitle_ar || null,
      input.scheduled_date || null,
      input.sort_order,
      input.active ? 1 : 0,
      now
    );
    const r = db
      .prepare("SELECT * FROM daily_messages WHERE id = ?")
      .get(id) as Record<string, unknown>;
    return {
      id: String(r.id),
      text_ar: String(r.text_ar),
      subtitle_ar: r.subtitle_ar ? String(r.subtitle_ar) : null,
      scheduled_date: r.scheduled_date ? String(r.scheduled_date) : null,
      sort_order: Number(r.sort_order),
      active: Boolean(r.active),
      created_at: String(r.created_at),
    };
  },

  deleteMessage(id: string): void {
    getDb().prepare("DELETE FROM daily_messages WHERE id = ?").run(id);
  },

  saveTemplate(input: {
    id?: string;
    title_ar: string;
    body_ar: string;
    target_url: string;
    sort_order: number;
    active: boolean;
  }): NotificationTemplate {
    const db = getDb();
    const id = input.id || `notif-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO notification_templates (id, title_ar, body_ar, target_url, sort_order, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title_ar = excluded.title_ar,
        body_ar = excluded.body_ar,
        target_url = excluded.target_url,
        sort_order = excluded.sort_order,
        active = excluded.active
    `).run(
      id,
      input.title_ar,
      input.body_ar,
      input.target_url,
      input.sort_order,
      input.active ? 1 : 0,
      now
    );
    const r = db
      .prepare("SELECT * FROM notification_templates WHERE id = ?")
      .get(id) as Record<string, unknown>;
    return {
      id: String(r.id),
      title_ar: String(r.title_ar),
      body_ar: String(r.body_ar),
      target_url: String(r.target_url),
      sort_order: Number(r.sort_order),
      active: Boolean(r.active),
      created_at: String(r.created_at),
    };
  },

  deleteTemplate(id: string): void {
    getDb().prepare("DELETE FROM notification_templates WHERE id = ?").run(id);
  },

  updateReportStatus(id: string, status: "open" | "reviewed" | "resolved"): void {
    getDb().prepare("UPDATE feedback_reports SET status = ? WHERE id = ?").run(status, id);
  },

  getAdminDashboardData(vapidConfigured: boolean): AdminDashboardData {
    const db = getDb();
    const usersCount = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
    const subsCount = db
      .prepare("SELECT COUNT(*) AS c FROM push_subscriptions WHERE enabled = 1")
      .get() as { c: number };
    const sentCount = db
      .prepare("SELECT COUNT(*) AS c FROM notification_logs WHERE status = 'sent'")
      .get() as { c: number };
    const failedCount = db
      .prepare("SELECT COUNT(*) AS c FROM notification_logs WHERE status != 'sent'")
      .get() as { c: number };

    const msgRows = db
      .prepare("SELECT * FROM daily_messages ORDER BY sort_order ASC, created_at DESC")
      .all() as Record<string, unknown>[];
    const logRows = db
      .prepare("SELECT * FROM notification_logs ORDER BY sent_at DESC LIMIT 30")
      .all() as Record<string, unknown>[];
    const reportRows = db
      .prepare("SELECT * FROM feedback_reports ORDER BY created_at DESC LIMIT 50")
      .all() as Record<string, unknown>[];
    const sessionRows = db
      .prepare(`
        SELECT rs.*, u.display_name
        FROM reading_sessions rs
        LEFT JOIN users u ON rs.user_id = u.id
        ORDER BY rs.created_at DESC
        LIMIT 30
      `)
      .all() as Record<string, unknown>[];

    const khatmaOverview = sqliteRepo.getKhatmaOverview();
    const allKhatmas: KhatmaRecord[] = [];
    if (khatmaOverview.activeKhatma) allKhatmas.push(khatmaOverview.activeKhatma);
    allKhatmas.push(...khatmaOverview.archivedKhatmas);

    return {
      backend: "sqlite",
      vapidConfigured,
      stats: sqliteRepo.getCommunityStats(),
      registeredUsersCount: Number(usersCount.c),
      activeSubscriptionsCount: Number(subsCount.c),
      sentNotificationsCount: Number(sentCount.c),
      failedNotificationsCount: Number(failedCount.c),
      duas: sqliteRepo.listDuas({ includeInactive: true }),
      messages: msgRows.map((r) => ({
        id: String(r.id),
        text_ar: String(r.text_ar),
        subtitle_ar: r.subtitle_ar ? String(r.subtitle_ar) : null,
        scheduled_date: r.scheduled_date ? String(r.scheduled_date) : null,
        sort_order: Number(r.sort_order),
        active: Boolean(r.active),
        created_at: String(r.created_at),
      })),
      templates: sqliteRepo.listNotificationTemplates(true),
      khatmas: allKhatmas,
      recentSessions: sessionRows.map((r) => ({
        id: String(r.id),
        surah_number: Number(r.surah_number),
        start_ayah: Number(r.start_ayah),
        end_ayah: Number(r.end_ayah),
        pages_count: Number(r.pages_count),
        juz_number: r.juz_number ? Number(r.juz_number) : null,
        duration_seconds: Number(r.duration_seconds),
        session_date: String(r.session_date),
        created_at: String(r.created_at),
        reader_label: r.display_name ? String(r.display_name) : "زائر",
      })),
      recentLogs: logRows.map((r) => ({
        id: String(r.id),
        subscription_id: r.subscription_id ? String(r.subscription_id) : null,
        title_ar: String(r.title_ar),
        body_ar: String(r.body_ar),
        status: r.status as "sent" | "failed" | "expired",
        error_message: r.error_message ? String(r.error_message) : null,
        sent_at: String(r.sent_at),
      })) as NotificationLogRecord[],
      reports: reportRows.map((r) => ({
        id: String(r.id),
        category: r.category as FeedbackReport["category"],
        message: String(r.message),
        page_url: r.page_url ? String(r.page_url) : null,
        contact_email: r.contact_email ? String(r.contact_email) : null,
        status: r.status as FeedbackReport["status"],
        created_at: String(r.created_at),
      })),
      settings: sqliteRepo.getSettings(),
    };
  },
};
