"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Layers,
  Sparkles,
  Users,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DuaCard } from "@/components/DuaCard";
import { OrnamentDivider } from "@/components/OrnamentDivider";
import {
  APP_DEDICATION,
  formatNumberAr,
  toArabicDigits,
} from "@/lib/constants";
import { readLocalProgress } from "@/lib/browser-helpers";
import { loadQuranMeta } from "@/lib/quran-client";
import type {
  AppSettings,
  CommunityStats,
  DailyMessage,
  DuaItem,
  QuranMeta,
  ReadingProgress,
} from "@/lib/types";

interface HomePayload {
  settings: AppSettings;
  todayDua: DuaItem | null;
  previousDuas: DuaItem[];
  todayDate: string;
  dailyMessage: DailyMessage | null;
  stats: CommunityStats;
  progress: ReadingProgress | null;
}

export default function HomePage() {
  const { showToast, openNotificationModal } = useAppContext();
  const [data, setData] = useState<HomePayload | null>(null);
  const [quranMeta, setQuranMeta] = useState<QuranMeta | null>(null);
  const [effectiveProgress, setEffectiveProgress] = useState<ReadingProgress | null>(null);
  const [showPrevDuas, setShowPrevDuas] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/home", { cache: "no-store" }).then((r) => {
        if (!r.ok) throw new Error("تعذّر تحميل بيانات الصفحة الرئيسية");
        return r.json() as Promise<HomePayload>;
      }),
      loadQuranMeta().catch(() => null),
    ])
      .then(([home, meta]) => {
        if (!active) return;
        setData(home);
        setQuranMeta(meta);

        // Pick whichever saved progress is newer between server DB and local offline backup
        const local = readLocalProgress();
        const server = home.progress;
        if (local && server) {
          setEffectiveProgress(
            local.updated_at > server.updated_at ? local : server
          );
        } else {
          setEffectiveProgress(server || local || null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDuaPrayed = (_duaId: string, _count: number, alreadyPrayed: boolean) => {
    if (alreadyPrayed) return;
    // Refresh genuine community counts from server
    fetch("/api/stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.stats) {
          setData((prev) => (prev ? { ...prev, stats: res.stats } : prev));
        }
      })
      .catch(() => undefined);
  };

  const progressSurahName = effectiveProgress
    ? quranMeta?.surahs.find((s) => s.number === effectiveProgress.surah_number)?.name ||
      `سورة رقم ${toArabicDigits(effectiveProgress.surah_number)}`
    : null;

  if (loading) {
    return (
      <div className="space-y-5 py-2" aria-busy="true">
        <div className="h-44 animate-pulse rounded-3xl bg-[#EAE3D5]/70" />
        <div className="h-64 animate-pulse rounded-3xl bg-[#173D32]/15" />
        <div className="h-28 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="surface-paper rounded-3xl p-8 text-center">
        <p className="text-base font-semibold text-[#173D32]">تعذّر تحميل المحتوى حاليًا</p>
        <p className="mt-2 text-sm text-[#5C6660]">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-xl bg-[#173D32] px-5 py-2.5 text-sm font-medium text-[#F8F6EF]"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { settings, todayDua, previousDuas, dailyMessage, stats } = data;
  const khatmaPercent = Math.round((stats.active_khatma_completed_juz / 30) * 100);

  return (
    <div className="space-y-6 animate-soft-enter">
      {/* Optional Admin Announcement */}
      {settings.announcement_text && (
        <div className="rounded-2xl border border-[#C5A66A]/45 bg-[#EAE3D5]/70 px-4 py-3 text-center text-xs font-medium leading-relaxed text-[#173D32]">
          {settings.announcement_text}
        </div>
      )}

      {/* B. Welcome Section */}
      <section className="px-2 pb-2 pt-1 text-center sm:px-6 sm:pt-3">
        <div className="mx-auto mb-4 h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#C5A66A]/65 bg-[#173D32] shadow-md sm:h-24 sm:w-24">
          <img
            src="/images/mama-halima-logo.webp"
            alt="حليمة القرآن | صدقة جارية"
            className="h-full w-full object-cover"
            width={96}
            height={96}
          />
        </div>

        <h1 className="font-display-ar text-2xl font-bold leading-snug text-[#173D32] sm:text-3xl">
          {settings.welcome_title}
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-[1.9] text-[#5C6660] sm:text-[15px]">
          {settings.welcome_body}
        </p>

        <OrnamentDivider className="mx-auto my-4 max-w-xs" />

        <p className="mx-auto max-w-lg font-display-ar text-[15px] leading-relaxed text-[#173D32] sm:text-base">
          {settings.dedication_text || APP_DEDICATION}
        </p>
      </section>

      {/* Continue Reading Banner (if saved progress exists) */}
      {effectiveProgress && (
        <section className="surface-paper flex flex-col justify-between gap-4 rounded-2xl border-r-4 border-r-[#C5A66A] p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#173D32]/8 text-[#173D32]">
              <BookOpen className="h-5 w-5" strokeWidth={1.7} />
            </div>
            <div>
              <p className="text-xs font-medium text-[#9F8145]">آخر مرة وصلت إلى:</p>
              <p className="mt-0.5 text-sm font-semibold text-[#173D32] sm:text-[15px]">
                {progressSurahName} – الآية {toArabicDigits(effectiveProgress.ayah_number)}
              </p>
              <p className="mt-0.5 text-xs text-[#5C6660]">
                صفحة {toArabicDigits(effectiveProgress.page_number)} • الجزء{" "}
                {toArabicDigits(effectiveProgress.juz_number)}
              </p>
            </div>
          </div>
          <Link
            href={`/quran?surah=${effectiveProgress.surah_number}&ayah=${effectiveProgress.ayah_number}&page=${effectiveProgress.page_number}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173D32] px-4 py-2.5 text-sm font-semibold text-[#F8F6EF] transition hover:bg-[#276B55]"
          >
            <span>أكمل من حيث توقفت</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* C. Daily Dua – دعاء اليوم لماما حليمة */}
      {todayDua && (
        <section className="space-y-3" aria-label="دعاء اليوم لماما حليمة">
          <DuaCard
            dua={todayDua}
            featured
            onPrayed={handleDuaPrayed}
            onToast={showToast}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setShowPrevDuas((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D32] hover:text-[#276B55]"
            >
              {showPrevDuas ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span>{showPrevDuas ? "إخفاء الأدعية السابقة" : "تصفّح أدعية الأيام السابقة"}</span>
            </button>

            <Link
              href="/duas"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9F8145] hover:text-[#173D32]"
            >
              <span>كل الأدعية والأذكار</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {showPrevDuas && previousDuas.length > 0 && (
            <div className="space-y-3 pt-1">
              {previousDuas.map((dua) => (
                <DuaCard
                  key={dua.id}
                  dua={dua}
                  onPrayed={handleDuaPrayed}
                  onToast={showToast}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* D. Daily Worship Encouragement */}
      {dailyMessage && (
        <section className="surface-soft rounded-3xl px-5 py-6 text-center sm:px-8">
          <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#173D32]/10 text-[#173D32]">
            <Sparkles className="h-4 w-4 text-[#9F8145]" strokeWidth={1.7} />
          </div>
          <p className="font-display-ar text-lg font-bold leading-relaxed text-[#173D32] sm:text-xl">
            «{dailyMessage.text_ar}»
          </p>
          {dailyMessage.subtitle_ar && (
            <p className="mt-1.5 text-xs text-[#5C6660] sm:text-sm">
              {dailyMessage.subtitle_ar}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/quran"
              className="inline-flex items-center gap-2 rounded-xl bg-[#173D32] px-6 py-3 text-sm font-semibold text-[#F8F6EF] shadow-sm transition hover:bg-[#276B55]"
            >
              <BookOpen className="h-4 w-4 text-[#C5A66A]" />
              <span>ابدأ وردك اليوم</span>
            </Link>
            <button
              type="button"
              onClick={openNotificationModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-4 py-3 text-xs font-medium text-[#173D32] transition hover:bg-[#EAE3D5]/70"
            >
              <span>تذكير يومي</span>
            </button>
          </div>
        </section>
      )}

      {/* Collective Khatma Preview */}
      <section className="surface-paper rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9F8145]">
              <Layers className="h-3.5 w-3.5" />
              <span>رحلة ختمة القرآن</span>
            </div>
            <h2 className="mt-1 text-base font-semibold text-[#173D32] sm:text-lg">
              معًا نقترب من ختمة جديدة بإذن الله
            </h2>
          </div>
          <Link
            href="/khatma"
            className="inline-flex items-center gap-1 rounded-xl border border-[#276B55]/30 bg-[#276B55]/8 px-3.5 py-2 text-xs font-semibold text-[#173D32] transition hover:bg-[#276B55]/15"
          >
            <span>احجز جزءًا</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        <p className="mt-3 text-xs text-[#5C6660] sm:text-sm">
          تمت قراءة{" "}
          <strong className="font-semibold text-[#173D32]">
            {toArabicDigits(stats.active_khatma_completed_juz)}
          </strong>{" "}
          من أصل {toArabicDigits(30)} جزءًا في الختمة الحالية
          {stats.active_khatma_reserved_juz > 0 && (
            <span>
              {" "}
              ({toArabicDigits(stats.active_khatma_reserved_juz)} قيد القراءة الآن)
            </span>
          )}
          .
        </p>

        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EAE3D5]"
          role="progressbar"
          aria-valuenow={stats.active_khatma_completed_juz}
          aria-valuemin={0}
          aria-valuemax={30}
        >
          <div
            className="h-full rounded-full bg-[#276B55] transition-all duration-500"
            style={{ width: `${Math.max(khatmaPercent, stats.active_khatma_completed_juz > 0 ? 4 : 0)}%` }}
          />
        </div>
      </section>

      {/* Community Counter – عداد الخير (100% real DB stats) */}
      <section className="surface-paper rounded-3xl p-5 sm:p-6" aria-label="عداد الخير">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9F8145]">
            <HeartHandshake className="h-4 w-4" strokeWidth={1.7} />
            <span>عداد الخير</span>
          </div>
          <h2 className="mt-1 font-display-ar text-xl font-bold text-[#173D32]">
            الخير بيزيد بينا
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#5C6660] sm:text-sm">
            {stats.participants_count > 0
              ? `شارك حتى الآن ${formatNumberAr(stats.participants_count)} ${stats.participants_count === 1 ? "شخص" : "شخصًا"} في رحلة الخير.`
              : "كن من أوائل المشاركين في رحلة القرآن والدعاء — تُحدّث الأرقام تلقائيًا مع كل مشاركة حقيقية."}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <StatTile
            label="المشاركون"
            value={stats.participants_count}
            icon={<Users className="h-4 w-4 text-[#276B55]" strokeWidth={1.6} />}
          />
          <StatTile
            label="جلسات القراءة"
            value={stats.reading_sessions_count}
            icon={<BookOpen className="h-4 w-4 text-[#276B55]" strokeWidth={1.6} />}
          />
          <StatTile
            label="الأجزاء المكتملة"
            value={stats.completed_juz_count}
            icon={<Layers className="h-4 w-4 text-[#276B55]" strokeWidth={1.6} />}
          />
          <StatTile
            label="الختمات المكتملة"
            value={stats.completed_khatmas_count}
            icon={<Sparkles className="h-4 w-4 text-[#9F8145]" strokeWidth={1.6} />}
          />
        </div>

        <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#F2ECE0]/85 px-4 py-2.5 text-xs text-[#173D32]">
          <HeartHandshake className="h-3.5 w-3.5 text-[#9F8145]" />
          <span>
            إجمالي الدعاء المشارَك:{" "}
            <strong>{formatNumberAr(stats.dua_prayers_count)}</strong>
          </span>
        </div>
      </section>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#EAE3D5] bg-[#FDFCF8] px-3 py-3.5 text-center">
      <div className="mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#173D32]/6">
        {icon}
      </div>
      <p className="text-xl font-bold text-[#173D32] sm:text-2xl">{formatNumberAr(value)}</p>
      <p className="mt-0.5 text-[11px] font-medium text-[#5C6660]">{label}</p>
    </div>
  );
}
