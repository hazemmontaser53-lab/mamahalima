"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Database,
  HeartHandshake,
  Layers,
  LogOut,
  MessageSquareWarning,
  Plus,
  Send,
  Settings,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import {
  DUA_CATEGORIES,
  DUA_CATEGORY_LABELS,
  formatDateAr,
  formatNumberAr,
  toArabicDigits,
} from "@/lib/constants";
import type {
  AdminDashboardData,
  AppSettings,
  DuaCategory,
  DuaSourceType,
} from "@/lib/types";

type AdminTab =
  | "overview"
  | "duas"
  | "messages"
  | "notifications"
  | "khatmas"
  | "reports"
  | "settings";

export default function AdminPage() {
  const { user, setUser, showToast } = useAppContext();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "login" | "forbidden" | "ok">("loading");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Login gate state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dua editor state
  const [duaCategory, setDuaCategory] = useState<DuaCategory>("deceased");
  const [duaSourceType, setDuaSourceType] = useState<DuaSourceType>("dua");
  const [duaTitle, setDuaTitle] = useState("");
  const [duaText, setDuaText] = useState("");
  const [duaRef, setDuaRef] = useState("");
  const [duaDaily, setDuaDaily] = useState(true);
  const [duaSched, setDuaSched] = useState("");
  const [duaOrder, setDuaOrder] = useState(0);

  // Message editor state
  const [msgText, setMsgText] = useState("");
  const [msgSub, setMsgSub] = useState("");
  const [msgSched, setMsgSched] = useState("");

  // Template editor state
  const [tplTitle, setTplTitle] = useState("حليمة القرآن | صدقة جارية");
  const [tplBody, setTplBody] = useState("");
  const [tplUrl, setTplUrl] = useState("/");

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<AppSettings | null>(null);
  const [dispatching, setDispatching] = useState(false);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 401) {
      setAuthStatus("login");
      return;
    }
    if (res.status === 403) {
      setAuthStatus("forbidden");
      return;
    }
    if (!res.ok) {
      showToast("تعذّر تحميل بيانات لوحة التحكم.", "error");
      return;
    }
    const payload = (await res.json()) as AdminDashboardData;
    setData(payload);
    setSettingsForm(payload.settings);
    setAuthStatus("ok");
  }, [showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const out = await res.json();
      if (!res.ok) {
        setLoginError(out.error || "بيانات الدخول غير صحيحة");
        return;
      }
      setUser(out.user);
      setEmail("");
      setPassword("");
      await loadOverview();
    } catch {
      setLoginError("تعذّر الاتصال بالخادم.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setData(null);
    setAuthStatus("login");
  };

  if (authStatus === "loading") {
    return (
      <div className="space-y-4 py-6">
        <div className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
      </div>
    );
  }

  if (authStatus === "login") {
    return (
      <div className="mx-auto max-w-md py-8 animate-soft-enter">
        <div className="surface-paper rounded-3xl p-6 sm:p-7">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#173D32] text-[#C5A66A]">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="text-center font-display-ar text-2xl font-bold text-[#173D32]">
            دخول لوحة الإدارة
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-[#5C6660]">
            هذه الصفحة مخصصة للمسؤولين المصرح لهم فقط. تُنشأ حسابات الإدارة عبر سكربت{" "}
            <code className="rounded bg-[#EAE3D5] px-1 font-mono">npm run seed:admin</code> أو
            تحديث <code className="rounded bg-[#EAE3D5] px-1 font-mono">role = &apos;admin&apos;</code> في
            قاعدة البيانات.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-left text-sm"
            />
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة المرور"
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-left text-sm"
            />
            {loginError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full rounded-xl bg-[#173D32] py-2.5 text-sm font-semibold text-[#F8F6EF] hover:bg-[#276B55] disabled:opacity-60"
            >
              {loginBusy ? "جاري التحقق..." : "تسجيل الدخول"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (authStatus === "forbidden") {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <div className="surface-paper rounded-3xl p-8">
          <Shield className="mx-auto h-10 w-10 text-red-700" />
          <h1 className="mt-3 text-lg font-semibold text-[#173D32]">غير مصرح بالوصول</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5C6660]">
            حسابك الحالي ({user?.email}) ليس لديه صلاحية مسؤول.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              href="/"
              className="rounded-xl border border-[#DDD4C1] px-4 py-2 text-xs font-medium text-[#173D32]"
            >
              العودة للرئيسية
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-[#173D32] px-4 py-2 text-xs font-medium text-[#F8F6EF]"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data || !settingsForm) return null;

  const submitDua = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/duas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: duaCategory,
        source_type: duaSourceType,
        title: duaTitle || null,
        text_ar: duaText,
        reference: duaRef,
        is_daily_eligible: duaDaily,
        scheduled_date: duaSched || null,
        sort_order: Number(duaOrder) || 0,
        active: true,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "تعذّر حفظ الدعاء", "error");
      return;
    }
    setDuaTitle("");
    setDuaText("");
    setDuaRef("");
    setDuaSched("");
    showToast("تم حفظ الدعاء بنجاح.");
    await loadOverview();
  };

  const deleteDua = async (id: string) => {
    if (!window.confirm("هل تريد حذف هذا الدعاء نهائيًا؟")) return;
    await fetch(`/api/admin/duas?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("تم حذف الدعاء.");
    await loadOverview();
  };

  const submitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text_ar: msgText,
        subtitle_ar: msgSub || null,
        scheduled_date: msgSched || null,
        sort_order: data.messages.length + 1,
        active: true,
      }),
    });
    if (!res.ok) {
      showToast("تعذّر حفظ الرسالة", "error");
      return;
    }
    setMsgText("");
    setMsgSub("");
    setMsgSched("");
    showToast("تمت إضافة الرسالة التحفيزية.");
    await loadOverview();
  };

  const deleteMessage = async (id: string) => {
    await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadOverview();
  };

  const submitTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title_ar: tplTitle,
        body_ar: tplBody,
        target_url: tplUrl || "/",
        sort_order: data.templates.length + 1,
        active: true,
      }),
    });
    if (!res.ok) {
      showToast("تعذّر حفظ قالب الإشعار", "error");
      return;
    }
    setTplBody("");
    showToast("تم حفظ قالب الإشعار.");
    await loadOverview();
  };

  const deleteTemplate = async (id: string) => {
    await fetch(`/api/admin/templates?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadOverview();
  };

  const dispatchNow = async (forceWindow: boolean) => {
    setDispatching(true);
    try {
      const res = await fetch("/api/admin/push-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceWindow }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error();
      const s = out.summary;
      showToast(
        s.vapidConfigured
          ? `أُرسل: ${s.sentCount} • متخطّى: ${s.skippedCount} • فشل: ${s.failedCount}`
          : "مفاتيح VAPID غير مُعدّة بعد في البيئة."
      );
      await loadOverview();
    } catch {
      showToast("تعذّر تشغيل الإرسال.", "error");
    } finally {
      setDispatching(false);
    }
  };

  const createNewKhatma = async () => {
    await fetch("/api/admin/khatma", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_new" }),
    });
    showToast("تم إنشاء ختمة جماعية جديدة.");
    await loadOverview();
  };

  const resetJuz = async (khatmaId: string, juzNumber: number) => {
    await fetch("/api/admin/khatma", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_juz", khatma_id: khatmaId, juz_number: juzNumber }),
    });
    showToast(`تمت إعادة إتاحة الجزء ${juzNumber}.`);
    await loadOverview();
  };

  const updateReport = async (id: string, status: "open" | "reviewed" | "resolved") => {
    await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadOverview();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (!res.ok) {
      showToast("تعذّر حفظ الإعدادات", "error");
      return;
    }
    showToast("تم حفظ إعدادات التطبيق بنجاح.");
    await loadOverview();
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "نظرة عامة", icon: <Database className="h-4 w-4" /> },
    { id: "duas", label: "الأدعية", icon: <HeartHandshake className="h-4 w-4" /> },
    { id: "messages", label: "التشجيع اليومي", icon: <Sparkles className="h-4 w-4" /> },
    { id: "notifications", label: "الإشعارات", icon: <Bell className="h-4 w-4" /> },
    { id: "khatmas", label: "الختمات", icon: <Layers className="h-4 w-4" /> },
    { id: "reports", label: "البلاغات", icon: <MessageSquareWarning className="h-4 w-4" /> },
    { id: "settings", label: "الإعدادات", icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-5 animate-soft-enter">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display-ar text-2xl font-bold text-[#173D32]">
            لوحة إدارة حليمة القرآن
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5C6660]">
            <span className="rounded-full bg-[#173D32]/10 px-2.5 py-0.5 font-medium text-[#173D32]">
              قاعدة البيانات: {data.backend === "supabase" ? "Supabase PostgreSQL" : "Local Persistent SQLite"}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-medium ${
                data.vapidConfigured
                  ? "bg-[#276B55]/15 text-[#173D32]"
                  : "bg-[#C5A66A]/20 text-[#6F5829]"
              }`}
            >
              Web Push: {data.vapidConfigured ? "VAPID مفعّل" : "بانتظار مفاتيح VAPID"}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3.5 py-2 text-xs font-medium text-[#5C6660] hover:bg-[#EAE3D5]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>خروج</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              activeTab === t.id
                ? "bg-[#173D32] text-[#F8F6EF]"
                : "border border-[#DDD4C1] bg-[#FDFCF8] text-[#5C6660] hover:text-[#173D32]"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <AdminStat label="المشاركون الحقيقيون" value={data.stats.participants_count} />
            <AdminStat label="جلسات القراءة" value={data.stats.reading_sessions_count} />
            <AdminStat label="الأجزاء المكتملة" value={data.stats.completed_juz_count} />
            <AdminStat label="الختمات المكتملة" value={data.stats.completed_khatmas_count} />
            <AdminStat label="إجمالي الدعوات" value={data.stats.dua_prayers_count} />
            <AdminStat label="الحسابات المسجّلة" value={data.registeredUsersCount} />
            <AdminStat label="اشتراكات الإشعارات" value={data.activeSubscriptionsCount} />
            <AdminStat label="إشعارات أُرسلت" value={data.sentNotificationsCount} />
          </div>

          <section className="surface-paper rounded-2xl p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#173D32]">
              <BookOpen className="h-4 w-4 text-[#9F8145]" />
              <span>أحدث جلسات القراءة</span>
            </h2>
            {data.recentSessions.length === 0 ? (
              <p className="text-xs text-[#5C6660]">لا توجد جلسات مسجّلة حتى الآن.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data.recentSessions.slice(0, 10).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl bg-[#F2ECE0]/70 px-3 py-2"
                  >
                    <span>
                      <strong>{s.reader_label}</strong> — سورة {toArabicDigits(s.surah_number)} (آية{" "}
                      {toArabicDigits(s.start_ayah)}–{toArabicDigits(s.end_ayah)})
                    </span>
                    <span className="text-[#5C6660]">
                      {toArabicDigits(s.pages_count)} صفحة • {formatDateAr(s.session_date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* DUAS */}
      {activeTab === "duas" && (
        <div className="space-y-5">
          <form onSubmit={submitDua} className="surface-paper space-y-3 rounded-2xl p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#173D32]">
              <Plus className="h-4 w-4 text-[#9F8145]" />
              <span>إضافة دعاء موثّق</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={duaCategory}
                onChange={(e) => setDuaCategory(e.target.value as DuaCategory)}
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              >
                {DUA_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                value={duaSourceType}
                onChange={(e) => setDuaSourceType(e.target.value as DuaSourceType)}
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              >
                <option value="dua">دعاء عام مأثور</option>
                <option value="hadith">حديث صحيح</option>
                <option value="quran">آية قرآنية</option>
              </select>
              <input
                type="text"
                value={duaTitle}
                onChange={(e) => setDuaTitle(e.target.value)}
                placeholder="عنوان مختصر"
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              />
            </div>
            <textarea
              required
              rows={3}
              value={duaText}
              onChange={(e) => setDuaText(e.target.value)}
              placeholder="نص الدعاء الصحيح..."
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                type="text"
                value={duaRef}
                onChange={(e) => setDuaRef(e.target.value)}
                placeholder="المصدر/المرجع (إلزامي للدقة)"
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="date"
                value={duaSched}
                onChange={(e) => setDuaSched(e.target.value)}
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
                title="تاريخ محدد للعرض اليومي (اختياري)"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#242A27]">
                <input
                  type="checkbox"
                  checked={duaDaily}
                  onChange={(e) => setDuaDaily(e.target.checked)}
                  className="accent-[#173D32]"
                />
                <span>ضمن تدوير «دعاء اليوم لماما حليمة»</span>
              </label>
              <input
                type="number"
                value={duaOrder}
                onChange={(e) => setDuaOrder(Number(e.target.value))}
                placeholder="الترتيب"
                className="w-20 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-2 py-1.5 text-center text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#173D32] px-5 py-2 text-xs font-semibold text-[#F8F6EF]"
              >
                حفظ الدعاء
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {data.duas.map((d) => (
              <div
                key={d.id}
                className="surface-paper flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-[#173D32]/8 px-2 py-0.5 text-[#173D32]">
                      {DUA_CATEGORY_LABELS[d.category]}
                    </span>
                    {d.is_daily_eligible && (
                      <span className="rounded-full bg-[#C5A66A]/20 px-2 py-0.5 text-[#6F5829]">
                        يومي
                      </span>
                    )}
                    {d.scheduled_date && (
                      <span className="text-[#276B55]">مجدول: {d.scheduled_date}</span>
                    )}
                    <span className="text-[#5C6660]">
                      دعوات: {formatNumberAr(d.prayers_count)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#242A27]">{d.text_ar}</p>
                  <p className="mt-1 text-[11px] text-[#5C6660]">{d.reference}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDua(d.id)}
                  className="rounded-lg p-2 text-[#5C6660] hover:bg-red-50 hover:text-red-700"
                  aria-label="حذف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === "messages" && (
        <div className="space-y-5">
          <form onSubmit={submitMessage} className="surface-paper space-y-3 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-[#173D32]">إضافة رسالة تشجيع يومية</h2>
            <input
              required
              type="text"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="الرسالة الرئيسية..."
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={msgSub}
                onChange={(e) => setMsgSub(e.target.value)}
                placeholder="سطر فرعي (اختياري)"
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={msgSched}
                onChange={(e) => setMsgSched(e.target.value)}
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#173D32] px-5 py-2 text-xs font-semibold text-[#F8F6EF]"
            >
              إضافة الرسالة
            </button>
          </form>

          <div className="space-y-2">
            {data.messages.map((m) => (
              <div
                key={m.id}
                className="surface-paper flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#173D32]">{m.text_ar}</p>
                  <p className="text-xs text-[#5C6660]">
                    {m.subtitle_ar} {m.scheduled_date ? `• مجدولة: ${m.scheduled_date}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMessage(m.id)}
                  className="rounded-lg p-2 text-[#5C6660] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <div className="space-y-5">
          <div className="surface-paper flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
            <div>
              <p className="text-sm font-semibold text-[#173D32]">تشغيل إرسال الإشعارات اليومية</p>
              <p className="text-xs text-[#5C6660]">
                الاشتراكات النشطة: {formatNumberAr(data.activeSubscriptionsCount)} • أُرسل:{" "}
                {formatNumberAr(data.sentNotificationsCount)} • فشل/منتهي:{" "}
                {formatNumberAr(data.failedNotificationsCount)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={dispatching}
                onClick={() => dispatchNow(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#173D32] px-4 py-2 text-xs font-semibold text-[#F8F6EF] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>إرسال المستحق الآن</span>
              </button>
            </div>
          </div>

          <form onSubmit={submitTemplate} className="surface-paper space-y-3 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-[#173D32]">إضافة قالب إشعار</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="text"
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="عنوان الإشعار"
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              />
              <select
                value={tplUrl}
                onChange={(e) => setTplUrl(e.target.value)}
                className="rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-xs"
              >
                <option value="/">الرئيسية (/)</option>
                <option value="/quran">المصحف الشريف (/quran)</option>
                <option value="/duas">الأدعية (/duas)</option>
                <option value="/khatma">الختمة الجماعية (/khatma)</option>
              </select>
            </div>
            <input
              required
              type="text"
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              placeholder="نص الإشعار..."
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#173D32] px-5 py-2 text-xs font-semibold text-[#F8F6EF]"
            >
              إضافة القالب
            </button>
          </form>

          <div className="space-y-2">
            {data.templates.map((t) => (
              <div
                key={t.id}
                className="surface-paper flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#173D32]">{t.title_ar}</p>
                  <p className="text-sm text-[#242A27]">{t.body_ar}</p>
                  <p className="text-[11px] text-[#5C6660]">الرابط عند الفتح: {t.target_url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTemplate(t.id)}
                  className="rounded-lg p-2 text-[#5C6660] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {data.recentLogs.length > 0 && (
            <section className="surface-paper rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-semibold text-[#173D32]">سجل الإرسال الأخير</h3>
              <div className="space-y-1.5 text-xs">
                {data.recentLogs.map((l) => (
                  <div key={l.id} className="flex justify-between rounded-lg bg-[#F2ECE0]/70 px-3 py-2">
                    <span>
                      [{l.status}] {l.body_ar}
                    </span>
                    <span className="text-[#5C6660]">{formatDateAr(l.sent_at)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* KHATMAS */}
      {activeTab === "khatmas" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={createNewKhatma}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#173D32] px-4 py-2 text-xs font-semibold text-[#F8F6EF]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>إنشاء ختمة جماعية جديدة</span>
            </button>
          </div>
          {data.khatmas.map((k) => (
            <div key={k.id} className="surface-paper rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#173D32]">{k.title}</h3>
                  <p className="text-xs text-[#5C6660]">
                    {k.status === "active" ? "جارية" : "مكتملة"} • {toArabicDigits(k.completed_juz_count)} / 30 مكتمل
                  </p>
                </div>
                {k.status === "completed" && (
                  <CheckCircle2 className="h-5 w-5 text-[#276B55]" />
                )}
              </div>
              {k.juz && (
                <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {k.juz.map((j) => (
                    <button
                      key={j.juz_number}
                      type="button"
                      disabled={j.status === "available"}
                      onClick={() => {
                        if (window.confirm(`هل تريد إعادة إتاحة الجزء ${j.juz_number}؟`)) {
                          resetJuz(k.id, j.juz_number);
                        }
                      }}
                      title={
                        j.status === "available"
                          ? "متاح"
                          : `${j.reader_name} — اضغط لإعادة الإتاحة`
                      }
                      className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                        j.status === "completed"
                          ? "bg-[#173D32] text-[#F8F6EF]"
                          : j.status === "reserved"
                            ? "bg-[#C5A66A]/35 text-[#173D32]"
                            : "bg-[#EAE3D5]/70 text-[#5C6660]"
                      }`}
                    >
                      {j.juz_number}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-3">
          {data.reports.length === 0 ? (
            <div className="surface-soft rounded-2xl p-6 text-center text-xs text-[#5C6660]">
              لا توجد بلاغات أو اقتراحات حتى الآن.
            </div>
          ) : (
            data.reports.map((r) => (
              <div key={r.id} className="surface-paper rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#173D32]">{r.category}</span>
                  <select
                    value={r.status}
                    onChange={(e) =>
                      updateReport(r.id, e.target.value as "open" | "reviewed" | "resolved")
                    }
                    className="rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] px-2 py-1 text-xs"
                  >
                    <option value="open">جديد</option>
                    <option value="reviewed">قيد المراجعة</option>
                    <option value="resolved">تمت المعالجة</option>
                  </select>
                </div>
                <p className="mt-2 text-sm text-[#242A27]">{r.message}</p>
                <p className="mt-1 text-[11px] text-[#5C6660]">
                  {formatDateAr(r.created_at)} {r.page_url ? `• ${r.page_url}` : ""}{" "}
                  {r.contact_email ? `• ${r.contact_email}` : ""}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* SETTINGS */}
      {activeTab === "settings" && (
        <form onSubmit={saveSettings} className="surface-paper space-y-4 rounded-2xl p-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#173D32]">رسالة الترحيب</label>
            <input
              type="text"
              value={settingsForm.welcome_title}
              onChange={(e) => setSettingsForm({ ...settingsForm, welcome_title: e.target.value })}
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#173D32]">النص الترحيبي</label>
            <textarea
              rows={2}
              value={settingsForm.welcome_body}
              onChange={(e) => setSettingsForm({ ...settingsForm, welcome_body: e.target.value })}
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#173D32]">الإهداء الرئيسي</label>
            <input
              type="text"
              value={settingsForm.dedication_text}
              onChange={(e) => setSettingsForm({ ...settingsForm, dedication_text: e.target.value })}
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#173D32]">الشعار</label>
            <input
              type="text"
              value={settingsForm.slogan_text}
              onChange={(e) => setSettingsForm({ ...settingsForm, slogan_text: e.target.value })}
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#173D32]">
              تنبيه علوي اختياري في الصفحة الرئيسية
            </label>
            <input
              type="text"
              value={settingsForm.announcement_text}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, announcement_text: e.target.value })
              }
              placeholder="يُترك فارغًا لإخفاء التنبيه"
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#173D32]">
                الوقت الافتراضي للتذكير
              </label>
              <input
                type="time"
                value={settingsForm.default_reminder_time}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, default_reminder_time: e.target.value })
                }
                className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#173D32]">المنطقة الزمنية</label>
              <input
                type="text"
                dir="ltr"
                value={settingsForm.timezone}
                onChange={(e) => setSettingsForm({ ...settingsForm, timezone: e.target.value })}
                className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-left text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#242A27]">
            <input
              type="checkbox"
              checked={settingsForm.auto_create_next_khatma}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  auto_create_next_khatma: e.target.checked,
                })
              }
              className="accent-[#173D32]"
            />
            <span>إنشاء ختمة جماعية جديدة تلقائيًا فور اكتمال 30/30 جزءًا</span>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#173D32] px-6 py-2.5 text-sm font-semibold text-[#F8F6EF]"
          >
            حفظ الإعدادات
          </button>
        </form>
      )}
    </div>
  );
}

function AdminStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-paper rounded-2xl p-4 text-center">
      <p className="text-xl font-bold text-[#173D32]">{formatNumberAr(value)}</p>
      <p className="mt-1 text-[11px] text-[#5C6660]">{label}</p>
    </div>
  );
}
