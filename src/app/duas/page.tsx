"use client";

import { useEffect, useMemo, useState } from "react";
import { HeartHandshake, Search } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DuaCard } from "@/components/DuaCard";
import { DUA_CATEGORIES } from "@/lib/constants";
import type { DuaCategory, DuaItem } from "@/lib/types";

export default function DuasPage() {
  const { showToast } = useAppContext();
  const [duas, setDuas] = useState<DuaItem[]>([]);
  const [todayDua, setTodayDua] = useState<DuaItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<DuaCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/duas", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("تعذّر تحميل الأدعية");
        return r.json();
      })
      .then((data) => {
        setDuas(data.duas || []);
        setTodayDua(data.todayDua || null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    return duas.filter((d) => {
      if (activeCategory !== "all" && d.category !== activeCategory) return false;
      if (q && !d.text_ar.includes(q) && !d.reference.includes(q) && !(d.title || "").includes(q)) {
        return false;
      }
      return true;
    });
  }, [duas, activeCategory, query]);

  return (
    <div className="space-y-5 animate-soft-enter">
      {/* Header */}
      <section className="px-1">
        <div className="flex items-center gap-2 text-xs font-medium text-[#9F8145]">
          <HeartHandshake className="h-4 w-4" />
          <span>مكتبة الأدعية والأذكار الموثقة</span>
        </div>
        <h1 className="mt-1 font-display-ar text-2xl font-bold text-[#173D32] sm:text-3xl">
          الأدعية والأذكار
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6660] sm:text-sm">
          مجموعة مختارة من الآيات القرآنية والأحاديث الصحيحة والأدعية المأثورة، مع تمييز واضح لمصدر
          كل دعاء.
        </p>
      </section>

      {/* Featured Daily Dua */}
      {todayDua && activeCategory === "all" && !query.trim() && (
        <DuaCard dua={todayDua} featured onToast={showToast} />
      )}

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6660]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في الأدعية أو المرجع..."
            className="w-full rounded-2xl border border-[#DDD4C1] bg-[#FDFCF8] py-2.5 pl-4 pr-10 text-sm text-[#242A27] focus:border-[#276B55] focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
              activeCategory === "all"
                ? "bg-[#173D32] text-[#F8F6EF]"
                : "border border-[#DDD4C1] bg-[#FDFCF8] text-[#5C6660] hover:text-[#173D32]"
            }`}
          >
            الكل
          </button>
          {DUA_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeCategory === cat.id
                  ? "bg-[#173D32] text-[#F8F6EF]"
                  : "border border-[#DDD4C1] bg-[#FDFCF8] text-[#5C6660] hover:text-[#173D32]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          <div className="h-36 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
          <div className="h-36 animate-pulse rounded-2xl bg-[#EAE3D5]/70" />
        </div>
      ) : error ? (
        <div className="surface-paper rounded-2xl p-6 text-center text-sm text-[#5C6660]">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-soft rounded-2xl p-8 text-center text-sm text-[#5C6660]">
          لا توجد أدعية مطابقة لبحثك حاليًا.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((dua) => (
            <DuaCard key={dua.id} dua={dua} onToast={showToast} />
          ))}
        </div>
      )}
    </div>
  );
}
