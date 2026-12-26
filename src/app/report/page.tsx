"use client";

import { useState } from "react";
import { CheckCircle2, MessageSquareWarning } from "lucide-react";
import { useAppContext } from "@/components/AppShell";

export default function ReportPage() {
  const { showToast } = useAppContext();
  const [category, setCategory] = useState<"content" | "bug" | "suggestion" | "other">("suggestion");
  const [message, setMessage] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message,
          page_url: pageUrl || window.location.pathname,
          contact_email: contactEmail || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذّر إرسال البلاغ");
        return;
      }
      setDone(true);
      setMessage("");
      setPageUrl("");
      setContactEmail("");
      showToast("تم إرسال رسالتك بنجاح، جزاك الله خيرًا.");
    } catch {
      setError("حدث خطأ أثناء الإرسال.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 animate-soft-enter">
      <div className="px-1">
        <div className="flex items-center gap-2 text-xs font-medium text-[#9F8145]">
          <MessageSquareWarning className="h-4 w-4" />
          <span>تحسين المنصة وحفظ الدقة</span>
        </div>
        <h1 className="mt-1 font-display-ar text-2xl font-bold text-[#173D32]">
          الإبلاغ عن خطأ أو اقتراح
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6660] sm:text-sm">
          إن لاحظت أي خطأ إملائي في دعاء أو مرجع، أو واجهتك مشكلة تقنية، أخبرنا لنصححها فورًا.
        </p>
      </div>

      {done ? (
        <div className="surface-paper rounded-3xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#276B55]" />
          <h2 className="mt-3 text-base font-semibold text-[#173D32]">شكرًا لمشاركتك</h2>
          <p className="mt-1.5 text-xs text-[#5C6660]">
            تم استلام رسالتك وحفظها للمراجعة من قِبل الإدارة.
          </p>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="mt-5 rounded-xl bg-[#173D32] px-5 py-2.5 text-xs font-semibold text-[#F8F6EF]"
          >
            إرسال ملاحظة أخرى
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="surface-paper space-y-4 rounded-3xl p-5 sm:p-6">
          <div>
            <label htmlFor="fb-cat" className="mb-1 block text-xs font-medium text-[#173D32]">
              نوع الملاحظة
            </label>
            <select
              id="fb-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-sm text-[#242A27]"
            >
              <option value="content">ملاحظة على نص ديني أو مرجع</option>
              <option value="bug">مشكلة تقنية في التطبيق</option>
              <option value="suggestion">اقتراح لتطوير المنصة</option>
              <option value="other">أخرى</option>
            </select>
          </div>

          <div>
            <label htmlFor="fb-msg" className="mb-1 block text-xs font-medium text-[#173D32]">
              التفاصيل
            </label>
            <textarea
              id="fb-msg"
              required
              minLength={5}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب التفاصيل بوضوح..."
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fb-page" className="mb-1 block text-xs font-medium text-[#173D32]">
              الصفحة أو رقم الآية (اختياري)
            </label>
            <input
              id="fb-page"
              type="text"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              placeholder="مثال: /duas أو سورة البقرة آية 255"
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-sm text-[#242A27]"
            />
          </div>

          <div>
            <label htmlFor="fb-email" className="mb-1 block text-xs font-medium text-[#173D32]">
              بريد إلكتروني للتواصل (اختياري)
            </label>
            <input
              id="fb-email"
              type="email"
              dir="ltr"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-left text-sm text-[#242A27]"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#173D32] py-3 text-sm font-semibold text-[#F8F6EF] hover:bg-[#276B55] disabled:opacity-60"
          >
            {busy ? "جاري الإرسال..." : "إرسال الملاحظة"}
          </button>
        </form>
      )}
    </div>
  );
}
