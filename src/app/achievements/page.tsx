"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Flame,
  HeartHandshake,
  Layers,
  LogIn,
  LogOut,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { formatDateAr, formatNumberAr, toArabicDigits } from "@/lib/constants";
import { loadQuranMeta } from "@/lib/quran-client";
import type { PersonalAchievements, QuranMeta } from "@/lib/types";

export default function AchievementsPage() {
  const {
    user,
    setUser,
    hasPushSubscription,
    openNotificationModal,
    showToast,
  } = useAppContext();

  const [achievements, setAchievements] = useState<PersonalAchievements | null>(null);
  const [quranMeta, setQuranMeta] = useState<QuranMeta | null>(null);
  const [loading, setLoading] = useState(true);

  // Simple optional auth form
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [res, meta] = await Promise.all([
        fetch("/api/achievements", { cache: "no-store" }).then((r) => r.json()),
        loadQuranMeta().catch(() => null),
      ]);
      setAchievements(res.achievements ?? null);
      if (res.user !== undefined) setUser(res.user);
      setQuranMeta(meta);
    } catch {
      showToast("تعذّر تحميل بيانات إنجازاتك حاليًا.", "error");
    } finally {
      setLoading(false);
    }
  }, [setUser, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const surahName = (num: number) =>
    quranMeta?.surahs.find((s) => s.number === num)?.name ||
    `سورة رقم ${toArabicDigits(num)}`;

  const handleDeleteBookmark = async (id: string) => {
    try {
      const res = await fetch(`/api/bookmarks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAchievements((prev) =>
        prev ? { ...prev, bookmarks: data.bookmarks || [] } : prev
      );
      showToast("تمت إزالة الإشارة المرجعية.");
    } catch {
      showToast("تعذّر حذف الإشارة.", "error");
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          authMode === "login"
            ? { email, password }
            : { email, password, display_name: displayName }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "تعذّر إتمام العملية");
        return;
      }
      setUser(data.user);
      setEmail("");
      setPassword("");
      setDisplayName("");
      showToast(
        authMode === "login"
          ? "تم تسجيل الدخول ومزامنة تقدمك بنجاح."
          : "تم إنشاء حسابك وحفظ تقدمك السابق فيه."
      );
      await loadData();
    } catch {
      setAuthError("حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("تم تسجيل الخروج.");
    await loadData();
  };

  if (loading || !achievements) {
    return (
      <div className="space-y-4 py-2" aria-busy="true">
        <div className="h-28 animate-pulse rounded-3xl bg-[#EAE3D5]/70" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-soft-enter">
      {/* Header */}
      <section className="px-1">
        <div className="flex items-center gap-2 text-xs font-medium text-[#9F8145]">
          <Award className="h-4 w-4" />
          <span>مساحتك الشخصية في الخير</span>
        </div>
        <h1 className="mt-1 font-display-ar text-2xl font-bold text-[#173D32] sm:text-3xl">
          إنجازاتي
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6660] sm:text-sm">
          كل خطوة صغيرة تقترب بها من كتاب الله أو ترفع فيها دعوةً صادقة لها أثرٌ جميل.
        </p>
      </section>

      {/* Personal Stats Grid */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MetricCard
          label="جلسات القراءة"
          value={achievements.sessions_count}
          icon={<BookOpen className="h-4 w-4 text-[#276B55]" />}
        />
        <MetricCard
          label="الصفحات المسجّلة"
          value={achievements.pages_read_count}
          icon={<Layers className="h-4 w-4 text-[#276B55]" />}
        />
        <MetricCard
          label="الأجزاء المكتملة"
          value={achievements.completed_juz_count}
          icon={<Award className="h-4 w-4 text-[#9F8145]" />}
        />
        <MetricCard
          label="أيام الاستمرار"
          value={achievements.streak_days}
          icon={<Flame className="h-4 w-4 text-[#C5A66A]" />}
        />
      </section>

      {/* Personal Reading Position */}
      <section className="surface-paper flex flex-col justify-between gap-4 rounded-2xl border-r-4 border-r-[#276B55] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#9F8145]">موضع قراءتك الشخصي الحالي</p>
          {achievements.progress ? (
            <>
              <p className="mt-1 text-base font-semibold text-[#173D32]">
                {surahName(achievements.progress.surah_number)} – الآية{" "}
                {toArabicDigits(achievements.progress.ayah_number)}
              </p>
              <p className="mt-0.5 text-xs text-[#5C6660]">
                صفحة {toArabicDigits(achievements.progress.page_number)} • الجزء{" "}
                {toArabicDigits(achievements.progress.juz_number)}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-[#5C6660]">
              لم تبدأ قراءة محفوظة بعد. افتح المصحف الشريف وسيُحفظ موضعك تلقائيًا.
            </p>
          )}
        </div>
        <Link
          href={
            achievements.progress
              ? `/quran?surah=${achievements.progress.surah_number}&ayah=${achievements.progress.ayah_number}&page=${achievements.progress.page_number}`
              : "/quran"
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173D32] px-4 py-2.5 text-sm font-semibold text-[#F8F6EF] hover:bg-[#276B55]"
        >
          <span>{achievements.progress ? "أكمل القراءة" : "افتح المصحف"}</span>
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </section>

      {/* Prayers & Notification Preference Row */}
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="surface-soft flex items-center justify-between rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173D32]/10 text-[#173D32]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-[#5C6660]">مشاركات الدعاء</p>
              <p className="text-lg font-bold text-[#173D32]">
                {formatNumberAr(achievements.prayers_count)}
              </p>
            </div>
          </div>
          <Link href="/duas" className="text-xs font-medium text-[#276B55] hover:underline">
            شارك الآن
          </Link>
        </div>

        <button
          type="button"
          onClick={openNotificationModal}
          className="surface-paper flex items-center justify-between rounded-2xl p-4 text-right transition hover:border-[#C5A66A]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173D32]/10 text-[#173D32]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#173D32]">التذكير اليومي</p>
              <p className="text-xs text-[#5C6660]">
                {hasPushSubscription ? "مفعّل — اضغط للتعديل" : "اضغط لتفعيل تذكير يومي هادئ"}
              </p>
            </div>
          </div>
          <ArrowLeft className="h-4 w-4 text-[#9F8145]" />
        </button>
      </section>

      {/* Bookmarks */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-[#173D32]">
          <Bookmark className="h-4 w-4 text-[#9F8145]" />
          <h2 className="text-base font-semibold">الإشارات المرجعية المحفوظة</h2>
        </div>

        {achievements.bookmarks.length === 0 ? (
          <div className="surface-soft rounded-2xl p-5 text-center text-xs text-[#5C6660]">
            لا توجد آيات محفوظة بعد. أثناء القراءة في المصحف اضغط على أي آية لإضافتها هنا.
          </div>
        ) : (
          <div className="space-y-2">
            {achievements.bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="surface-paper flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              >
                <Link
                  href={`/quran?surah=${bm.surah_number}&ayah=${bm.ayah_number}&page=${bm.page_number}`}
                  className="min-w-0 flex-1"
                >
                  <p className="truncate text-sm font-semibold text-[#173D32]">
                    {surahName(bm.surah_number)} — الآية {toArabicDigits(bm.ayah_number)}
                  </p>
                  <p className="text-xs text-[#5C6660]">
                    صفحة {toArabicDigits(bm.page_number)} • الجزء {toArabicDigits(bm.juz_number)}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDeleteBookmark(bm.id)}
                  className="rounded-lg p-2 text-[#5C6660] hover:bg-red-50 hover:text-red-700"
                  aria-label="حذف الإشارة المرجعية"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Reading History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-[#173D32]">
          <BookOpen className="h-4 w-4 text-[#9F8145]" />
          <h2 className="text-base font-semibold">سجل جلسات القراءة الأخيرة</h2>
        </div>

        {achievements.recent_sessions.length === 0 ? (
          <div className="surface-soft rounded-2xl p-5 text-center text-xs text-[#5C6660]">
            ابدأ قراءة وردك اليوم واضغط «تمت قراءة الورد» ليظهر سجلك هنا.
          </div>
        ) : (
          <div className="space-y-2">
            {achievements.recent_sessions.map((s) => (
              <div
                key={s.id}
                className="surface-paper flex items-center justify-between rounded-2xl px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#173D32]">
                    {surahName(s.surah_number)} (آية {toArabicDigits(s.start_ayah)}–
                    {toArabicDigits(s.end_ayah)})
                  </p>
                  <p className="mt-0.5 text-[#5C6660]">{formatDateAr(s.session_date)}</p>
                </div>
                <span className="rounded-full bg-[#173D32]/8 px-2.5 py-1 font-medium text-[#173D32]">
                  {toArabicDigits(s.pages_count)} صفحة
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Optional Account Sync Card */}
      <section className="surface-paper rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[#173D32]">
          {user ? "حسابك لمزامنة التقدم" : "حفظ التقدم عبر الأجهزة (اختياري)"}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6660]">
          يمكنك المشاركة دائمًا كزائر دون تسجيل. إنشاء حساب بسيط بالبريد الإلكتروني فقط يتيح لك
          مزامنة موضع القراءة والإشارات المرجعية عبر هاتفك وأجهزتك الأخرى.
        </p>

        {user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F2ECE0] p-4">
            <div>
              <p className="text-sm font-semibold text-[#173D32]">{user.display_name}</p>
              <p className="text-xs text-[#5C6660]">{user.email}</p>
            </div>
            <div className="flex items-center gap-2">
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="rounded-xl bg-[#173D32] px-3.5 py-2 text-xs font-semibold text-[#F8F6EF]"
                >
                  لوحة التحكم
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3.5 py-2 text-xs font-medium text-[#5C6660] hover:bg-[#EAE3D5]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F2ECE0] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium ${
                  authMode === "login" ? "bg-[#173D32] text-[#F8F6EF]" : "text-[#5C6660]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>تسجيل الدخول</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium ${
                  authMode === "register" ? "bg-[#173D32] text-[#F8F6EF]" : "text-[#5C6660]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>حساب جديد</span>
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "register" && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-[#173D32]">
                    الاسم (يظهر لك واختياريًا في الختمة)
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="أحمد / أم عمر"
                    className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-[#173D32]">
                  البريد الإلكتروني
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-left text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="mb-1 block text-xs font-medium text-[#173D32]">
                  كلمة المرور
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={authMode === "register" ? 8 : 1}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === "register" ? "8 أحرف على الأقل" : "••••••••"}
                  className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-left text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-[#173D32] py-2.5 text-sm font-semibold text-[#F8F6EF] transition hover:bg-[#276B55] disabled:opacity-60"
              >
                {authBusy
                  ? "جاري المعالجة..."
                  : authMode === "login"
                    ? "دخول ومزامنة التقدم"
                    : "إنشاء الحساب وحفظ تقدمي"}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="surface-paper rounded-2xl p-4 text-center">
      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#173D32]/6">
        {icon}
      </div>
      <p className="text-2xl font-bold text-[#173D32]">{formatNumberAr(value)}</p>
      <p className="mt-0.5 text-[11px] font-medium text-[#5C6660]">{label}</p>
    </div>
  );
}
