"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { OrnamentDivider } from "@/components/OrnamentDivider";
import { formatDateAr, formatNumberAr, toArabicDigits } from "@/lib/constants";
import { loadQuranMeta } from "@/lib/quran-client";
import type { CommunityStats, KhatmaJuzRecord, KhatmaRecord, QuranMeta } from "@/lib/types";

export default function KhatmaPage() {
  const { user, showToast } = useAppContext();
  const [activeKhatma, setActiveKhatma] = useState<KhatmaRecord | null>(null);
  const [archivedKhatmas, setArchivedKhatmas] = useState<KhatmaRecord[]>([]);
  const [stats, setStats] = useState<CommunityStats | null>(null);
  const [quranMeta, setQuranMeta] = useState<QuranMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedJuz, setSelectedJuz] = useState<KhatmaJuzRecord | null>(null);
  const [readerName, setReaderName] = useState("");
  const [confirmRead, setConfirmRead] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [res, meta] = await Promise.all([
        fetch("/api/khatma", { cache: "no-store" }).then((r) => {
          if (!r.ok) throw new Error("تعذّر تحميل بيانات الختمة الجماعية");
          return r.json();
        }),
        loadQuranMeta().catch(() => null),
      ]);
      setActiveKhatma(res.activeKhatma ?? null);
      setArchivedKhatmas(res.archivedKhatmas ?? []);
      setStats(res.stats ?? null);
      setQuranMeta(meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (user?.display_name && !readerName) {
      setReaderName(user.display_name);
    }
  }, [user, readerName]);

  const runAction = async (action: "reserve" | "release" | "complete") => {
    if (!activeKhatma || !selectedJuz || busy) return;
    if (action === "complete" && !confirmRead) {
      showToast("يرجى تأكيد إتمام قراءة الجزء قبل التسجيل.", "error");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/khatma/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          khatma_id: activeKhatma.id,
          juz_number: selectedJuz.juz_number,
          action,
          reader_name: readerName.trim() || user?.display_name || "مشارك",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذّر تنفيذ الإجراء", "error");
        await loadData();
        return;
      }

      setActiveKhatma(data.activeKhatma ?? null);
      setArchivedKhatmas(data.archivedKhatmas ?? []);
      setStats(data.stats ?? null);
      setSelectedJuz(null);
      setConfirmRead(false);

      if (data.completedKhatma) {
        setCelebrationOpen(true);
      } else if (action === "reserve") {
        showToast(`تم حجز الجزء ${toArabicDigits(selectedJuz.juz_number)} باسمك. تقبل الله نيتك.`);
      } else if (action === "complete") {
        showToast(`جزاك الله خيرًا! سُجّل إتمام الجزء ${toArabicDigits(selectedJuz.juz_number)}.`);
      } else {
        showToast("تم تحرير الجزء ليكون متاحًا لمشارك آخر.");
      }
    } catch {
      showToast("حدث خطأ أثناء الاتصال بالخادم.", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 py-2" aria-busy="true">
        <div className="h-36 animate-pulse rounded-3xl bg-[#EAE3D5]/70" />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#EAE3D5]/60" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-paper rounded-3xl p-8 text-center">
        <p className="font-semibold text-[#173D32]">تعذّر تحميل الختمة الجماعية</p>
        <p className="mt-2 text-sm text-[#5C6660]">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setLoading(true);
            loadData();
          }}
          className="mt-4 rounded-xl bg-[#173D32] px-5 py-2.5 text-sm text-[#F8F6EF]"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const completed = activeKhatma?.completed_juz_count ?? 0;
  const reserved = activeKhatma?.reserved_juz_count ?? 0;
  const available = Math.max(0, 30 - completed - reserved);
  const progressPct = Math.round((completed / 30) * 100);

  return (
    <div className="space-y-6 animate-soft-enter">
      {/* Header Summary */}
      <section className="bg-islamic-dark rounded-3xl border border-[#C5A66A]/45 p-6 text-[#F8F6EF]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5CFA0]">
            <Layers className="h-4 w-4 text-[#C5A66A]" />
            <span>رحلة ختمة القرآن الجماعية</span>
          </div>
          {stats && (
            <span className="rounded-full border border-[#C5A66A]/40 bg-[#C5A66A]/15 px-3 py-0.5 text-[11px] font-medium text-[#F2E0B9]">
              الختمات المكتملة: {formatNumberAr(stats.completed_khatmas_count)}
            </span>
          )}
        </div>

        <h1 className="mt-3 font-display-ar text-2xl font-bold sm:text-3xl">
          {activeKhatma ? activeKhatma.title : "بانتظار بدء ختمة جماعية جديدة"}
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#EAE3D5]/85 sm:text-sm">
          هذه الختمة مستقلة تمامًا عن وردك الشخصي في المصحف. اختر جزءًا تنوي قراءته لروح ماما
          حليمة، وعندما تُتمّه سجّل إتمامه لتقترب الختمة الجماعية من الاكتمال بإذن الله.
        </p>

        {activeKhatma && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span>
                تمت قراءة{" "}
                <strong className="text-[#E5CFA0]">{toArabicDigits(completed)}</strong> من أصل{" "}
                {toArabicDigits(30)} جزءًا
              </span>
              <span className="font-semibold text-[#C5A66A]">{toArabicDigits(progressPct)}%</span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-valuenow={completed}
              aria-valuemin={0}
              aria-valuemax={30}
            >
              <div
                className="h-full rounded-full bg-[#C5A66A] transition-all duration-500"
                style={{ width: `${Math.max(progressPct, completed > 0 ? 4 : 0)}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-white/8 px-2 py-2">
                <p className="text-base font-bold text-[#F8F6EF]">{toArabicDigits(available)}</p>
                <p className="text-[10px] text-[#EAE3D5]/75">متاح للحجز</p>
              </div>
              <div className="rounded-xl bg-white/8 px-2 py-2">
                <p className="text-base font-bold text-[#E5CFA0]">{toArabicDigits(reserved)}</p>
                <p className="text-[10px] text-[#EAE3D5]/75">قيد القراءة</p>
              </div>
              <div className="rounded-xl bg-[#276B55]/55 px-2 py-2">
                <p className="text-base font-bold text-[#FDFCF8]">{toArabicDigits(completed)}</p>
                <p className="text-[10px] text-[#EAE3D5]/90">مكتمل</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#5C6660]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-[#DDD4C1] bg-[#FDFCF8]" />
          متاح
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C5A66A]" />
          قيد القراءة
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#276B55]" />
          مكتمل
        </span>
      </div>

      {/* 30 Juz Grid */}
      {activeKhatma?.juz && (
        <section className="grid grid-cols-3 gap-2.5 sm:grid-cols-5" aria-label="أجزاء القرآن الثلاثون">
          {activeKhatma.juz.map((j) => {
            const meta = quranMeta?.juz.find((x) => x.number === j.juz_number);
            const isCompleted = j.status === "completed";
            const isReserved = j.status === "reserved";

            return (
              <button
                key={j.juz_number}
                type="button"
                onClick={() => {
                  setSelectedJuz(j);
                  setConfirmRead(false);
                }}
                className={`group flex flex-col items-center justify-between rounded-2xl border p-3 text-center transition ${
                  isCompleted
                    ? "border-[#276B55] bg-[#173D32] text-[#F8F6EF]"
                    : isReserved
                      ? "border-[#C5A66A] bg-[#C5A66A]/14 text-[#173D32]"
                      : "border-[#DDD4C1] bg-[#FDFCF8] text-[#173D32] hover:border-[#276B55] hover:bg-[#F2ECE0]"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`text-[10px] font-medium ${
                      isCompleted ? "text-[#E5CFA0]" : "text-[#9F8145]"
                    }`}
                  >
                    جزء {toArabicDigits(j.juz_number)}
                  </span>
                  {isCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-[#C5A66A]" />}
                  {isReserved && <Clock className="h-3.5 w-3.5 text-[#9F8145]" />}
                </div>

                <p className="mt-1.5 font-display-ar text-sm font-bold leading-tight">
                  {meta ? meta.startSurahName.replace(/^سُورَةُ\s+/, "") : `الجزء ${toArabicDigits(j.juz_number)}`}
                </p>

                <span
                  className={`mt-2 w-full truncate rounded-lg px-1.5 py-0.5 text-[10px] font-medium ${
                    isCompleted
                      ? "bg-white/12 text-[#EAE3D5]"
                      : isReserved
                        ? "bg-[#C5A66A]/20 text-[#6F5829]"
                        : "bg-[#EAE3D5]/75 text-[#5C6660]"
                  }`}
                >
                  {isCompleted
                    ? j.reader_name || "مكتمل"
                    : isReserved
                      ? j.owner_is_self
                        ? "محجوز لك"
                        : j.reader_name || "محجوز"
                      : "متاح"}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {!activeKhatma && (
        <div className="surface-paper rounded-2xl p-6 text-center text-sm text-[#5C6660]">
          اكتملت الختمة السابقة بفضل الله، وبانتظار بدء ختمة جماعية جديدة من قِبل الإدارة.
        </div>
      )}

      {/* Archive of Completed Khatmas */}
      <section className="space-y-3 pt-2">
        <OrnamentDivider tone="muted" />
        <div className="flex items-center gap-2 text-[#173D32]">
          <Archive className="h-4 w-4 text-[#9F8145]" />
          <h2 className="text-base font-semibold">أرشيف الختمات المكتملة</h2>
        </div>

        {archivedKhatmas.length === 0 ? (
          <div className="surface-soft rounded-2xl p-5 text-center text-xs leading-relaxed text-[#5C6660]">
            لم تكتمل ختمة جماعية كاملة (30/30 جزءًا) بعد. عند تسجيل إتمام جميع الأجزاء الثلاثين
            ستُحفظ الختمة تلقائيًا هنا مع تاريخ اكتمالها.
          </div>
        ) : (
          <div className="space-y-2.5">
            {archivedKhatmas.map((k) => (
              <div
                key={k.id}
                className="surface-paper flex items-center justify-between rounded-2xl px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#276B55]/12 text-[#276B55]">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#173D32]">{k.title}</p>
                    <p className="text-xs text-[#5C6660]">
                      {k.completed_at ? `اكتملت في ${formatDateAr(k.completed_at)}` : "مكتملة"}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#276B55]/10 px-3 py-1 text-[11px] font-semibold text-[#173D32]">
                  ٣٠ / ٣٠
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Juz Action Modal */}
      {selectedJuz && activeKhatma && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#173D32]/50 p-3 backdrop-blur-[2px] sm:items-center"
          onClick={() => setSelectedJuz(null)}
        >
          <div
            className="surface-paper w-full max-w-md animate-soft-enter rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {(() => {
              const meta = quranMeta?.juz.find((x) => x.number === selectedJuz.juz_number);
              const isCompleted = selectedJuz.status === "completed";
              const isReservedByOther =
                selectedJuz.status === "reserved" && !selectedJuz.owner_is_self;
              const isReservedByMe =
                selectedJuz.status === "reserved" && selectedJuz.owner_is_self;

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-[#173D32]">
                        الجزء {toArabicDigits(selectedJuz.juz_number)}
                      </h3>
                      {meta && (
                        <p className="mt-0.5 text-xs text-[#5C6660]">
                          يبدأ من {meta.startSurahName} — آية {toArabicDigits(meta.startAyah)} (صفحة{" "}
                          {toArabicDigits(meta.startPage)})
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedJuz(null)}
                      className="rounded-lg p-1 text-[#5C6660] hover:bg-[#EAE3D5]"
                      aria-label="إغلاق"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4">
                    <Link
                      href={`/quran?juz=${selectedJuz.juz_number}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#276B55]/30 bg-[#276B55]/8 py-2.5 text-xs font-semibold text-[#173D32] hover:bg-[#276B55]/15"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>افتح بداية الجزء في المصحف الشريف</span>
                    </Link>
                  </div>

                  {isCompleted ? (
                    <div className="mt-4 rounded-2xl bg-[#276B55]/10 p-4 text-center text-xs leading-relaxed text-[#173D32]">
                      <CheckCircle2 className="mx-auto mb-1.5 h-6 w-6 text-[#276B55]" />
                      <p className="font-semibold">
                        تمت قراءة هذا الجزء وتقبّل الله من «{selectedJuz.reader_name || "مشارك"}»
                      </p>
                      {selectedJuz.completed_at && (
                        <p className="mt-1 text-[#5C6660]">
                          {formatDateAr(selectedJuz.completed_at)}
                        </p>
                      )}
                    </div>
                  ) : isReservedByOther && user?.role !== "admin" ? (
                    <div className="mt-4 rounded-2xl bg-[#C5A66A]/15 p-4 text-center text-xs leading-relaxed text-[#173D32]">
                      <Clock className="mx-auto mb-1.5 h-5 w-5 text-[#9F8145]" />
                      <p>
                        هذا الجزء قيد القراءة حاليًا بواسطة «
                        <strong>{selectedJuz.reader_name || "مشارك"}</strong>». يمكنك اختيار جزء آخر
                        متاح للمشاركة.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <div>
                        <label
                          htmlFor="khatma-reader-name"
                          className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#173D32]"
                        >
                          <User className="h-3.5 w-3.5 text-[#9F8145]" />
                          <span>اسم يظهر مع الجزء (اختياري)</span>
                        </label>
                        <input
                          id="khatma-reader-name"
                          type="text"
                          maxLength={40}
                          value={readerName}
                          onChange={(e) => setReaderName(e.target.value)}
                          placeholder="مشارك / فاعل خير"
                          className="w-full rounded-xl border border-[#DDD4C1] bg-[#FDFCF8] px-3 py-2 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
                        />
                      </div>

                      {selectedJuz.status === "available" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction("reserve")}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5A66A] bg-[#C5A66A]/15 py-2.5 text-sm font-semibold text-[#173D32] hover:bg-[#C5A66A]/25 disabled:opacity-60"
                        >
                          <Clock className="h-4 w-4 text-[#9F8145]" />
                          <span>احجز هذا الجزء للقراءة</span>
                        </button>
                      )}

                      <div className="rounded-2xl border border-[#EAE3D5] bg-[#F2ECE0]/70 p-3">
                        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#242A27]">
                          <input
                            type="checkbox"
                            checked={confirmRead}
                            onChange={(e) => setConfirmRead(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded accent-[#173D32]"
                          />
                          <span>
                            أقرّ بأنني أتممت قراءة الجزء{" "}
                            {toArabicDigits(selectedJuz.juz_number)} كاملًا بنيّة الصدقة الجارية على
                            روح ماما حليمة.
                          </span>
                        </label>
                        <button
                          type="button"
                          disabled={busy || !confirmRead}
                          onClick={() => runAction("complete")}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#173D32] py-2.5 text-sm font-semibold text-[#F8F6EF] transition hover:bg-[#276B55] disabled:opacity-50"
                        >
                          <Check className="h-4 w-4 text-[#C5A66A]" />
                          <span>تسجيل إتمام قراءة الجزء</span>
                        </button>
                      </div>

                      {(isReservedByMe || (selectedJuz.status === "reserved" && user?.role === "admin")) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction("release")}
                          className="w-full rounded-xl py-2 text-xs font-medium text-[#5C6660] hover:bg-[#EAE3D5]"
                        >
                          إلغاء الحجز وإتاحة الجزء للغير
                        </button>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Subtle Celebration Modal when ALL 30 Juz are actually completed */}
      {celebrationOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#173D32]/65 p-4 backdrop-blur-sm"
          onClick={() => setCelebrationOpen(false)}
        >
          <div
            className="bg-islamic-dark w-full max-w-md animate-soft-enter rounded-3xl border border-[#C5A66A] p-7 text-center text-[#F8F6EF] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#C5A66A] bg-[#C5A66A]/20 text-[#E5CFA0]">
              <Sparkles className="h-7 w-7" strokeWidth={1.6} />
            </div>
            <h2 className="font-display-ar text-2xl font-bold text-[#F2E0B9]">
              تقبل الله منكم — اكتملت ختمة جماعية
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#EAE3D5]/90">
              بفضل الله ثم مشاركتكم الطيبة أُتمّت جميع أجزاء القرآن الثلاثين في هذه الختمة. نسأل
              الله أن يجعلها نورًا ورحمةً ومغفرةً لماما حليمة ولجميع أموات المسلمين.
            </p>
            <button
              type="button"
              onClick={() => setCelebrationOpen(false)}
              className="mt-6 w-full rounded-xl bg-[#C5A66A] py-3 text-sm font-semibold text-[#173D32] hover:bg-[#d3b67e]"
            >
              اللهم آمين • متابعة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
