"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Clock, Send, X } from "lucide-react";
import { DEFAULT_REMINDER_TIME, DEFAULT_TIMEZONE, REMINDER_TIME_OPTIONS } from "@/lib/constants";
import { urlBase64ToUint8Array } from "@/lib/browser-helpers";

export function NotificationModal({
  open,
  onClose,
  vapidConfigured,
  vapidPublicKey,
  hasSubscription,
  onSubscriptionChange,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  vapidConfigured: boolean;
  vapidPublicKey: string | null;
  hasSubscription: boolean;
  onSubscriptionChange: (active: boolean) => void;
  onToast: (msg: string, tone?: "default" | "error") => void;
}) {
  const [selectedTime, setSelectedTime] = useState(DEFAULT_REMINDER_TIME);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission | "unsupported">("default");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    setErrorMsg(null);
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPermissionState("unsupported");
    } else {
      setPermissionState(Notification.permission);
    }

    fetch("/api/push/subscribe")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.subscription?.preferred_time) {
          setSelectedTime(data.subscription.preferred_time);
        }
      })
      .catch(() => undefined);
  }, [open]);

  if (!open) return null;

  const enableNotifications = async () => {
    setErrorMsg(null);
    if (permissionState === "unsupported") {
      setErrorMsg("متصفحك الحالي لا يدعم إشعارات Web Push. على iPhone يرجى إضافة التطبيق للشاشة الرئيسية أولًا (iOS 16.4+).");
      return;
    }
    if (!vapidConfigured || !vapidPublicKey) {
      setErrorMsg(
        "خدمة إشعارات Web Push جاهزة برمجيًا، لكنها بانتظار إضافة مفاتيح VAPID في متغيرات بيئة الخادم."
      );
      return;
    }

    setBusy(true);
    try {
      // Ask permission ONLY after explicit user click
      const perm = await Notification.requestPermission();
      setPermissionState(perm);
      if (perm !== "granted") {
        setErrorMsg("لم يتم منح إذن الإشعارات من المتصفح. يمكنك تغييره لاحقًا من إعدادات الموقع.");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const json = sub.toJSON();
      const tz =
        Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIMEZONE;

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: {
            p256dh: json.keys?.p256dh || "",
            auth: json.keys?.auth || "",
          },
          preferred_time: selectedTime,
          timezone: tz,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "تعذّر حفظ اشتراك الإشعارات");
      }

      onSubscriptionChange(true);
      onToast("تم تفعيل التذكير اليومي بنجاح بإذن الله.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذّر تفعيل الإشعارات الآن");
    } finally {
      setBusy(false);
    }
  };

  const disableNotifications = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
      }
      onSubscriptionChange(false);
      onToast("تم إيقاف التذكير اليومي.");
    } catch {
      setErrorMsg("تعذّر إيقاف الإشعارات الآن.");
    } finally {
      setBusy(false);
    }
  };

  const sendTestPush = async () => {
    setTesting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "تعذّر إرسال إشعار تجريبي");
      onToast("تم إرسال إشعار تجريبي حقيقي عبر الخادم.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذّر إرسال إشعار تجريبي");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#173D32]/50 p-3 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        className="surface-paper w-full max-w-md animate-soft-enter rounded-3xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-dialog-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173D32] text-[#C5A66A]">
              <Bell className="h-5 w-5" strokeWidth={1.7} />
            </div>
            <div>
              <h2 id="notif-dialog-title" className="text-base font-semibold text-[#173D32]">
                التذكير اليومي
              </h2>
              <p className="text-xs text-[#5C6660]">إشعار واحد هادئ كل يوم</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C6660] hover:bg-[#EAE3D5]"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#242A27]">
          خلي لك نصيب من الخير كل يوم. نرسلك تذكيرًا واحدًا فقط في الوقت الذي تختاره بدعوة
          لماما حليمة وورد صغير من القرآن، حتى لو كان التطبيق مغلقًا.
        </p>

        <div className="mt-4">
          <label
            htmlFor="reminder-time"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#173D32]"
          >
            <Clock className="h-3.5 w-3.5 text-[#9F8145]" />
            <span>الوقت المفضل للتذكير</span>
          </label>
          <select
            id="reminder-time"
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2.5 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
          >
            {REMINDER_TIME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {!vapidConfigured && (
          <div className="mt-3 rounded-xl border border-[#C5A66A]/45 bg-[#EAE3D5]/55 px-3 py-2.5 text-xs leading-relaxed text-[#173D32]">
            ملاحظة تشغيلية: نظام Web Push والجدولة الخلفية مدمجان بالكامل، ويلزم ضبط مفاتيح{" "}
            <code className="rounded bg-white/60 px-1 font-mono text-[11px]">VAPID</code> على الخادم
            لتفعيل الإرسال الفعلي.
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={enableNotifications}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#173D32] py-3 text-sm font-semibold text-[#F8F6EF] transition hover:bg-[#276B55] disabled:opacity-60"
          >
            <Bell className="h-4 w-4 text-[#C5A66A]" />
            <span>
              {busy
                ? "جاري الحفظ..."
                : hasSubscription
                  ? "تحديث وقت التذكير اليومي"
                  : "فعّل التذكير اليومي"}
            </span>
          </button>

          {hasSubscription && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={testing}
                onClick={sendTestPush}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#276B55]/35 bg-[#276B55]/8 py-2.5 text-xs font-medium text-[#173D32] transition hover:bg-[#276B55]/15 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{testing ? "جاري الإرسال..." : "تجربة إشعار"}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={disableNotifications}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD4C1] py-2.5 text-xs font-medium text-[#5C6660] transition hover:bg-[#EAE3D5]/70 disabled:opacity-60"
              >
                <BellOff className="h-3.5 w-3.5" />
                <span>إيقاف التذكير</span>
              </button>
            </div>
          )}

          {!hasSubscription && (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl py-2 text-xs font-medium text-[#5C6660] hover:bg-[#EAE3D5]/60"
            >
              لاحقًا
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
