"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  List,
  Minus,
  Moon,
  Plus,
  Search,
  Share2,
  Sun,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { BISMILLAH_TEXT, JUZ_NAMES_AR, toArabicDigits } from "@/lib/constants";
import {
  copyText,
  readLocalProgress,
  shareOrCopyText,
  writeLocalProgress,
} from "@/lib/browser-helpers";
import { loadQuranFull, loadQuranMeta } from "@/lib/quran-client";
import type {
  QuranAyah,
  QuranBookmark,
  QuranFullData,
  QuranMeta,
  QuranSurahFull,
} from "@/lib/types";

type ReaderTheme = "light" | "sepia" | "dark";
type ViewMode = "page" | "surah";

interface SelectedAyah {
  surahNumber: number;
  surahName: string;
  ayah: QuranAyah;
}

const FONT_SIZE_KEY = "mh_quran_font_size";
const THEME_KEY = "mh_quran_theme";
const MODE_KEY = "mh_quran_view_mode";

function QuranReaderInner() {
  const searchParams = useSearchParams();
  const { showToast } = useAppContext();

  const [meta, setMeta] = useState<QuranMeta | null>(null);
  const [quran, setQuran] = useState<QuranFullData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("page");
  const [currentPage, setCurrentPage] = useState(1);
  const [currentSurahNum, setCurrentSurahNum] = useState(1);
  const [highlightAyah, setHighlightAyah] = useState<{ surah: number; ayah: number } | null>(null);

  const [fontSize, setFontSize] = useState(26);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>("light");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<"surah" | "juz" | "page">("surah");
  const [surahQuery, setSurahQuery] = useState("");
  const [pageJumpInput, setPageJumpInput] = useState("1");

  const [selectedAyah, setSelectedAyah] = useState<SelectedAyah | null>(null);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [loggingSession, setLoggingSession] = useState(false);

  const sessionStartRef = useRef<number>(Date.now());
  const pagesVisitedRef = useRef<Set<number>>(new Set());
  const saveTimerRef = useRef<number | null>(null);

  // Restore reader preferences
  useEffect(() => {
    try {
      const fs = Number(localStorage.getItem(FONT_SIZE_KEY));
      if (fs >= 18 && fs <= 40) setFontSize(fs);
      const t = localStorage.getItem(THEME_KEY) as ReaderTheme | null;
      if (t === "light" || t === "sepia" || t === "dark") setReaderTheme(t);
      const m = localStorage.getItem(MODE_KEY) as ViewMode | null;
      if (m === "page" || m === "surah") setViewMode(m);
    } catch {
      // ignore
    }
  }, []);

  // Load Quran dataset + initial position + bookmarks
  useEffect(() => {
    let active = true;
    const qpSurah = Number(searchParams.get("surah"));
    const qpAyah = Number(searchParams.get("ayah"));
    const qpPage = Number(searchParams.get("page"));
    const qpJuz = Number(searchParams.get("juz"));

    Promise.all([
      loadQuranMeta(),
      loadQuranFull(),
      fetch("/api/progress", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { progress: null }))
        .catch(() => ({ progress: null })),
      fetch("/api/bookmarks", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { bookmarks: [] }))
        .catch(() => ({ bookmarks: [] })),
    ])
      .then(([m, full, progRes, bmRes]) => {
        if (!active) return;
        setMeta(m);
        setQuran(full);
        setBookmarks(bmRes?.bookmarks || []);

        if (qpPage >= 1 && qpPage <= 604) {
          setCurrentPage(qpPage);
          setPageJumpInput(String(qpPage));
          const pMeta = m.pages[qpPage - 1];
          if (pMeta) setCurrentSurahNum(pMeta.surah);
          if (qpSurah >= 1 && qpAyah >= 1) {
            setHighlightAyah({ surah: qpSurah, ayah: qpAyah });
          }
        } else if (qpSurah >= 1 && qpSurah <= 114) {
          const s = full.surahs[qpSurah - 1];
          const targetAyah =
            s?.ayahs.find((a) => a.n === (qpAyah >= 1 ? qpAyah : 1)) || s?.ayahs[0];
          setCurrentSurahNum(qpSurah);
          if (targetAyah) {
            setCurrentPage(targetAyah.p);
            setPageJumpInput(String(targetAyah.p));
            if (qpAyah >= 1) setHighlightAyah({ surah: qpSurah, ayah: qpAyah });
          }
        } else if (qpJuz >= 1 && qpJuz <= 30) {
          const j = m.juz.find((x) => x.number === qpJuz);
          if (j) {
            setCurrentPage(j.startPage);
            setPageJumpInput(String(j.startPage));
            setCurrentSurahNum(j.startSurah);
          }
        } else {
          // Resume from newest saved position (server vs local)
          const local = readLocalProgress();
          const server = progRes?.progress;
          const chosen =
            local && server
              ? local.updated_at > server.updated_at
                ? local
                : server
              : server || local;
          if (chosen) {
            setCurrentPage(chosen.page_number);
            setPageJumpInput(String(chosen.page_number));
            setCurrentSurahNum(chosen.surah_number);
            setHighlightAyah({ surah: chosen.surah_number, ayah: chosen.ayah_number });
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "تعذّر تحميل نص المصحف الشريف");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  // Persist reading progress locally immediately & sync to server debounced
  const persistProgress = useCallback(
    (pos: { surah: number; ayah: number; page: number; juz: number }, announce = false) => {
      const payload = {
        surah_number: pos.surah,
        ayah_number: pos.ayah,
        page_number: pos.page,
        juz_number: pos.juz,
        updated_at: new Date().toISOString(),
      };
      writeLocalProgress(payload);

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        fetch("/api/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surah_number: pos.surah,
            ayah_number: pos.ayah,
            page_number: pos.page,
            juz_number: pos.juz,
          }),
        })
          .then((r) => {
            if (r.ok && announce) {
              setSavedNotice("تم حفظ موضع القراءة");
              setTimeout(() => setSavedNotice(null), 1800);
            }
          })
          .catch(() => undefined);
      }, announce ? 0 : 650);
    },
    []
  );

  // Build grouped segments for current Mushaf Page
  const pageSegments = useMemo(() => {
    if (!quran || viewMode !== "page") return [];
    const segments: { surah: QuranSurahFull; ayahs: QuranAyah[] }[] = [];
    for (const s of quran.surahs) {
      const matched = s.ayahs.filter((a) => a.p === currentPage);
      if (matched.length > 0) {
        segments.push({ surah: s, ayahs: matched });
      }
    }
    return segments;
  }, [quran, viewMode, currentPage]);

  const activeSurah = useMemo(() => {
    if (!quran) return null;
    return quran.surahs[currentSurahNum - 1] || null;
  }, [quran, currentSurahNum]);

  // Track pages visited & autosave position when changing page/surah
  useEffect(() => {
    if (!quran || loading) return;
    pagesVisitedRef.current.add(currentPage);

    if (viewMode === "page" && pageSegments.length > 0) {
      const firstSeg = pageSegments[0];
      const firstAyah = firstSeg.ayahs[0];
      persistProgress({
        surah: firstSeg.surah.number,
        ayah: firstAyah.n,
        page: currentPage,
        juz: firstAyah.j,
      });
      setCurrentSurahNum(firstSeg.surah.number);
      setPageJumpInput(String(currentPage));
    } else if (viewMode === "surah" && activeSurah) {
      const first = activeSurah.ayahs[0];
      if (first) {
        persistProgress({
          surah: activeSurah.number,
          ayah: first.n,
          page: first.p,
          juz: first.j,
        });
      }
    }
  }, [currentPage, currentSurahNum, viewMode, quran, loading, pageSegments, activeSurah, persistProgress]);

  const bookmarkSet = useMemo(() => {
    const s = new Set<string>();
    for (const b of bookmarks) s.add(`${b.surah_number}:${b.ayah_number}`);
    return s;
  }, [bookmarks]);

  const filteredSurahs = useMemo(() => {
    if (!meta) return [];
    const q = surahQuery.trim().toLowerCase();
    if (!q) return meta.surahs;
    return meta.surahs.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [meta, surahQuery]);

  const currentJuzNumber = useMemo(() => {
    if (viewMode === "page" && pageSegments[0]?.ayahs[0]) return pageSegments[0].ayahs[0].j;
    if (viewMode === "surah" && activeSurah?.ayahs[0]) return activeSurah.ayahs[0].j;
    return 1;
  }, [viewMode, pageSegments, activeSurah]);

  const currentSurahDisplayName = useMemo(() => {
    if (viewMode === "page" && pageSegments[0]) return pageSegments[0].surah.name;
    return activeSurah?.name || "";
  }, [viewMode, pageSegments, activeSurah]);

  const changeFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(40, Math.max(18, prev + delta));
      localStorage.setItem(FONT_SIZE_KEY, String(next));
      return next;
    });
  };

  const changeTheme = (t: ReaderTheme) => {
    setReaderTheme(t);
    localStorage.setItem(THEME_KEY, t);
  };

  const changeViewMode = (m: ViewMode) => {
    setViewMode(m);
    localStorage.setItem(MODE_KEY, m);
    if (m === "surah" && pageSegments[0]) {
      setCurrentSurahNum(pageSegments[0].surah.number);
    } else if (m === "page" && activeSurah?.ayahs[0]) {
      setCurrentPage(activeSurah.ayahs[0].p);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToPage = (page: number) => {
    const clamped = Math.min(604, Math.max(1, page));
    setCurrentPage(clamped);
    setViewMode("page");
    localStorage.setItem(MODE_KEY, "page");
    setPickerOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToSurah = (surahNum: number) => {
    if (!meta) return;
    const sMeta = meta.surahs[surahNum - 1];
    if (!sMeta) return;
    setCurrentSurahNum(surahNum);
    setCurrentPage(sMeta.startPage);
    setPickerOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleBookmark = async (sel: SelectedAyah) => {
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surah_number: sel.surahNumber,
          ayah_number: sel.ayah.n,
          page_number: sel.ayah.p,
          juz_number: sel.ayah.j,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setBookmarks(data.bookmarks || []);
      showToast(data.bookmarked ? "تم حفظ الآية في الإشارات المرجعية." : "تمت إزالة الإشارة المرجعية.");
    } catch {
      showToast("تعذّر تحديث الإشارة المرجعية.", "error");
    }
  };

  const handleCopyAyah = async (sel: SelectedAyah) => {
    const text = `﴿${sel.ayah.t}﴾\n[${sel.surahName}: ${sel.ayah.n}]`;
    const ok = await copyText(text);
    if (ok) showToast("تم نسخ الآية الكريمة.");
  };

  const handleShareAyah = async (sel: SelectedAyah) => {
    const text = `﴿${sel.ayah.t}﴾\n[${sel.surahName}: ${sel.ayah.n}]\nمن تطبيق: حليمة القرآن | صدقة جارية`;
    const url = `${window.location.origin}/quran?surah=${sel.surahNumber}&ayah=${sel.ayah.n}&page=${sel.ayah.p}`;
    const result = await shareOrCopyText({
      title: `${sel.surahName} — الآية ${sel.ayah.n}`,
      text,
      url,
    });
    if (result === "copied") showToast("تم نسخ الآية للمشاركة.");
  };

  const handleRecordSession = async () => {
    if (loggingSession) return;
    setLoggingSession(true);
    try {
      const surahNum =
        viewMode === "page" ? pageSegments[0]?.surah.number || currentSurahNum : currentSurahNum;
      const ayahs =
        viewMode === "page" ? pageSegments[0]?.ayahs || [] : activeSurah?.ayahs || [];
      const startAyah = ayahs[0]?.n ?? 1;
      const endAyah = ayahs[ayahs.length - 1]?.n ?? startAyah;
      const pagesCount = Math.max(1, pagesVisitedRef.current.size);
      const durationSeconds = Math.max(
        5,
        Math.round((Date.now() - sessionStartRef.current) / 1000)
      );
      const minuteBucket = Math.floor(Date.now() / 60000);
      const dedupKey = `s:${surahNum}:p:${currentPage}:b:${minuteBucket}`;

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surah_number: surahNum,
          start_ayah: startAyah,
          end_ayah: Math.max(startAyah, endAyah),
          pages_count: pagesCount,
          juz_number: currentJuzNumber,
          duration_seconds: durationSeconds,
          dedup_key: dedupKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      if (data.created) {
        pagesVisitedRef.current = new Set([currentPage]);
        sessionStartRef.current = Date.now();
        showToast("تقبل الله قراءتك! تم تسجيل جلسة القراءة في إنجازاتك وعداد الخير.");
      } else {
        showToast("تم تسجيل هذه الجلسة بالفعل.");
      }
    } catch {
      showToast("تعذّر تسجيل الجلسة الآن.", "error");
    } finally {
      setLoggingSession(false);
    }
  };

  const themeClasses: Record<
    ReaderTheme,
    { paper: string; text: string; meta: string; banner: string; border: string; highlight: string }
  > = {
    light: {
      paper: "bg-[#FDFCF8] border-[#DDD4C1]",
      text: "text-[#1E2421]",
      meta: "text-[#5C6660]",
      banner: "bg-[#F2ECE0] border-[#C5A66A]/55 text-[#173D32]",
      border: "border-[#EAE3D5]",
      highlight: "bg-[#C5A66A]/22 text-[#173D32]",
    },
    sepia: {
      paper: "bg-[#EFE7D6] border-[#D6C8AC]",
      text: "text-[#2A2218]",
      meta: "text-[#6B5D47]",
      banner: "bg-[#E5D9C1] border-[#B89755]/60 text-[#2E2414]",
      border: "border-[#D8CAB0]",
      highlight: "bg-[#173D32]/14 text-[#173D32]",
    },
    dark: {
      paper: "bg-[#111B17] border-[#263C34]",
      text: "text-[#ECE6D8]",
      meta: "text-[#9CB0A6]",
      banner: "bg-[#172822] border-[#C5A66A]/40 text-[#E5CFA0]",
      border: "border-[#23372F]",
      highlight: "bg-[#C5A66A]/24 text-[#F8F6EF]",
    },
  };

  const tc = themeClasses[readerTheme];

  if (loading) {
    return (
      <div className="space-y-3 py-4" aria-busy="true">
        <div className="h-12 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
        <div className="h-[62vh] animate-pulse rounded-3xl bg-[#EAE3D5]/60" />
      </div>
    );
  }

  if (error || !meta || !quran) {
    return (
      <div className="surface-paper rounded-3xl p-8 text-center">
        <p className="text-base font-semibold text-[#173D32]">تعذّر تحميل المصحف الشريف</p>
        <p className="mt-2 text-sm text-[#5C6660]">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-[#173D32] px-5 py-2.5 text-sm text-[#F8F6EF]"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Slim Reader Control Bar */}
      <div className="surface-paper sticky top-[4.2rem] z-30 flex items-center justify-between gap-2 rounded-2xl px-2.5 py-2 sm:px-3.5">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex min-w-0 items-center gap-2 rounded-xl bg-[#173D32]/6 px-3 py-2 text-right transition hover:bg-[#173D32]/12"
        >
          <List className="h-4 w-4 shrink-0 text-[#173D32]" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#173D32] sm:text-sm">
              {currentSurahDisplayName}
            </p>
            <p className="truncate text-[10px] text-[#5C6660]">
              الجزء {toArabicDigits(currentJuzNumber)} • ص {toArabicDigits(currentPage)}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <div className="hidden rounded-xl border border-[#DDD4C1] bg-[#F8F6EF] p-0.5 sm:flex">
            <button
              type="button"
              onClick={() => changeViewMode("page")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                viewMode === "page" ? "bg-[#173D32] text-[#F8F6EF]" : "text-[#5C6660]"
              }`}
            >
              صفحة
            </button>
            <button
              type="button"
              onClick={() => changeViewMode("surah")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                viewMode === "surah" ? "bg-[#173D32] text-[#F8F6EF]" : "text-[#5C6660]"
              }`}
            >
              سورة
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-2.5 text-xs font-semibold text-[#173D32] hover:bg-[#EAE3D5]/70"
            aria-label="إعدادات القراءة"
          >
            <span>ع</span>
            {readerTheme === "dark" ? (
              <Moon className="h-3.5 w-3.5 text-[#9F8145]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[#9F8145]" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Font & Theme Settings Panel */}
      {settingsOpen && (
        <div className="surface-paper animate-soft-enter rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Font size */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#5C6660]">حجم الخط:</span>
              <button
                type="button"
                onClick={() => changeFontSize(-2)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] text-[#173D32]"
                aria-label="تصغير الخط"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[2.5rem] text-center text-xs font-semibold text-[#173D32]">
                {toArabicDigits(fontSize)}
              </span>
              <button
                type="button"
                onClick={() => changeFontSize(2)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] text-[#173D32]"
                aria-label="تكبير الخط"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Reading theme */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => changeTheme("light")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  readerTheme === "light"
                    ? "border-[#173D32] bg-[#173D32] text-[#F8F6EF]"
                    : "border-[#DDD4C1] bg-[#FDFCF8] text-[#242A27]"
                }`}
              >
                نهاري
              </button>
              <button
                type="button"
                onClick={() => changeTheme("sepia")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  readerTheme === "sepia"
                    ? "border-[#173D32] bg-[#173D32] text-[#F8F6EF]"
                    : "border-[#D6C8AC] bg-[#EFE7D6] text-[#2A2218]"
                }`}
              >
                دافئ
              </button>
              <button
                type="button"
                onClick={() => changeTheme("dark")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  readerTheme === "dark"
                    ? "border-[#C5A66A] bg-[#111B17] text-[#ECE6D8]"
                    : "border-[#DDD4C1] bg-[#111B17]/85 text-[#ECE6D8]"
                }`}
              >
                ليلي
              </button>
            </div>

            {/* Mobile View Mode Switch */}
            <div className="flex w-full items-center gap-1.5 sm:hidden">
              <span className="text-xs font-medium text-[#5C6660]">طريقة العرض:</span>
              <button
                type="button"
                onClick={() => changeViewMode("page")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                  viewMode === "page"
                    ? "bg-[#173D32] text-[#F8F6EF]"
                    : "border border-[#DDD4C1] text-[#5C6660]"
                }`}
              >
                صفحات المصحف
              </button>
              <button
                type="button"
                onClick={() => changeViewMode("surah")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                  viewMode === "surah"
                    ? "bg-[#173D32] text-[#F8F6EF]"
                    : "border border-[#DDD4C1] text-[#5C6660]"
                }`}
              >
                السورة كاملة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mushaf Reading Canvas */}
      <article
        className={`min-h-[60vh] rounded-3xl border px-4 py-6 transition-colors duration-200 sm:px-9 sm:py-8 ${tc.paper}`}
      >
        {/* Top Mushaf folio metadata */}
        <div className={`mb-5 flex items-center justify-between border-b pb-3 text-xs ${tc.border} ${tc.meta}`}>
          <span>{JUZ_NAMES_AR[currentJuzNumber] || `الجزء ${toArabicDigits(currentJuzNumber)}`}</span>
          {savedNotice ? (
            <span className="inline-flex items-center gap-1 font-medium text-[#276B55]">
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </span>
          ) : (
            <span>اضغط على أي آية لحفظها أو مشاركتها</span>
          )}
          <span>
            {viewMode === "page"
              ? `صفحة ${toArabicDigits(currentPage)} من ٦٠٤`
              : `${activeSurah?.revelationType || ""} • ${toArabicDigits(activeSurah?.ayahs.length || 0)} آية`}
          </span>
        </div>

        {/* Page View */}
        {viewMode === "page" &&
          pageSegments.map((seg) => {
            const startsHere = seg.ayahs[0]?.n === 1;
            const showBismillahHeader =
              startsHere && seg.surah.number !== 1 && seg.surah.number !== 9;

            return (
              <section key={seg.surah.number} className="mb-6 last:mb-0">
                {startsHere && (
                  <div className={`mb-5 rounded-2xl border px-4 py-3 text-center ${tc.banner}`}>
                    <h1 className="font-display-ar text-xl font-bold sm:text-2xl">
                      {seg.surah.name}
                    </h1>
                    <p className={`mt-0.5 text-[11px] ${tc.meta}`}>
                      {seg.surah.revelationType} • {toArabicDigits(seg.surah.ayahs.length)} آية
                    </p>
                  </div>
                )}

                {showBismillahHeader && (
                  <p
                    className={`font-quran mb-5 text-center leading-loose ${tc.text}`}
                    style={{ fontSize: `${Math.max(22, fontSize - 2)}px` }}
                  >
                    {BISMILLAH_TEXT}
                  </p>
                )}

                <div
                  className={`font-quran text-justify leading-[2.38] ${tc.text}`}
                  style={{ fontSize: `${fontSize}px`, textAlignLast: "center" }}
                >
                  {seg.ayahs.map((ayah) => {
                    const key = `${seg.surah.number}:${ayah.n}`;
                    const isHighlighted =
                      highlightAyah?.surah === seg.surah.number &&
                      highlightAyah?.ayah === ayah.n;
                    const isSelected =
                      selectedAyah?.surahNumber === seg.surah.number &&
                      selectedAyah?.ayah.n === ayah.n;
                    const isBookmarked = bookmarkSet.has(key);

                    return (
                      <span
                        key={key}
                        onClick={() =>
                          setSelectedAyah({
                            surahNumber: seg.surah.number,
                            surahName: seg.surah.name,
                            ayah,
                          })
                        }
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedAyah({
                              surahNumber: seg.surah.number,
                              surahName: seg.surah.name,
                              ayah,
                            });
                          }
                        }}
                        className={`cursor-pointer rounded-md px-0.5 transition-colors ${
                          isSelected || isHighlighted ? tc.highlight : "hover:bg-[#C5A66A]/12"
                        }`}
                      >
                        {ayah.t}
                        <span
                          className={`ayah-marker ${
                            isBookmarked ? "border-[#C5A66A] bg-[#C5A66A]/25 opacity-100" : ""
                          }`}
                          title={isBookmarked ? "آية محفوظة بإشارة مرجعية" : `الآية ${ayah.n}`}
                        >
                          {toArabicDigits(ayah.n)}
                        </span>{" "}
                      </span>
                    );
                  })}
                </div>
              </section>
            );
          })}

        {/* Continuous Surah View */}
        {viewMode === "surah" && activeSurah && (
          <section>
            <div className={`mb-5 rounded-2xl border px-4 py-4 text-center ${tc.banner}`}>
              <h1 className="font-display-ar text-2xl font-bold">{activeSurah.name}</h1>
              <p className={`mt-1 text-xs ${tc.meta}`}>
                {activeSurah.revelationType} • {toArabicDigits(activeSurah.ayahs.length)} آية
              </p>
            </div>

            {activeSurah.number !== 1 && activeSurah.number !== 9 && (
              <p
                className={`font-quran mb-6 text-center leading-loose ${tc.text}`}
                style={{ fontSize: `${Math.max(22, fontSize - 2)}px` }}
              >
                {BISMILLAH_TEXT}
              </p>
            )}

            <div
              className={`font-quran text-justify leading-[2.38] ${tc.text}`}
              style={{ fontSize: `${fontSize}px`, textAlignLast: "center" }}
            >
              {activeSurah.ayahs.map((ayah) => {
                const key = `${activeSurah.number}:${ayah.n}`;
                const isHighlighted =
                  highlightAyah?.surah === activeSurah.number &&
                  highlightAyah?.ayah === ayah.n;
                const isSelected =
                  selectedAyah?.surahNumber === activeSurah.number &&
                  selectedAyah?.ayah.n === ayah.n;
                const isBookmarked = bookmarkSet.has(key);

                return (
                  <span
                    key={key}
                    onClick={() =>
                      setSelectedAyah({
                        surahNumber: activeSurah.number,
                        surahName: activeSurah.name,
                        ayah,
                      })
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedAyah({
                          surahNumber: activeSurah.number,
                          surahName: activeSurah.name,
                          ayah,
                        });
                      }
                    }}
                    className={`cursor-pointer rounded-md px-0.5 transition-colors ${
                      isSelected || isHighlighted ? tc.highlight : "hover:bg-[#C5A66A]/12"
                    }`}
                  >
                    {ayah.t}
                    <span
                      className={`ayah-marker ${
                        isBookmarked ? "border-[#C5A66A] bg-[#C5A66A]/25 opacity-100" : ""
                      }`}
                    >
                      {toArabicDigits(ayah.n)}
                    </span>{" "}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom Mushaf Attribution */}
        <p className={`mt-8 border-t pt-4 text-center text-[11px] ${tc.border} ${tc.meta}`}>
          النص القرآني بالرسم العثماني — مصدر موثوق: {quran.source}
        </p>
      </article>

      {/* Bottom Navigation & Session Logging */}
      <div className="surface-paper flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
        {viewMode === "page" ? (
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDD4C1] px-3 py-2 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
              <span>السابقة</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(pageJumpInput);
                if (parsed >= 1 && parsed <= 604) goToPage(parsed);
              }}
              className="flex items-center gap-1.5"
            >
              <label htmlFor="page-jump" className="sr-only">
                رقم الصفحة
              </label>
              <input
                id="page-jump"
                type="number"
                min={1}
                max={604}
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className="w-16 rounded-lg border border-[#DDD4C1] bg-[#FDFCF8] px-2 py-1.5 text-center text-xs font-semibold text-[#173D32]"
              />
              <span className="text-[11px] text-[#5C6660]">/ 604</span>
            </form>

            <button
              type="button"
              disabled={currentPage >= 604}
              onClick={() => goToPage(currentPage + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDD4C1] px-3 py-2 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70 disabled:opacity-40"
            >
              <span>التالية</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <button
              type="button"
              disabled={currentSurahNum <= 1}
              onClick={() => goToSurah(currentSurahNum - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDD4C1] px-3 py-2 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
              <span>السورة السابقة</span>
            </button>
            <button
              type="button"
              disabled={currentSurahNum >= 114}
              onClick={() => goToSurah(currentSurahNum + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDD4C1] px-3 py-2 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70 disabled:opacity-40"
            >
              <span>السورة التالية</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={loggingSession}
          onClick={handleRecordSession}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173D32] px-4 py-2.5 text-xs font-semibold text-[#F8F6EF] transition hover:bg-[#276B55] disabled:opacity-60"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#C5A66A]" />
          <span>{loggingSession ? "جاري التسجيل..." : "تمت قراءة الورد — سجّل الجلسة"}</span>
        </button>
      </div>

      {/* Surah / Juz / Page Picker Drawer */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#173D32]/50 p-2 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="surface-paper flex max-h-[82dvh] w-full max-w-lg flex-col rounded-3xl p-4 sm:p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between gap-2 pb-3">
              <h2 className="text-base font-semibold text-[#173D32]">فهرس المصحف الشريف</h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1.5 text-[#5C6660] hover:bg-[#EAE3D5]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#F2ECE0] p-1">
              {[
                { id: "surah", label: "السور (114)" },
                { id: "juz", label: "الأجزاء (30)" },
                { id: "page", label: "الصفحات (604)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPickerTab(tab.id as "surah" | "juz" | "page")}
                  className={`rounded-lg py-2 text-xs font-medium transition ${
                    pickerTab === tab.id
                      ? "bg-[#173D32] text-[#F8F6EF]"
                      : "text-[#5C6660] hover:text-[#173D32]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {pickerTab === "surah" && (
              <>
                <div className="relative mb-3">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6660]" />
                  <input
                    type="search"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder="ابحث باسم السورة أو رقمها..."
                    className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] py-2.5 pl-3 pr-9 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
                  />
                </div>
                <div className="flex-1 space-y-1 overflow-y-auto pl-1">
                  {filteredSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => goToSurah(s.number)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right transition ${
                        currentSurahNum === s.number
                          ? "bg-[#173D32]/10 text-[#173D32]"
                          : "hover:bg-[#EAE3D5]/70"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAE3D5] text-xs font-semibold text-[#173D32]">
                          {toArabicDigits(s.number)}
                        </span>
                        <div>
                          <p className="font-display-ar text-base font-bold text-[#173D32]">
                            {s.name}
                          </p>
                          <p className="text-[11px] text-[#5C6660]">
                            {s.revelationType} • {toArabicDigits(s.ayahCount)} آية
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#9F8145]">
                        ص {toArabicDigits(s.startPage)}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {pickerTab === "juz" && (
              <div className="grid flex-1 grid-cols-2 gap-2 overflow-y-auto pl-1 sm:grid-cols-3">
                {meta.juz.map((j) => (
                  <button
                    key={j.number}
                    type="button"
                    onClick={() => goToPage(j.startPage)}
                    className={`rounded-xl border p-3 text-right transition ${
                      currentJuzNumber === j.number
                        ? "border-[#173D32] bg-[#173D32]/8"
                        : "border-[#EAE3D5] bg-[#FDFCF8] hover:border-[#C5A66A]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#173D32]">
                      الجزء {toArabicDigits(j.number)}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-[#5C6660]">
                      {j.startSurahName} • آية {toArabicDigits(j.startAyah)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#9F8145]">
                      ص {toArabicDigits(j.startPage)}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {pickerTab === "page" && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#5C6660]">
                  انتقل مباشرة إلى أي صفحة من صفحات المصحف الشريف (1 إلى 604):
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={pageJumpInput}
                    onChange={(e) => setPageJumpInput(e.target.value)}
                    className="flex-1 rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-4 py-2.5 text-center text-base font-semibold text-[#173D32]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const p = Number(pageJumpInput);
                      if (p >= 1 && p <= 604) goToPage(p);
                    }}
                    className="rounded-xl bg-[#173D32] px-5 py-2.5 text-sm font-semibold text-[#F8F6EF]"
                  >
                    انتقال
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 50, 106, 187, 293, 367, 440, 502, 562, 582, 604].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToPage(p)}
                      className="rounded-lg border border-[#DDD4C1] bg-[#F2ECE0] px-3 py-1.5 text-xs text-[#173D32] hover:bg-[#EAE3D5]"
                    >
                      ص {toArabicDigits(p)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ayah Action Bottom Sheet */}
      {selectedAyah && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#173D32]/40 p-3 backdrop-blur-[1px] sm:items-center"
          onClick={() => setSelectedAyah(null)}
        >
          <div
            className="surface-paper w-full max-w-md animate-soft-enter rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#173D32]">
                  {selectedAyah.surahName} — الآية {toArabicDigits(selectedAyah.ayah.n)}
                </p>
                <p className="text-xs text-[#5C6660]">
                  صفحة {toArabicDigits(selectedAyah.ayah.p)} • الجزء{" "}
                  {toArabicDigits(selectedAyah.ayah.j)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAyah(null)}
                className="rounded-lg p-1 text-[#5C6660] hover:bg-[#EAE3D5]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="font-quran mt-3 max-h-32 overflow-y-auto rounded-2xl bg-[#F2ECE0] p-3 text-center text-lg leading-[2.2] text-[#173D32]">
              ﴿{selectedAyah.ayah.t}﴾
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  persistProgress(
                    {
                      surah: selectedAyah.surahNumber,
                      ayah: selectedAyah.ayah.n,
                      page: selectedAyah.ayah.p,
                      juz: selectedAyah.ayah.j,
                    },
                    true
                  );
                  setHighlightAyah({
                    surah: selectedAyah.surahNumber,
                    ayah: selectedAyah.ayah.n,
                  });
                  showToast("تم حفظ موضع التوقف بنجاح.");
                  setSelectedAyah(null);
                }}
                className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#173D32] py-2.5 text-sm font-semibold text-[#F8F6EF] hover:bg-[#276B55]"
              >
                <Check className="h-4 w-4 text-[#C5A66A]" />
                <span>احفظ موضع التوقف عند هذه الآية</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleBookmark(selectedAyah)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD4C1] py-2.5 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70"
              >
                {bookmarkSet.has(`${selectedAyah.surahNumber}:${selectedAyah.ayah.n}`) ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[#276B55]" />
                    <span>إزالة الإشارة</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    <span>إشارة مرجعية</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleCopyAyah(selectedAyah);
                  setSelectedAyah(null);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD4C1] py-2.5 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70"
              >
                <Copy className="h-4 w-4" />
                <span>نسخ الآية</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleShareAyah(selectedAyah);
                  setSelectedAyah(null);
                }}
                className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD4C1] py-2.5 text-xs font-medium text-[#173D32] hover:bg-[#EAE3D5]/70"
              >
                <Share2 className="h-4 w-4" />
                <span>مشاركة الآية</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuranPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 py-4">
          <div className="h-12 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
          <div className="h-[60vh] animate-pulse rounded-3xl bg-[#EAE3D5]/60" />
        </div>
      }
    >
      <QuranReaderInner />
    </Suspense>
  );
}
