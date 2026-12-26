import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  calculateStreakDays,
  dayIndexFromDate,
  DEFAULT_TIMEZONE,
  getTodayDateString,
} from "@/lib/constants";
import { DEFAULT_APP_SETTINGS } from "@/lib/seed-data";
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

let adminClient: SupabaseClient | null = null;

function getAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase environment variables are not configured");
  }
  adminClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return adminClient;
}

export function createAnonSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, anon, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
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

async function ensureKhatmaJuzRows(supabase: SupabaseClient, khatmaId: string): Promise<void> {
  const { data: existing } = await supabase
    .from("khatma_juz")
    .select("juz_number")
    .eq("khatma_id", khatmaId);
  const have = new Set((existing ?? []).map((r) => Number(r.juz_number)));
  const missing: { khatma_id: string; juz_number: number; status: string; reader_name: string }[] = [];
  for (let j = 1; j <= 30; j += 1) {
    if (!have.has(j)) {
      missing.push({ khatma_id: khatmaId, juz_number: j, status: "available", reader_name: "مشارك" });
    }
  }
  if (missing.length > 0) {
    await supabase.from("khatma_juz").upsert(missing, { onConflict: "khatma_id,juz_number" });
  }
}

export const supabaseRepo = {
  async getSettings(): Promise<AppSettings> {
    const supabase = getAdminClient();
    const { data } = await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle();
    if (!data) return { ...DEFAULT_APP_SETTINGS };
    return {
      welcome_title: String(data.welcome_title),
      welcome_body: String(data.welcome_body),
      dedication_text: String(data.dedication_text),
      slogan_text: String(data.slogan_text),
      default_reminder_time: String(data.default_reminder_time),
      timezone: String(data.timezone),
      auto_create_next_khatma: Boolean(data.auto_create_next_khatma),
      announcement_text: String(data.announcement_text || ""),
    };
  },

  async updateSettings(settings: AppSettings): Promise<AppSettings> {
    const supabase = getAdminClient();
    await supabase.from("app_settings").upsert({
      id: 1,
      ...settings,
      updated_at: new Date().toISOString(),
    });
    return supabaseRepo.getSettings();
  },

  async getUserByAccessToken(accessToken: string): Promise<SessionUser | null> {
    const supabase = getAdminClient();
    const { data: userRes, error } = await supabase.auth.getUser(accessToken);
    if (error || !userRes.user) return null;
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, display_name, role, preferred_reminder_time, notifications_enabled")
      .eq("id", userRes.user.id)
      .maybeSingle();

    if (!profile) {
      return {
        id: userRes.user.id,
        email: userRes.user.email || "",
        display_name: String(userRes.user.user_metadata?.display_name || "مشارك"),
        role: "user",
        preferred_reminder_time: "21:00",
        notifications_enabled: false,
      };
    }
    return {
      id: String(profile.id),
      email: String(profile.email),
      display_name: String(profile.display_name),
      role: profile.role === "admin" ? "admin" : "user",
      preferred_reminder_time: String(profile.preferred_reminder_time),
      notifications_enabled: Boolean(profile.notifications_enabled),
    };
  },

  async registerUser(
    email: string,
    password: string,
    displayName: string,
    guestActorKey?: string
  ): Promise<{ user: SessionUser; accessToken: string; refreshToken: string }> {
    const anon = createAnonSupabaseClient();
    const { data, error } = await anon.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { display_name: displayName || "مشارك" } },
    });
    if (error) {
      if (error.message.toLowerCase().includes("already")) throw new Error("EMAIL_EXISTS");
      throw new Error(error.message);
    }
    if (!data.user || !data.session) {
      throw new Error("EMAIL_CONFIRM_REQUIRED");
    }
    if (guestActorKey) {
      await supabaseRepo.mergeGuestIntoUser(guestActorKey, data.user.id);
    }
    const user = (await supabaseRepo.getUserByAccessToken(data.session.access_token))!;
    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  },

  async loginUser(
    email: string,
    password: string,
    guestActorKey?: string
  ): Promise<{ user: SessionUser; accessToken: string; refreshToken: string } | null> {
    const anon = createAnonSupabaseClient();
    const { data, error } = await anon.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.session || !data.user) return null;
    if (guestActorKey) {
      await supabaseRepo.mergeGuestIntoUser(guestActorKey, data.user.id);
    }
    const user = await supabaseRepo.getUserByAccessToken(data.session.access_token);
    if (!user) return null;
    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
    };
  },

  async mergeGuestIntoUser(guestActorKey: string, userId: string): Promise<void> {
    const supabase = getAdminClient();
    const userActorKey = `user:${userId}`;
    if (!guestActorKey || guestActorKey === userActorKey) return;

    const { data: guestProg } = await supabase
      .from("reading_progress")
      .select("*")
      .eq("actor_key", guestActorKey)
      .maybeSingle();
    const { data: userProg } = await supabase
      .from("reading_progress")
      .select("*")
      .eq("actor_key", userActorKey)
      .maybeSingle();

    if (
      guestProg &&
      (!userProg || String(guestProg.updated_at) > String(userProg.updated_at))
    ) {
      await supabase.from("reading_progress").upsert({
        actor_key: userActorKey,
        user_id: userId,
        surah_number: guestProg.surah_number,
        ayah_number: guestProg.ayah_number,
        page_number: guestProg.page_number,
        juz_number: guestProg.juz_number,
        updated_at: guestProg.updated_at,
      });
    }

    const { data: guestBookmarks } = await supabase
      .from("quran_bookmarks")
      .select("*")
      .eq("actor_key", guestActorKey);
    if (guestBookmarks && guestBookmarks.length > 0) {
      await supabase.from("quran_bookmarks").upsert(
        guestBookmarks.map((b) => ({
          actor_key: userActorKey,
          user_id: userId,
          surah_number: b.surah_number,
          ayah_number: b.ayah_number,
          page_number: b.page_number,
          juz_number: b.juz_number,
          note: b.note,
          created_at: b.created_at,
        })),
        { onConflict: "actor_key,surah_number,ayah_number", ignoreDuplicates: true }
      );
    }

    await supabase
      .from("reading_sessions")
      .update({ actor_key: userActorKey, user_id: userId })
      .eq("actor_key", guestActorKey);
    await supabase
      .from("khatma_juz")
      .update({ owner_key: userActorKey, user_id: userId })
      .eq("owner_key", guestActorKey);
    await supabase
      .from("push_subscriptions")
      .update({ actor_key: userActorKey, user_id: userId })
      .eq("actor_key", guestActorKey);
  },

  async updateUserPreferences(
    userId: string,
    preferredTime: string,
    notificationsEnabled: boolean
  ): Promise<void> {
    const supabase = getAdminClient();
    await supabase
      .from("profiles")
      .update({
        preferred_reminder_time: preferredTime,
        notifications_enabled: notificationsEnabled,
      })
      .eq("id", userId);
  },

  async listDuas(opts: {
    category?: DuaCategory;
    includeInactive?: boolean;
    actorKey?: string;
    today?: string;
  }): Promise<DuaItem[]> {
    const supabase = getAdminClient();
    const today = opts.today || getTodayDateString(DEFAULT_TIMEZONE);
    let q = supabase.from("daily_duas").select("*").order("category").order("sort_order");
    if (!opts.includeInactive) q = q.eq("active", true);
    if (opts.category) q = q.eq("category", opts.category);
    const { data: duas } = await q;

    const { data: prayers } = await supabase.from("dua_prayers").select("dua_id, actor_key, prayed_date");
    const countMap = new Map<string, number>();
    const prayedTodaySet = new Set<string>();
    for (const p of prayers ?? []) {
      const id = String(p.dua_id);
      countMap.set(id, (countMap.get(id) ?? 0) + 1);
      if (opts.actorKey && p.actor_key === opts.actorKey && p.prayed_date === today) {
        prayedTodaySet.add(id);
      }
    }

    return (duas ?? []).map((r) => ({
      id: String(r.id),
      category: r.category as DuaCategory,
      source_type: r.source_type as DuaSourceType,
      title: r.title ? String(r.title) : null,
      text_ar: String(r.text_ar),
      reference: String(r.reference),
      is_daily_eligible: Boolean(r.is_daily_eligible),
      scheduled_date: r.scheduled_date ? String(r.scheduled_date) : null,
      sort_order: Number(r.sort_order ?? 0),
      active: Boolean(r.active),
      prayers_count: countMap.get(String(r.id)) ?? 0,
      prayed_today: prayedTodaySet.has(String(r.id)),
      created_at: String(r.created_at),
    }));
  },

  async getDailyDuaAndPrevious(actorKey?: string): Promise<{
    todayDua: DuaItem | null;
    previousDuas: DuaItem[];
    todayDate: string;
  }> {
    const settings = await supabaseRepo.getSettings();
    const today = getTodayDateString(settings.timezone);
    const all = await supabaseRepo.listDuas({ actorKey, today });
    const eligible = all.filter((d) => d.is_daily_eligible);
    if (eligible.length === 0) return { todayDua: null, previousDuas: [], todayDate: today };

    const scheduled = all.find((d) => d.scheduled_date === today);
    const idx = dayIndexFromDate(today);
    const todayDua = scheduled || eligible[idx % eligible.length];

    const prev: DuaItem[] = [];
    const seen = new Set<string>([todayDua.id]);
    for (let offset = 1; offset <= 7; offset += 1) {
      const candidate = eligible[(idx - offset + eligible.length * 100) % eligible.length];
      if (!seen.has(candidate.id)) {
        seen.add(candidate.id);
        prev.push(candidate);
      }
    }
    return { todayDua, previousDuas: prev, todayDate: today };
  },

  async recordDuaPrayer(
    duaId: string,
    actorKey: string,
    userId: string | null
  ): Promise<{ alreadyPrayed: boolean; prayersCount: number }> {
    const supabase = getAdminClient();
    const settings = await supabaseRepo.getSettings();
    const dateStr = getTodayDateString(settings.timezone);

    const { error } = await supabase.from("dua_prayers").insert({
      dua_id: duaId,
      actor_key: actorKey,
      user_id: userId,
      prayed_date: dateStr,
    });

    const alreadyPrayed = Boolean(error && error.code === "23505");
    if (error && !alreadyPrayed) throw error;

    const { count } = await supabase
      .from("dua_prayers")
      .select("*", { count: "exact", head: true })
      .eq("dua_id", duaId);
    return { alreadyPrayed, prayersCount: count ?? 0 };
  },

  async getDailyMessage(): Promise<DailyMessage | null> {
    const supabase = getAdminClient();
    const settings = await supabaseRepo.getSettings();
    const today = getTodayDateString(settings.timezone);
    const { data } = await supabase
      .from("daily_messages")
      .select("*")
      .eq("active", true)
      .order("sort_order");
    const rows = data ?? [];
    if (rows.length === 0) return null;
    const picked =
      rows.find((r) => r.scheduled_date === today) ||
      rows[dayIndexFromDate(today) % rows.length];
    return {
      id: String(picked.id),
      text_ar: String(picked.text_ar),
      subtitle_ar: picked.subtitle_ar ? String(picked.subtitle_ar) : null,
      scheduled_date: picked.scheduled_date ? String(picked.scheduled_date) : null,
      sort_order: Number(picked.sort_order ?? 0),
      active: Boolean(picked.active),
      created_at: String(picked.created_at),
    };
  },

  async getReadingProgress(actorKey: string): Promise<ReadingProgress | null> {
    const supabase = getAdminClient();
    const { data } = await supabase
      .from("reading_progress")
      .select("*")
      .eq("actor_key", actorKey)
      .maybeSingle();
    if (!data) return null;
    return {
      surah_number: Number(data.surah_number),
      ayah_number: Number(data.ayah_number),
      page_number: Number(data.page_number),
      juz_number: Number(data.juz_number),
      updated_at: String(data.updated_at),
    };
  },

  async saveReadingProgress(
    actorKey: string,
    userId: string | null,
    input: Omit<ReadingProgress, "updated_at">
  ): Promise<ReadingProgress> {
    const supabase = getAdminClient();
    const now = new Date().toISOString();
    await supabase.from("reading_progress").upsert({
      actor_key: actorKey,
      user_id: userId,
      ...input,
      updated_at: now,
    });
    return { ...input, updated_at: now };
  },

  async listBookmarks(actorKey: string): Promise<QuranBookmark[]> {
    const supabase = getAdminClient();
    const { data } = await supabase
      .from("quran_bookmarks")
      .select("*")
      .eq("actor_key", actorKey)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      surah_number: Number(r.surah_number),
      ayah_number: Number(r.ayah_number),
      page_number: Number(r.page_number),
      juz_number: Number(r.juz_number),
      note: r.note ? String(r.note) : null,
      created_at: String(r.created_at),
    }));
  },

  async toggleBookmark(
    actorKey: string,
    userId: string | null,
    input: {
      surah_number: number;
      ayah_number: number;
      page_number: number;
      juz_number: number;
      note?: string | null;
    }
  ): Promise<{ bookmarked: boolean; bookmarks: QuranBookmark[] }> {
    const supabase = getAdminClient();
    const { data: existing } = await supabase
      .from("quran_bookmarks")
      .select("id")
      .eq("actor_key", actorKey)
      .eq("surah_number", input.surah_number)
      .eq("ayah_number", input.ayah_number)
      .maybeSingle();

    if (existing) {
      await supabase.from("quran_bookmarks").delete().eq("id", existing.id);
      return { bookmarked: false, bookmarks: await supabaseRepo.listBookmarks(actorKey) };
    }

    await supabase.from("quran_bookmarks").insert({
      actor_key: actorKey,
      user_id: userId,
      surah_number: input.surah_number,
      ayah_number: input.ayah_number,
      page_number: input.page_number,
      juz_number: input.juz_number,
      note: input.note || null,
    });
    return { bookmarked: true, bookmarks: await supabaseRepo.listBookmarks(actorKey) };
  },

  async deleteBookmark(actorKey: string, bookmarkId: string): Promise<boolean> {
    const supabase = getAdminClient();
    const { error } = await supabase
      .from("quran_bookmarks")
      .delete()
      .eq("id", bookmarkId)
      .eq("actor_key", actorKey);
    return !error;
  },

  async recordReadingSession(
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
  ): Promise<{ created: boolean; session: ReadingSession | null }> {
    const supabase = getAdminClient();
    const settings = await supabaseRepo.getSettings();
    const sessionDate = getTodayDateString(settings.timezone);
    const { data, error } = await supabase
      .from("reading_sessions")
      .insert({
        actor_key: actorKey,
        user_id: userId,
        surah_number: input.surah_number,
        start_ayah: input.start_ayah,
        end_ayah: Math.max(input.start_ayah, input.end_ayah),
        pages_count: input.pages_count,
        juz_number: input.juz_number ?? null,
        duration_seconds: input.duration_seconds,
        session_date: sessionDate,
        dedup_key: input.dedup_key || null,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") return { created: false, session: null };
      throw error;
    }
    return {
      created: true,
      session: {
        id: String(data.id),
        surah_number: Number(data.surah_number),
        start_ayah: Number(data.start_ayah),
        end_ayah: Number(data.end_ayah),
        pages_count: Number(data.pages_count),
        juz_number: data.juz_number ? Number(data.juz_number) : null,
        duration_seconds: Number(data.duration_seconds),
        session_date: String(data.session_date),
        created_at: String(data.created_at),
      },
    };
  },

  async getCommunityStats(): Promise<CommunityStats> {
    const supabase = getAdminClient();
    const { data, error } = await supabase.rpc("get_community_stats");
    if (!error && data) {
      return {
        participants_count: Number(data.participants_count ?? 0),
        reading_sessions_count: Number(data.reading_sessions_count ?? 0),
        completed_juz_count: Number(data.completed_juz_count ?? 0),
        completed_khatmas_count: Number(data.completed_khatmas_count ?? 0),
        dua_prayers_count: Number(data.dua_prayers_count ?? 0),
        active_khatma_number: Number(data.active_khatma_number ?? 1),
        active_khatma_completed_juz: Number(data.active_khatma_completed_juz ?? 0),
        active_khatma_reserved_juz: Number(data.active_khatma_reserved_juz ?? 0),
      };
    }
    return {
      participants_count: 0,
      reading_sessions_count: 0,
      completed_juz_count: 0,
      completed_khatmas_count: 0,
      dua_prayers_count: 0,
      active_khatma_number: 1,
      active_khatma_completed_juz: 0,
      active_khatma_reserved_juz: 0,
    };
  },

  async getPersonalAchievements(actorKey: string): Promise<PersonalAchievements> {
    const supabase = getAdminClient();
    const settings = await supabaseRepo.getSettings();
    const today = getTodayDateString(settings.timezone);

    const { data: sessions } = await supabase
      .from("reading_sessions")
      .select("*")
      .eq("actor_key", actorKey)
      .order("created_at", { ascending: false });
    const rows = sessions ?? [];
    const pagesRead = rows.reduce((sum, r) => sum + Number(r.pages_count ?? 0), 0);

    const { count: completedJuz } = await supabase
      .from("khatma_juz")
      .select("*", { count: "exact", head: true })
      .eq("owner_key", actorKey)
      .eq("status", "completed");

    const { count: prayers } = await supabase
      .from("dua_prayers")
      .select("*", { count: "exact", head: true })
      .eq("actor_key", actorKey);

    return {
      sessions_count: rows.length,
      pages_read_count: pagesRead,
      completed_juz_count: completedJuz ?? 0,
      streak_days: calculateStreakDays(
        rows.map((r) => String(r.session_date)),
        today
      ),
      prayers_count: prayers ?? 0,
      progress: await supabaseRepo.getReadingProgress(actorKey),
      bookmarks: await supabaseRepo.listBookmarks(actorKey),
      recent_sessions: rows.slice(0, 15).map((r) => ({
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

  async getKhatmaOverview(actorKey?: string): Promise<{
    activeKhatma: KhatmaRecord | null;
    archivedKhatmas: KhatmaRecord[];
  }> {
    const supabase = getAdminClient();
    let { data: khatmas } = await supabase
      .from("khatmas")
      .select("*")
      .order("khatma_number", { ascending: false });

    if (!khatmas || khatmas.length === 0) {
      const created = await supabaseRepo.createNewActiveKhatma();
      return { activeKhatma: created, archivedKhatmas: [] };
    }

    const activeRow = khatmas.find((k) => k.status === "active");
    if (activeRow) {
      await ensureKhatmaJuzRows(supabase, String(activeRow.id));
    }

    const buildRecord = async (k: Record<string, unknown>, includeJuz: boolean): Promise<KhatmaRecord> => {
      const id = String(k.id);
      const { data: juzRows } = await supabase
        .from("khatma_juz")
        .select("*")
        .eq("khatma_id", id)
        .order("juz_number");
      const juz: KhatmaJuzRecord[] = (juzRows ?? []).map((j) => ({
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

    const activeKhatma = activeRow ? await buildRecord(activeRow, true) : null;
    const archivedKhatmas: KhatmaRecord[] = [];
    for (const k of khatmas.filter((x) => x.status === "completed")) {
      archivedKhatmas.push(await buildRecord(k, false));
    }
    return { activeKhatma, archivedKhatmas };
  },

  async performKhatmaAction(opts: {
    khatmaId: string;
    juzNumber: number;
    action: "reserve" | "release" | "complete";
    actorKey: string;
    userId: string | null;
    readerName?: string;
    isAdmin?: boolean;
  }): Promise<{ completedKhatma: boolean; newKhatmaCreated: boolean }> {
    const supabase = getAdminClient();
    const now = new Date().toISOString();
    const cleanName = (opts.readerName || "").trim() || "مشارك";

    const { data: khatma } = await supabase
      .from("khatmas")
      .select("*")
      .eq("id", opts.khatmaId)
      .maybeSingle();
    if (!khatma) throw new Error("KHATMA_NOT_FOUND");
    if (khatma.status !== "active" && !opts.isAdmin) throw new Error("KHATMA_ALREADY_COMPLETED");

    await ensureKhatmaJuzRows(supabase, opts.khatmaId);
    const { data: juz } = await supabase
      .from("khatma_juz")
      .select("*")
      .eq("khatma_id", opts.khatmaId)
      .eq("juz_number", opts.juzNumber)
      .maybeSingle();
    if (!juz) throw new Error("JUZ_NOT_FOUND");

    if (opts.action === "reserve") {
      if (juz.status !== "available") {
        throw new Error(
          juz.status === "completed" ? "JUZ_ALREADY_COMPLETED" : "JUZ_ALREADY_RESERVED"
        );
      }
      const { data: updated } = await supabase
        .from("khatma_juz")
        .update({
          status: "reserved",
          reader_name: cleanName,
          owner_key: opts.actorKey,
          user_id: opts.userId,
          reserved_at: now,
        })
        .eq("id", juz.id)
        .eq("status", "available")
        .select("id");
      if (!updated || updated.length === 0) throw new Error("JUZ_ALREADY_RESERVED");
    } else if (opts.action === "release") {
      if (juz.status === "available") return { completedKhatma: false, newKhatmaCreated: false };
      if (juz.status === "completed" && !opts.isAdmin) throw new Error("JUZ_ALREADY_COMPLETED");
      if (juz.owner_key !== opts.actorKey && !opts.isAdmin) throw new Error("NOT_OWNER");
      await supabase
        .from("khatma_juz")
        .update({
          status: "available",
          reader_name: "مشارك",
          owner_key: null,
          user_id: null,
          reserved_at: null,
          completed_at: null,
        })
        .eq("id", juz.id);
    } else if (opts.action === "complete") {
      if (juz.status === "completed") throw new Error("JUZ_ALREADY_COMPLETED");
      if (juz.status === "reserved" && juz.owner_key !== opts.actorKey && !opts.isAdmin) {
        throw new Error("JUZ_RESERVED_BY_OTHER");
      }
      const finalName =
        juz.status === "reserved" && juz.reader_name && !opts.readerName
          ? String(juz.reader_name)
          : cleanName;

      const { data: updated } = await supabase
        .from("khatma_juz")
        .update({
          status: "completed",
          reader_name: finalName,
          owner_key: opts.actorKey,
          user_id: opts.userId,
          reserved_at: juz.reserved_at || now,
          completed_at: now,
        })
        .eq("id", juz.id)
        .neq("status", "completed")
        .select("id");
      if (!updated || updated.length === 0) throw new Error("JUZ_ALREADY_COMPLETED");
    }

    let completedKhatma = false;
    let newKhatmaCreated = false;
    if (opts.action === "complete" && khatma.status === "active") {
      const { count } = await supabase
        .from("khatma_juz")
        .select("*", { count: "exact", head: true })
        .eq("khatma_id", opts.khatmaId)
        .eq("status", "completed");

      if (count === 30) {
        completedKhatma = true;
        await supabase
          .from("khatmas")
          .update({ status: "completed", completed_at: now })
          .eq("id", opts.khatmaId);
        const settings = await supabaseRepo.getSettings();
        if (settings.auto_create_next_khatma) {
          await supabaseRepo.createNewActiveKhatma();
          newKhatmaCreated = true;
        }
      }
    }
    return { completedKhatma, newKhatmaCreated };
  },

  async createNewActiveKhatma(): Promise<KhatmaRecord> {
    const supabase = getAdminClient();
    const { data: last } = await supabase
      .from("khatmas")
      .select("khatma_number")
      .order("khatma_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextNum = Number(last?.khatma_number ?? 0) + 1;
    const { data: created, error } = await supabase
      .from("khatmas")
      .insert({ khatma_number: nextNum, title: khatmaTitleAr(nextNum), status: "active" })
      .select("*")
      .single();
    if (error || !created) throw error || new Error("Failed to create khatma");
    await ensureKhatmaJuzRows(supabase, String(created.id));
    const overview = await supabaseRepo.getKhatmaOverview();
    return overview.activeKhatma!;
  },

  async upsertPushSubscription(input: {
    actorKey: string;
    userId: string | null;
    endpoint: string;
    p256dh: string;
    auth: string;
    preferredTime: string;
    timezone: string;
  }): Promise<NotificationSubscriptionRecord> {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          actor_key: input.actorKey,
          user_id: input.userId,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          preferred_time: input.preferredTime,
          timezone: input.timezone,
          enabled: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" }
      )
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Failed to save push subscription");

    if (input.userId) {
      await supabaseRepo.updateUserPreferences(input.userId, input.preferredTime, true);
    }

    return {
      id: String(data.id),
      endpoint: String(data.endpoint),
      preferred_time: String(data.preferred_time),
      timezone: String(data.timezone),
      enabled: Boolean(data.enabled),
      last_sent_date: data.last_sent_date ? String(data.last_sent_date) : null,
      created_at: String(data.created_at),
    };
  },

  async disablePushSubscription(endpoint: string, actorKey?: string): Promise<boolean> {
    const supabase = getAdminClient();
    let q = supabase
      .from("push_subscriptions")
      .update({ enabled: false, updated_at: new Date().toISOString() })
      .eq("endpoint", endpoint);
    if (actorKey) q = q.eq("actor_key", actorKey);
    const { error } = await q;
    return !error;
  },

  async getActivePushSubscriptions(actorKey?: string): Promise<
    (NotificationSubscriptionRecord & { p256dh: string; auth: string; actor_key: string })[]
  > {
    const supabase = getAdminClient();
    let q = supabase.from("push_subscriptions").select("*").eq("enabled", true);
    if (actorKey) q = q.eq("actor_key", actorKey);
    const { data } = await q;
    return (data ?? []).map((r) => ({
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

  async markPushSent(id: string, dateStr: string): Promise<void> {
    const supabase = getAdminClient();
    await supabase
      .from("push_subscriptions")
      .update({ last_sent_date: dateStr, updated_at: new Date().toISOString() })
      .eq("id", id);
  },

  async logNotification(input: {
    subscriptionId: string | null;
    title: string;
    body: string;
    status: "sent" | "failed" | "expired";
    error?: string;
  }): Promise<void> {
    const supabase = getAdminClient();
    await supabase.from("notification_logs").insert({
      subscription_id: input.subscriptionId,
      title_ar: input.title,
      body_ar: input.body,
      status: input.status,
      error_message: input.error || null,
    });
  },

  async listNotificationTemplates(includeInactive = false): Promise<NotificationTemplate[]> {
    const supabase = getAdminClient();
    let q = supabase.from("notification_templates").select("*").order("sort_order");
    if (!includeInactive) q = q.eq("active", true);
    const { data } = await q;
    return (data ?? []).map((r) => ({
      id: String(r.id),
      title_ar: String(r.title_ar),
      body_ar: String(r.body_ar),
      target_url: String(r.target_url),
      sort_order: Number(r.sort_order ?? 0),
      active: Boolean(r.active),
      created_at: String(r.created_at),
    }));
  },

  async createFeedback(input: {
    actorKey?: string | null;
    userId?: string | null;
    category: "content" | "bug" | "suggestion" | "other";
    message: string;
    pageUrl?: string | null;
    contactEmail?: string | null;
  }): Promise<FeedbackReport> {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from("feedback_reports")
      .insert({
        actor_key: input.actorKey || null,
        user_id: input.userId || null,
        category: input.category,
        message: input.message,
        page_url: input.pageUrl || null,
        contact_email: input.contactEmail || null,
        status: "open",
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Failed to save report");
    return {
      id: String(data.id),
      category: data.category as FeedbackReport["category"],
      message: String(data.message),
      page_url: data.page_url ? String(data.page_url) : null,
      contact_email: data.contact_email ? String(data.contact_email) : null,
      status: data.status as FeedbackReport["status"],
      created_at: String(data.created_at),
    };
  },

  async saveDua(input: {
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
  }): Promise<DuaItem> {
    const supabase = getAdminClient();
    const id = input.id || `dua-${crypto.randomUUID().slice(0, 8)}`;
    const { data, error } = await supabase
      .from("daily_duas")
      .upsert({
        id,
        category: input.category,
        source_type: input.source_type,
        title: input.title || null,
        text_ar: input.text_ar,
        reference: input.reference,
        is_daily_eligible: input.is_daily_eligible,
        scheduled_date: input.scheduled_date || null,
        sort_order: input.sort_order,
        active: input.active,
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Failed to save dua");
    return {
      id: String(data.id),
      category: data.category as DuaCategory,
      source_type: data.source_type as DuaSourceType,
      title: data.title ? String(data.title) : null,
      text_ar: String(data.text_ar),
      reference: String(data.reference),
      is_daily_eligible: Boolean(data.is_daily_eligible),
      scheduled_date: data.scheduled_date ? String(data.scheduled_date) : null,
      sort_order: Number(data.sort_order),
      active: Boolean(data.active),
      prayers_count: 0,
      created_at: String(data.created_at),
    };
  },

  async deleteDua(id: string): Promise<void> {
    await getAdminClient().from("daily_duas").delete().eq("id", id);
  },

  async saveMessage(input: {
    id?: string;
    text_ar: string;
    subtitle_ar?: string | null;
    scheduled_date?: string | null;
    sort_order: number;
    active: boolean;
  }): Promise<DailyMessage> {
    const supabase = getAdminClient();
    const id = input.id || `msg-${crypto.randomUUID().slice(0, 8)}`;
    const { data, error } = await supabase
      .from("daily_messages")
      .upsert({
        id,
        text_ar: input.text_ar,
        subtitle_ar: input.subtitle_ar || null,
        scheduled_date: input.scheduled_date || null,
        sort_order: input.sort_order,
        active: input.active,
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Failed to save message");
    return {
      id: String(data.id),
      text_ar: String(data.text_ar),
      subtitle_ar: data.subtitle_ar ? String(data.subtitle_ar) : null,
      scheduled_date: data.scheduled_date ? String(data.scheduled_date) : null,
      sort_order: Number(data.sort_order),
      active: Boolean(data.active),
      created_at: String(data.created_at),
    };
  },

  async deleteMessage(id: string): Promise<void> {
    await getAdminClient().from("daily_messages").delete().eq("id", id);
  },

  async saveTemplate(input: {
    id?: string;
    title_ar: string;
    body_ar: string;
    target_url: string;
    sort_order: number;
    active: boolean;
  }): Promise<NotificationTemplate> {
    const supabase = getAdminClient();
    const id = input.id || `notif-${crypto.randomUUID().slice(0, 8)}`;
    const { data, error } = await supabase
      .from("notification_templates")
      .upsert({
        id,
        title_ar: input.title_ar,
        body_ar: input.body_ar,
        target_url: input.target_url,
        sort_order: input.sort_order,
        active: input.active,
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Failed to save template");
    return {
      id: String(data.id),
      title_ar: String(data.title_ar),
      body_ar: String(data.body_ar),
      target_url: String(data.target_url),
      sort_order: Number(data.sort_order),
      active: Boolean(data.active),
      created_at: String(data.created_at),
    };
  },

  async deleteTemplate(id: string): Promise<void> {
    await getAdminClient().from("notification_templates").delete().eq("id", id);
  },

  async updateReportStatus(id: string, status: "open" | "reviewed" | "resolved"): Promise<void> {
    await getAdminClient().from("feedback_reports").update({ status }).eq("id", id);
  },

  async getAdminDashboardData(vapidConfigured: boolean): Promise<AdminDashboardData> {
    const supabase = getAdminClient();
    const [{ count: usersCount }, { count: subsCount }, { count: sentCount }, { count: failedCount }] =
      await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("push_subscriptions").select("*", { count: "exact", head: true }).eq("enabled", true),
        supabase.from("notification_logs").select("*", { count: "exact", head: true }).eq("status", "sent"),
        supabase.from("notification_logs").select("*", { count: "exact", head: true }).neq("status", "sent"),
      ]);

    const [{ data: msgs }, { data: logs }, { data: reports }, { data: sessions }] = await Promise.all([
      supabase.from("daily_messages").select("*").order("sort_order"),
      supabase.from("notification_logs").select("*").order("sent_at", { ascending: false }).limit(30),
      supabase.from("feedback_reports").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("reading_sessions").select("*").order("created_at", { ascending: false }).limit(30),
    ]);

    const khatmaOverview = await supabaseRepo.getKhatmaOverview();
    const allKhatmas: KhatmaRecord[] = [];
    if (khatmaOverview.activeKhatma) allKhatmas.push(khatmaOverview.activeKhatma);
    allKhatmas.push(...khatmaOverview.archivedKhatmas);

    return {
      backend: "supabase",
      vapidConfigured,
      stats: await supabaseRepo.getCommunityStats(),
      registeredUsersCount: usersCount ?? 0,
      activeSubscriptionsCount: subsCount ?? 0,
      sentNotificationsCount: sentCount ?? 0,
      failedNotificationsCount: failedCount ?? 0,
      duas: await supabaseRepo.listDuas({ includeInactive: true }),
      messages: (msgs ?? []).map((r) => ({
        id: String(r.id),
        text_ar: String(r.text_ar),
        subtitle_ar: r.subtitle_ar ? String(r.subtitle_ar) : null,
        scheduled_date: r.scheduled_date ? String(r.scheduled_date) : null,
        sort_order: Number(r.sort_order),
        active: Boolean(r.active),
        created_at: String(r.created_at),
      })),
      templates: await supabaseRepo.listNotificationTemplates(true),
      khatmas: allKhatmas,
      recentSessions: (sessions ?? []).map((r) => ({
        id: String(r.id),
        surah_number: Number(r.surah_number),
        start_ayah: Number(r.start_ayah),
        end_ayah: Number(r.end_ayah),
        pages_count: Number(r.pages_count),
        juz_number: r.juz_number ? Number(r.juz_number) : null,
        duration_seconds: Number(r.duration_seconds),
        session_date: String(r.session_date),
        created_at: String(r.created_at),
        reader_label: r.user_id ? "مشارك مسجل" : "زائر",
      })),
      recentLogs: (logs ?? []).map((r) => ({
        id: String(r.id),
        subscription_id: r.subscription_id ? String(r.subscription_id) : null,
        title_ar: String(r.title_ar),
        body_ar: String(r.body_ar),
        status: r.status as NotificationLogRecord["status"],
        error_message: r.error_message ? String(r.error_message) : null,
        sent_at: String(r.sent_at),
      })),
      reports: (reports ?? []).map((r) => ({
        id: String(r.id),
        category: r.category as FeedbackReport["category"],
        message: String(r.message),
        page_url: r.page_url ? String(r.page_url) : null,
        contact_email: r.contact_email ? String(r.contact_email) : null,
        status: r.status as FeedbackReport["status"],
        created_at: String(r.created_at),
      })),
      settings: await supabaseRepo.getSettings(),
    };
  },
};
