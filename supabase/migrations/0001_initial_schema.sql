-- =============================================================================
-- ماما حليمة | صدقة جارية — Supabase PostgreSQL Schema & Row Level Security
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. User profiles (mirrors auth.users with role-based access control)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null default 'مشارك',
  role text not null default 'user' check (role in ('user', 'admin')),
  preferred_reminder_time text not null default '21:00',
  notifications_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Application settings (singleton row id = 1)
create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  welcome_title text not null,
  welcome_body text not null,
  dedication_text text not null,
  slogan_text text not null,
  default_reminder_time text not null default '21:00',
  timezone text not null default 'Africa/Cairo',
  auto_create_next_khatma boolean not null default true,
  announcement_text text not null default '',
  updated_at timestamptz not null default now()
);

-- 3. Curated authentic Duas
create table if not exists public.daily_duas (
  id text primary key,
  category text not null check (category in ('deceased', 'forgiveness', 'adhkar', 'quranic', 'sunnah')),
  source_type text not null check (source_type in ('quran', 'hadith', 'dua')),
  title text,
  text_ar text not null,
  reference text not null,
  is_daily_eligible boolean not null default false,
  scheduled_date date,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Prayer participations ("آمين") with duplicate-per-day enforcement
create table if not exists public.dua_prayers (
  id uuid primary key default gen_random_uuid(),
  dua_id text not null references public.daily_duas (id) on delete cascade,
  actor_key text not null,
  user_id uuid references auth.users (id) on delete set null,
  prayed_date date not null,
  created_at timestamptz not null default now(),
  unique (dua_id, actor_key, prayed_date)
);

-- 5. Daily worship encouragement messages
create table if not exists public.daily_messages (
  id text primary key,
  text_ar text not null,
  subtitle_ar text,
  scheduled_date date,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Notification templates
create table if not exists public.notification_templates (
  id text primary key,
  title_ar text not null,
  body_ar text not null,
  target_url text not null default '/',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. Personal reading progress (supports both signed-in user_id and guest actor_key)
create table if not exists public.reading_progress (
  actor_key text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer not null check (ayah_number >= 1),
  page_number integer not null check (page_number between 1 and 604),
  juz_number integer not null check (juz_number between 1 and 30),
  updated_at timestamptz not null default now()
);

-- 8. Quran bookmarks
create table if not exists public.quran_bookmarks (
  id uuid primary key default gen_random_uuid(),
  actor_key text not null,
  user_id uuid references auth.users (id) on delete cascade,
  surah_number integer not null check (surah_number between 1 and 114),
  ayah_number integer not null check (ayah_number >= 1),
  page_number integer not null check (page_number between 1 and 604),
  juz_number integer not null check (juz_number between 1 and 30),
  note text,
  created_at timestamptz not null default now(),
  unique (actor_key, surah_number, ayah_number)
);

-- 9. Reading sessions (used for genuine community & personal counts)
create table if not exists public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  actor_key text not null,
  user_id uuid references auth.users (id) on delete set null,
  surah_number integer not null check (surah_number between 1 and 114),
  start_ayah integer not null check (start_ayah >= 1),
  end_ayah integer not null check (end_ayah >= start_ayah),
  pages_count integer not null default 1 check (pages_count between 1 and 604),
  juz_number integer check (juz_number between 1 and 30),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  session_date date not null,
  dedup_key text unique,
  created_at timestamptz not null default now()
);

-- 10. Collective Khatmas
create table if not exists public.khatmas (
  id uuid primary key default gen_random_uuid(),
  khatma_number integer not null unique,
  title text not null,
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 11. Collective Khatma Juz records (strict unique constraint per khatma & juz)
create table if not exists public.khatma_juz (
  id uuid primary key default gen_random_uuid(),
  khatma_id uuid not null references public.khatmas (id) on delete cascade,
  juz_number integer not null check (juz_number between 1 and 30),
  status text not null default 'available' check (status in ('available', 'reserved', 'completed')),
  reader_name text not null default 'مشارك',
  owner_key text,
  user_id uuid references auth.users (id) on delete set null,
  reserved_at timestamptz,
  completed_at timestamptz,
  unique (khatma_id, juz_number)
);

-- 12. Real Web Push subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  actor_key text not null,
  user_id uuid references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  preferred_time text not null default '21:00',
  timezone text not null default 'Africa/Cairo',
  enabled boolean not null default true,
  last_sent_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 13. Push delivery logs
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.push_subscriptions (id) on delete set null,
  title_ar text not null,
  body_ar text not null,
  status text not null check (status in ('sent', 'failed', 'expired')),
  error_message text,
  sent_at timestamptz not null default now()
);

-- 14. Feedback & error reports
create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  actor_key text,
  user_id uuid references auth.users (id) on delete set null,
  category text not null check (category in ('content', 'bug', 'suggestion', 'other')),
  message text not null,
  page_url text,
  contact_email text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_dua_prayers_dua on public.dua_prayers (dua_id);
create index if not exists idx_reading_sessions_actor on public.reading_sessions (actor_key, session_date desc);
create index if not exists idx_reading_sessions_date on public.reading_sessions (session_date desc);
create index if not exists idx_khatma_juz_status on public.khatma_juz (khatma_id, status);
create index if not exists idx_push_subs_active on public.push_subscriptions (enabled, last_sent_date);
create index if not exists idx_daily_duas_sched on public.daily_duas (scheduled_date, active);
create index if not exists idx_daily_messages_sched on public.daily_messages (scheduled_date, active);

-- Auto-create profile row when a new auth.users record signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'مشارك'),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper: check if current authenticated user is admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Enable Row Level Security on every table
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.daily_duas enable row level security;
alter table public.dua_prayers enable row level security;
alter table public.daily_messages enable row level security;
alter table public.notification_templates enable row level security;
alter table public.reading_progress enable row level security;
alter table public.quran_bookmarks enable row level security;
alter table public.reading_sessions enable row level security;
alter table public.khatmas enable row level security;
alter table public.khatma_juz enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_logs enable row level security;
alter table public.feedback_reports enable row level security;

-- Public read policies for non-personal curated content & collective Khatma state
create policy "Public read settings" on public.app_settings for select using (true);
create policy "Admin update settings" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read active duas" on public.daily_duas for select using (active = true or public.is_admin());
create policy "Admin manage duas" on public.daily_duas for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read active messages" on public.daily_messages for select using (active = true or public.is_admin());
create policy "Admin manage messages" on public.daily_messages for all using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage notification templates" on public.notification_templates for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read khatmas" on public.khatmas for select using (true);
create policy "Admin manage khatmas" on public.khatmas for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read khatma juz" on public.khatma_juz for select using (true);
create policy "Admin manage khatma juz" on public.khatma_juz for all using (public.is_admin()) with check (public.is_admin());

-- Strict personal data isolation via RLS (guest writes go exclusively through validated server API routes using service_role)
create policy "Users view own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create policy "Users manage own reading progress" on public.reading_progress for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Users manage own bookmarks" on public.quran_bookmarks for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Users read own reading sessions" on public.reading_sessions for select using (user_id = auth.uid() or public.is_admin());
create policy "Users insert own reading sessions" on public.reading_sessions for insert with check (user_id = auth.uid());

create policy "Admin view notification logs" on public.notification_logs for select using (public.is_admin());
create policy "Users manage own push subscriptions" on public.push_subscriptions for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

create policy "Users read own prayers" on public.dua_prayers for select using (user_id = auth.uid() or public.is_admin());
create policy "Anyone can submit feedback via server" on public.feedback_reports for insert with check (true);
create policy "Admin manage feedback" on public.feedback_reports for all using (public.is_admin()) with check (public.is_admin());

-- Real aggregate community stats RPC (zero fabricated counters)
create or replace function public.get_community_stats()
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_participants bigint;
  v_sessions bigint;
  v_completed_juz bigint;
  v_completed_khatmas bigint;
  v_prayers bigint;
  v_active_khatma_number integer;
  v_active_completed integer;
  v_active_reserved integer;
begin
  select count(distinct actor_key) into v_participants from (
    select actor_key from public.reading_sessions
    union
    select owner_key as actor_key from public.khatma_juz where owner_key is not null and status in ('reserved', 'completed')
    union
    select actor_key from public.dua_prayers
  ) participants;

  select count(*) into v_sessions from public.reading_sessions;
  select count(*) into v_completed_juz from public.khatma_juz where status = 'completed';
  select count(*) into v_completed_khatmas from public.khatmas where status = 'completed';
  select count(*) into v_prayers from public.dua_prayers;

  select k.khatma_number,
         count(j.id) filter (where j.status = 'completed'),
         count(j.id) filter (where j.status = 'reserved')
    into v_active_khatma_number, v_active_completed, v_active_reserved
  from public.khatmas k
  left join public.khatma_juz j on j.khatma_id = k.id
  where k.status = 'active'
  group by k.id, k.khatma_number
  order by k.khatma_number desc
  limit 1;

  return jsonb_build_object(
    'participants_count', coalesce(v_participants, 0),
    'reading_sessions_count', coalesce(v_sessions, 0),
    'completed_juz_count', coalesce(v_completed_juz, 0),
    'completed_khatmas_count', coalesce(v_completed_khatmas, 0),
    'dua_prayers_count', coalesce(v_prayers, 0),
    'active_khatma_number', coalesce(v_active_khatma_number, 1),
    'active_khatma_completed_juz', coalesce(v_active_completed, 0),
    'active_khatma_reserved_juz', coalesce(v_active_reserved, 0)
  );
end;
$$;
