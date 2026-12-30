"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  Check,
  Download,
  HeartHandshake,
  Home,
  Layers,
  Shield,
  X,
} from "lucide-react";
import { APP_NAME, APP_SUBTITLE } from "@/lib/constants";
import { isIosDevice, isStandalonePwa } from "@/lib/browser-helpers";
import type { SessionUser } from "@/lib/types";
import { InstallPromptModal } from "./InstallPromptModal";
import { NotificationModal } from "./NotificationModal";
import { Footer } from "./Footer";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface AppContextValue {
  user: SessionUser | null;
  setUser: (u: SessionUser | null) => void;
  vapidConfigured: boolean;
  vapidPublicKey: string | null;
  hasPushSubscription: boolean;
  setHasPushSubscription: (v: boolean) => void;
  openNotificationModal: () => void;
  openInstallModal: () => void;
  canInstallPrompt: boolean;
  isIos: boolean;
  isStandalone: boolean;
  triggerInstall: () => Promise<"accepted" | "dismissed" | "ios-guide" | "unavailable">;
  showToast: (message: string, tone?: "default" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppShell");
  return ctx;
}

const NAV_ITEMS = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/quran", label: "القرآن الكريم", icon: BookOpen },
  { href: "/khatma", label: "الختمة الجماعية", icon: Layers },
  { href: "/duas", label: "الأدعية", icon: HeartHandshake },
  { href: "/achievements", label: "إنجازاتي", icon: Award },
];

