export type DuaCategory =
  | "deceased"
  | "forgiveness"
  | "adhkar"
  | "quranic"
  | "sunnah";

export type DuaSourceType = "quran" | "hadith" | "dua";

export interface DuaItem {
  id: string;
  category: DuaCategory;
  source_type: DuaSourceType;
  title: string | null;
  text_ar: string;
  reference: string;
  is_daily_eligible: boolean;
  scheduled_date: string | null;
  sort_order: number;
  active: boolean;
  prayers_count: number;
  prayed_today?: boolean;
  created_at: string;
}

export interface DailyMessage {
  id: string;
  text_ar: string;
  subtitle_ar: string | null;
  scheduled_date: string | null;
  sort_order: number;
  active: boolean;
  created_at: string;
}

export interface NotificationTemplate {
  id: string;
  title_ar: string;
  body_ar: string;
  target_url: string;
  sort_order: number;
  active: boolean;
  created_at: string;
}

export interface AppSettings {
  welcome_title: string;
  welcome_body: string;
  dedication_text: string;
  slogan_text: string;
  default_reminder_time: string;
  timezone: string;
  auto_create_next_khatma: boolean;
  announcement_text: string;
}

export interface ReadingProgress {
  surah_number: number;
  ayah_number: number;
  page_number: number;
  juz_number: number;
  updated_at: string;
}

export interface QuranBookmark {
  id: string;
  surah_number: number;
  ayah_number: number;
  page_number: number;
  juz_number: number;
  note: string | null;
  created_at: string;
}

export interface ReadingSession {
  id: string;
  surah_number: number;
  start_ayah: number;
  end_ayah: number;
  pages_count: number;
  juz_number: number | null;
  duration_seconds: number;
  session_date: string;
  created_at: string;
}

export type JuzStatus = "available" | "reserved" | "completed";

export interface KhatmaJuzRecord {
  id: string;
  khatma_id: string;
  juz_number: number;
  status: JuzStatus;
  reader_name: string;
  owner_id: string | null;
  owner_is_self?: boolean;
  reserved_at: string | null;
  completed_at: string | null;
}

export interface KhatmaRecord {
  id: string;
  khatma_number: number;
  title: string;
  status: "active" | "completed";
  completed_juz_count: number;
  reserved_juz_count: number;
  created_at: string;
  completed_at: string | null;
  juz?: KhatmaJuzRecord[];
}

export interface CommunityStats {
  participants_count: number;
  reading_sessions_count: number;
  completed_juz_count: number;
  completed_khatmas_count: number;
  dua_prayers_count: number;
  active_khatma_number: number;
  active_khatma_completed_juz: number;
  active_khatma_reserved_juz: number;
}

export interface PersonalAchievements {
  sessions_count: number;
  pages_read_count: number;
  completed_juz_count: number;
  streak_days: number;
  prayers_count: number;
  progress: ReadingProgress | null;
  bookmarks: QuranBookmark[];
  recent_sessions: ReadingSession[];
}

export interface SessionUser {
  id: string;
  email: string;
  display_name: string;
  role: "user" | "admin";
  preferred_reminder_time: string;
  notifications_enabled: boolean;
}

export interface FeedbackReport {
  id: string;
  category: "content" | "bug" | "suggestion" | "other";
  message: string;
  page_url: string | null;
  contact_email: string | null;
  status: "open" | "reviewed" | "resolved";
  created_at: string;
}

export interface NotificationSubscriptionRecord {
  id: string;
  endpoint: string;
  preferred_time: string;
  timezone: string;
  enabled: boolean;
  last_sent_date: string | null;
  created_at: string;
}

export interface NotificationLogRecord {
  id: string;
  subscription_id: string | null;
  title_ar: string;
  body_ar: string;
  status: "sent" | "failed" | "expired";
  error_message: string | null;
  sent_at: string;
}

export interface QuranSurahMeta {
  number: number;
  name: string;
  englishName: string;
  revelationType: "مكية" | "مدنية";
  ayahCount: number;
  startPage: number;
  endPage: number;
  startJuz: number;
}

export interface QuranJuzMeta {
  number: number;
  startSurah: number;
  startSurahName: string;
  startAyah: number;
  startPage: number;
}

export interface QuranPageMeta {
  page: number;
  surah: number;
  surahName: string;
  ayah: number;
  juz: number;
}

export interface QuranMeta {
  source: string;
  edition: {
    identifier: string;
    name: string;
    type: string;
  };
  totalSurahs: number;
  totalAyahs: number;
  totalJuz: number;
  totalPages: number;
  surahs: QuranSurahMeta[];
  juz: QuranJuzMeta[];
  pages: QuranPageMeta[];
}

export interface QuranAyah {
  n: number;
  t: string;
  p: number;
  j: number;
  sajda: boolean;
}

export interface QuranSurahFull {
  number: number;
  name: string;
  englishName: string;
  revelationType: "مكية" | "مدنية";
  ayahs: QuranAyah[];
}

export interface QuranFullData {
  source: string;
  edition: {
    identifier: string;
    name: string;
    type: string;
  };
  surahs: QuranSurahFull[];
}

export interface AdminDashboardData {
  backend: "supabase" | "sqlite";
  vapidConfigured: boolean;
  stats: CommunityStats;
  registeredUsersCount: number;
  activeSubscriptionsCount: number;
  sentNotificationsCount: number;
  failedNotificationsCount: number;
  duas: DuaItem[];
  messages: DailyMessage[];
  templates: NotificationTemplate[];
  khatmas: KhatmaRecord[];
  recentSessions: (ReadingSession & { reader_label: string })[];
  recentLogs: NotificationLogRecord[];
  reports: FeedbackReport[];
  settings: AppSettings;
}
