"use client";

import { useState } from "react";
import { BookOpen, Check, Copy, HeartHandshake, Share2 } from "lucide-react";
import { DUA_CATEGORY_LABELS, DUA_SOURCE_TYPE_LABELS, formatNumberAr } from "@/lib/constants";
import { copyText, shareOrCopyText } from "@/lib/browser-helpers";
import type { DuaItem } from "@/lib/types";

export function DuaCard({
  dua,
  featured = false,
  onPrayed,
  onToast,
}: {
  dua: DuaItem;
  featured?: boolean;
  onPrayed?: (duaId: string, prayersCount: number, alreadyPrayed: boolean) => void;
  onToast: (msg: string, tone?: "default" | "error") => void;
}) {
  const [copied, setCopied] = useState(false);
  const [praying, setPraying] = useState(false);
  const [localCount, setLocalCount] = useState(dua.prayers_count);
  const [prayedToday, setPrayedToday] = useState(Boolean(dua.prayed_today));

  const shareText = `${dua.text_ar}\n\n— ${dua.reference}\nمن تطبيق: حليمة القرآن | صدقة جارية`;

  const handleCopy = async () => {
    const ok = await copyText(shareText);
    if (ok) {
      setCopied(true);
      onToast("تم نسخ الدعاء.");
      setTimeout(() => setCopied(false), 1800);
    } else {
      onToast("تعذّر النسخ، يمكنك تحديد النص يدويًا.", "error");
    }
  };

  const handleShare = async () => {
    const result = await shareOrCopyText({
      title: dua.title || "دعاء لماما حليمة",
      text: shareText,
      url: typeof window !== "undefined" ? `${window.location.origin}/duas` : undefined,
    });
    if (result === "copied") onToast("تم نسخ الدعاء للمشاركة.");
  };

  const handlePray = async () => {
    if (praying || prayedToday) return;
    setPraying(true);
    try {
      const res = await fetch(`/api/duas/${encodeURIComponent(dua.id)}/pray`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر تسجيل الدعاء");
      setLocalCount(Number(data.prayersCount ?? localCount + 1));
      setPrayedToday(true);
      onPrayed?.(dua.id, Number(data.prayersCount ?? localCount + 1), Boolean(data.alreadyPrayed));
      onToast(data.alreadyPrayed ? "سُجّلت مشاركتك في هذا الدعاء اليوم." : "تقبل الله دعاءك، اللهم آمين.");
    } catch {
      onToast("تعذّر تسجيل المشاركة حاليًا.", "error");
    } finally {
      setPraying(false);
    }
  };

  const textStyle =
    dua.source_type === "quran"
      ? "font-quran leading-[2.35]"
      : "font-display-ar leading-[2.05]";

  if (featured) {
    return (
      <article className="bg-islamic-dark relative overflow-hidden rounded-3xl border border-[#C5A66A]/45 p-6 text-[#F8F6EF] shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A66A]/55 bg-[#C5A66A]/15 px-3 py-1 text-[11px] font-medium text-[#E5CFA0]">
            دعوة اليوم
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#EAE3D5]/75">
            <BookOpen className="h-3.5 w-3.5 text-[#C5A66A]" strokeWidth={1.6} />
            {DUA_SOURCE_TYPE_LABELS[dua.source_type]}
          </span>
        </div>

        <h2 className="mt-4 text-sm font-medium text-[#C5A66A]">دعاء اليوم لماما حليمة</h2>

        <p className={`mt-4 text-xl text-[#FDFCF8] sm:text-2xl ${textStyle}`}>
          {dua.source_type === "quran" ? `﴿${dua.text_ar}﴾` : dua.text_ar}
        </p>

        <p className="mt-4 text-xs leading-relaxed text-[#EAE3D5]/75">{dua.reference}</p>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={handlePray}
            disabled={praying}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none sm:px-5 ${
              prayedToday
                ? "border border-[#C5A66A]/60 bg-[#C5A66A]/20 text-[#F2E0B9]"
                : "bg-[#C5A66A] text-[#173D32] hover:bg-[#d3b67e]"
            }`}
          >
            <HeartHandshake className="h-4 w-4" strokeWidth={1.8} />
            <span>{prayedToday ? "آمين — تم التسجيل" : "آمين • شارك بالدعاء"}</span>
            {localCount > 0 && (
              <span className="rounded-full bg-[#173D32]/15 px-2 py-0.5 text-[11px]">
                {formatNumberAr(localCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#F8F6EF] transition hover:bg-white/15"
            aria-label="نسخ الدعاء"
          >
            {copied ? <Check className="h-4 w-4 text-[#C5A66A]" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? "تم النسخ" : "نسخ"}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#F8F6EF] transition hover:bg-white/15"
            aria-label="مشاركة الدعاء"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة</span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="surface-paper rounded-2xl p-5 transition-colors hover:border-[#C5A66A]/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#173D32]/8 px-2.5 py-0.5 text-[11px] font-medium text-[#173D32]">
            {DUA_SOURCE_TYPE_LABELS[dua.source_type]}
          </span>
          <span className="text-[11px] text-[#5C6660]">{DUA_CATEGORY_LABELS[dua.category]}</span>
        </div>
        {dua.title && <h3 className="text-xs font-semibold text-[#9F8145]">{dua.title}</h3>}
      </div>

      <p className={`mt-3.5 text-[19px] text-[#242A27] sm:text-xl ${textStyle}`}>
        {dua.source_type === "quran" ? `﴿${dua.text_ar}﴾` : dua.text_ar}
      </p>

      <p className="mt-3 text-xs leading-relaxed text-[#5C6660]">{dua.reference}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE3D5] pt-3.5">
        <button
          type="button"
          onClick={handlePray}
          disabled={praying}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            prayedToday
              ? "bg-[#276B55]/12 text-[#173D32]"
              : "bg-[#173D32] text-[#F8F6EF] hover:bg-[#276B55]"
          }`}
        >
          <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{prayedToday ? "آمين ✓" : "آمين"}</span>
          {localCount > 0 && <span className="opacity-80">({formatNumberAr(localCount)})</span>}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C1] px-2.5 py-1.5 text-xs text-[#5C6660] transition hover:bg-[#EAE3D5]/70 hover:text-[#173D32]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#276B55]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "نُسخ" : "نسخ"}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C1] px-2.5 py-1.5 text-xs text-[#5C6660] transition hover:bg-[#EAE3D5]/70 hover:text-[#173D32]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>مشاركة</span>
          </button>
        </div>
      </div>
    </article>
  );
}