const INSTALL_DISMISSED_KEY = "mh_install_dismissed_v1";
const NOTIF_DISMISSED_KEY = "mh_notif_dismissed_v1";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [vapidConfigured, setVapidConfigured] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState<string | null>(null);
  const [hasPushSubscription, setHasPushSubscription] = useState(false);

  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [bannerMode, setBannerMode] = useState<"none" | "install" | "notif">("none");

  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstallPrompt, setCanInstallPrompt] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: "default" | "error" } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: "default" | "error" = "default") => {
    setToast({ message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Register real Service Worker
  useEffect(() => {
    if (typeof window === "undefined") return;
    const ios = isIosDevice();
    const standalone = isStandalonePwa();
    setIsIos(ios);
    setIsStandalone(standalone);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanInstallPrompt(true);
    };

    const handleInstalled = () => {
      setIsStandalone(true);
      setCanInstallPrompt(false);
      deferredPromptRef.current = null;
      setBannerMode("none");
      showToast("تم تثبيت تطبيق حليمة القرآن على جهازك بنجاح.");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [showToast]);

  // Load auth & push state once
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : { user: null })),
      fetch("/api/push/subscribe").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([meData, pushData]) => {
        if (!active) return;
        setUser(meData?.user ?? null);
        if (pushData) {
          setVapidConfigured(Boolean(pushData.vapidConfigured));
          setVapidPublicKey(pushData.vapidPublicKey ?? null);
          setHasPushSubscription(Boolean(pushData.subscription?.enabled));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [pathname]);

  // Non-intrusive first-visit onboarding banner (install first, then notification prompt after dismissal)
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (typeof window === "undefined") return;

    const timer = window.setTimeout(() => {
      const standalone = isStandalonePwa();
      const installDismissed = localStorage.getItem(INSTALL_DISMISSED_KEY) === "1";
      const notifDismissed = localStorage.getItem(NOTIF_DISMISSED_KEY) === "1";

      if (!standalone && !installDismissed) {
        setBannerMode("install");
      } else if (!hasPushSubscription && !notifDismissed) {
        setBannerMode("notif");
      }
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [pathname, hasPushSubscription]);

  const dismissInstallBanner = () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    const notifDismissed = localStorage.getItem(NOTIF_DISMISSED_KEY) === "1";
    setBannerMode(!hasPushSubscription && !notifDismissed ? "notif" : "none");
  };

  const dismissNotifBanner = () => {
    localStorage.setItem(NOTIF_DISMISSED_KEY, "1");
    setBannerMode("none");
  };

  const triggerInstall = useCallback(async () => {
    if (isStandalonePwa()) return "unavailable";
    const deferred = deferredPromptRef.current;
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferredPromptRef.current = null;
      setCanInstallPrompt(false);
      localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
      setBannerMode("none");
      return outcome;
    }
    if (isIosDevice()) {
      setInstallModalOpen(true);
      return "ios-guide";
    }
    setInstallModalOpen(true);
    return "unavailable";
  }, []);

  const isQuranPage = pathname === "/quran";
  const isAdminPage = pathname.startsWith("/admin");

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        vapidConfigured,
        vapidPublicKey,
        hasPushSubscription,
        setHasPushSubscription,
        openNotificationModal: () => setNotifModalOpen(true),
        openInstallModal: () => setInstallModalOpen(true),
        canInstallPrompt,
        isIos,
        isStandalone,
        triggerInstall,
        showToast,
      }}
    >
      <div className="flex min-h-dvh flex-col">
        {/* Compact Top Header */}
        <header
          className="sticky top-0 z-40 border-b border-[#DDD4C1]/85 bg-[#F8F6EF]/92 backdrop-blur-md"
          style={{ paddingTop: "var(--safe-top)" }}
        >
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
            <Link
              href="/"
              className="flex min-w-0 items-center gap-2.5 focus:outline-none"
              aria-label="حليمة القرآن | صدقة جارية — الرئيسية"
            >
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#C5A66A]/65 bg-[#173D32] shadow-sm">
                <img
                  src="/images/mama-halima-logo.webp"
                  alt="شعار حليمة القرآن صدقة جارية"
                  className="h-full w-full object-cover"
                  width={40}
                  height={40}
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold leading-tight text-[#173D32]">
                  {APP_NAME}
                </p>
                <p className="truncate text-[11px] font-medium text-[#9F8145]">
                  {APP_SUBTITLE}
                </p>
              </div>
            </Link>

            {/* Desktop navigation */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#173D32]/8 text-[#173D32]"
                        : "text-[#5C6660] hover:bg-[#EAE3D5]/70 hover:text-[#173D32]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={active ? 2 : 1.6} />
                    <span>{item.label}</span>
                    {active && (
                      <span className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-[#C5A66A]" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right compact actions */}
            <div className="flex shrink-0 items-center gap-1.5">
              {!isStandalone && !isAdminPage && (
                <button
                  type="button"
                  onClick={() => triggerInstall()}
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-[#C5A66A]/45 bg-[#FDFCF8] px-3 text-xs font-medium text-[#173D32] transition hover:bg-[#EAE3D5]/60 sm:inline-flex"
                  title="أضف التطبيق إلى الشاشة الرئيسية"
                >
                  <Download className="h-3.5 w-3.5 text-[#9F8145]" strokeWidth={1.8} />
                  <span>تثبيت</span>
                </button>
              )}

              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] text-[#173D32] transition hover:bg-[#EAE3D5]/70"
                  aria-label="لوحة التحكم"
                  title="لوحة التحكم"
                >
                  <Shield className="h-4 w-4" strokeWidth={1.7} />
                </Link>
              )}

              <button
                type="button"
                onClick={() => setNotifModalOpen(true)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] text-[#173D32] transition hover:bg-[#EAE3D5]/70"
                aria-label="إعدادات التذكير اليومي"
                title="التذكير اليومي"
              >
                <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
                {hasPushSubscription && (
                  <span
                    className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-[#276B55] ring-2 ring-[#FDFCF8]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`mx-auto w-full flex-1 ${
            isQuranPage
              ? "max-w-4xl px-3 pb-28 pt-3 md:px-6 md:pb-12"
              : isAdminPage
                ? "max-w-5xl px-4 pb-28 pt-5 md:pb-14"
                : "max-w-3xl px-4 pb-28 pt-5 md:pb-12"
          }`}
        >
          {children}
        </main>

        {/* Subtle Footer on non-Quran pages */}
        {!isQuranPage && !isAdminPage && <Footer />}

        {/* First-visit Non-Intrusive Install Invitation Banner */}
        {bannerMode === "install" && (
          <div
            className="fixed inset-x-3 z-40 mx-auto max-w-md animate-soft-enter md:bottom-5 md:left-auto md:right-5"
            style={{ bottom: "calc(4.75rem + var(--safe-bottom))" }}
          >
            <div className="rounded-2xl border border-[#C5A66A]/45 bg-[#173D32] p-4 text-[#F8F6EF] shadow-xl">
              <div className="flex items-start gap-3">
                <img
                  src="/images/mama-halima-logo.webp"
                  alt="حليمة القرآن"
                  className="h-11 w-11 shrink-0 rounded-xl border border-[#C5A66A]/60 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">خلي حليمة القرآن دايمًا قريب منك</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#EAE3D5]/85">
                    ضيف التطبيق على شاشة موبايلك، وخلي الدعاء والقرآن أقرب ليك كل يوم.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissInstallBanner}
                  className="rounded-lg p-1 text-[#EAE3D5]/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerInstall()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C5A66A] px-3 py-2.5 text-xs font-semibold text-[#173D32] transition hover:bg-[#d3b67e]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>أضف التطبيق إلى الشاشة الرئيسية</span>
                </button>
                <button
                  type="button"
                  onClick={dismissInstallBanner}
                  className="rounded-xl border border-white/15 px-3 py-2.5 text-xs font-medium text-[#EAE3D5] transition hover:bg-white/10"
                >
                  لاحقًا
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Non-Intrusive Daily Push Notification Invitation Banner */}
        {bannerMode === "notif" && (
          <div
            className="fixed inset-x-3 z-40 mx-auto max-w-md animate-soft-enter md:bottom-5 md:left-auto md:right-5"
            style={{ bottom: "calc(4.75rem + var(--safe-bottom))" }}
          >
            <div className="surface-paper rounded-2xl p-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#173D32]/10 text-[#173D32]">
                  <Bell className="h-5 w-5" strokeWidth={1.7} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#173D32]">
                    خلي لك نصيب من الخير كل يوم
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C6660]">
                    هنفكرك كل يوم بدعوة وورد صغير من القرآن، علشان تفضل مشارك في الخير.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissNotifBanner}
                  className="rounded-lg p-1 text-[#5C6660] hover:bg-[#EAE3D5]"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dismissNotifBanner();
                    setNotifModalOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#173D32] px-3 py-2.5 text-xs font-semibold text-[#F8F6EF] transition hover:bg-[#276B55]"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>فعّل التذكير اليومي</span>
                </button>
                <button
                  type="button"
                  onClick={dismissNotifBanner}
                  className="rounded-xl border border-[#DDD4C1] px-3 py-2.5 text-xs font-medium text-[#5C6660] transition hover:bg-[#EAE3D5]/70"
                >
                  لاحقًا
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDD4C1] bg-[#FDFCF8]/95 backdrop-blur-md md:hidden"
          style={{ paddingBottom: "var(--safe-bottom)" }}
          aria-label="التنقل السفلي"
        >
          <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                    active ? "text-[#173D32]" : "text-[#5C6660]"
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C5A66A]" />
                  )}
                  <Icon
                    className={`h-[20px] w-[20px] ${active ? "text-[#173D32]" : "text-[#6D7771]"}`}
                    strokeWidth={active ? 2.1 : 1.55}
                  />
                  <span className={`truncate text-[10px] ${active ? "font-semibold" : "font-medium"}`}>
                    {item.label === "الختمة الجماعية"
                      ? "الختمة"
                      : item.label === "القرآن الكريم"
                        ? "القرآن"
                        : item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Modals */}
        <InstallPromptModal
          open={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          isIos={isIos}
          canInstallPrompt={canInstallPrompt}
          onNativeInstall={() => triggerInstall()}
        />

        <NotificationModal
          open={notifModalOpen}
          onClose={() => setNotifModalOpen(false)}
          vapidConfigured={vapidConfigured}
          vapidPublicKey={vapidPublicKey}
          hasSubscription={hasPushSubscription}
          onSubscriptionChange={setHasPushSubscription}
          onToast={showToast}
        />

        {/* Calm Feedback Toast */}
        {toast && (
          <div
            role="status"
            className="fixed left-1/2 z-50 -translate-x-1/2 animate-soft-enter"
            style={{ bottom: "calc(5.2rem + var(--safe-bottom))" }}
          >
            <div
              className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium shadow-lg ${
                toast.tone === "error"
                  ? "border-red-300 bg-[#5C1E1E] text-[#FDFCF8]"
                  : "border-[#C5A66A]/45 bg-[#173D32] text-[#F8F6EF]"
              }`}
            >
              {toast.tone === "default" && <Check className="h-3.5 w-3.5 text-[#C5A66A]" />}
              <span>{toast.message}</span>
            </div>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}
