import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "public", "data");
const API_URL = "https://api.alquran.cloud/v1/quran/quran-uthmani";

// Exact leading Bismillah string used by AlQuran Cloud / Tanzil Uthmani at ayah 1 of surahs 2..114 (excluding 9)
const BISMILLAH_PREFIXES = [
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ",
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ",
  "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ",
];

function stripLeadingBismillah(surahNumber, ayahNumber, rawText) {
  const cleaned = rawText.replace(/^\uFEFF/, "").trim();
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) {
    return cleaned;
  }
  for (const prefix of BISMILLAH_PREFIXES) {
    if (cleaned.startsWith(prefix)) {
      return cleaned.slice(prefix.length).trim();
    }
  }
  // Fallback: check exact normalized first 4 space-separated words if they match Bismillah
  const parts = cleaned.split(" ");
  const stripped = parts.slice(0, 4).join(" ").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/\u0671/g, "ا");
  if (stripped === "بسم الله الرحمن الرحيم" && parts.length > 4) {
    return parts.slice(4).join(" ").trim();
  }
  throw new Error(`Could not verify leading Bismillah for Surah ${surahNumber}: "${cleaned.slice(0, 80)}"`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log("Fetching verified Uthmani Quran text from AlQuran Cloud (Tanzil Uthmani)...");
  const res = await fetch(API_URL, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`Failed to fetch Quran API: HTTP ${res.status}`);
  }
  const payload = await res.json();
  if (payload.code !== 200 || !Array.isArray(payload.data?.surahs)) {
    throw new Error("Unexpected payload format from AlQuran Cloud API.");
  }

  const rawSurahs = payload.data.surahs;
  if (rawSurahs.length !== 114) {
    throw new Error(`Expected 114 surahs, got ${rawSurahs.length}`);
  }

  let totalAyahs = 0;
  const pageSet = new Set();
  const juzMap = new Map();
  const surahsMeta = [];
  const compactSurahs = [];

  for (const s of rawSurahs) {
    const firstAyah = s.ayahs[0];
    const lastAyah = s.ayahs[s.ayahs.length - 1];

    const ayahs = s.ayahs.map((a) => {
      totalAyahs += 1;
      pageSet.add(a.page);

      if (!juzMap.has(a.juz)) {
        juzMap.set(a.juz, {
          number: a.juz,
          startSurah: s.number,
          startSurahName: s.name,
          startAyah: a.numberInSurah,
          startPage: a.page,
        });
      }

      const text = stripLeadingBismillah(s.number, a.numberInSurah, a.text);
      return {
        n: a.numberInSurah,
        t: text,
        p: a.page,
        j: a.juz,
        sajda: Boolean(a.sajda),
      };
    });

    surahsMeta.push({
      number: s.number,
      name: s.name,
      englishName: s.englishName,
      revelationType: s.revelationType === "Meccan" ? "مكية" : "مدنية",
      ayahCount: s.ayahs.length,
      startPage: firstAyah.page,
      endPage: lastAyah.page,
      startJuz: firstAyah.juz,
    });

    compactSurahs.push({
      number: s.number,
      name: s.name,
      englishName: s.englishName,
      revelationType: s.revelationType === "Meccan" ? "مكية" : "مدنية",
      ayahs,
    });
  }

  if (totalAyahs !== 6236) {
    throw new Error(`Expected 6236 ayahs, got ${totalAyahs}`);
  }
  if (juzMap.size !== 30) {
    throw new Error(`Expected 30 juz, got ${juzMap.size}`);
  }
  if (pageSet.size !== 604) {
    throw new Error(`Expected 604 pages, got ${pageSet.size}`);
  }

  const juzMeta = Array.from(juzMap.values()).sort((a, b) => a.number - b.number);

  // Build quick lookup: pageNumber -> { startSurah, startAyah, juz }
  const pagesMeta = [];
  for (let p = 1; p <= 604; p += 1) {
    let found = null;
    for (const s of compactSurahs) {
      const a = s.ayahs.find((x) => x.p === p);
      if (a) {
        found = {
          page: p,
          surah: s.number,
          surahName: s.name,
          ayah: a.n,
          juz: a.j,
        };
        break;
      }
    }
    pagesMeta.push(found);
  }

  const edition = payload.data.edition ?? {
    identifier: "quran-uthmani",
    name: "القرآن الكريم برسم العثماني",
    type: "quran",
  };

  const metaOut = {
    source: "Tanzil / AlQuran Cloud (quran-uthmani)",
    edition,
    totalSurahs: 114,
    totalAyahs: 6236,
    totalJuz: 30,
    totalPages: 604,
    surahs: surahsMeta,
    juz: juzMeta,
    pages: pagesMeta,
  };

  const fullOut = {
    source: metaOut.source,
    edition,
    surahs: compactSurahs,
  };

  fs.writeFileSync(path.join(OUT_DIR, "quran-meta.json"), JSON.stringify(metaOut), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "quran-uthmani.json"), JSON.stringify(fullOut), "utf8");

  const metaKB = (fs.statSync(path.join(OUT_DIR, "quran-meta.json")).size / 1024).toFixed(1);
  const fullKB = (fs.statSync(path.join(OUT_DIR, "quran-uthmani.json")).size / 1024).toFixed(1);
  console.log(`Verified: 114 surahs, ${totalAyahs} ayahs, 30 juz, 604 pages.`);
  console.log(`Saved quran-meta.json (${metaKB} KB) and quran-uthmani.json (${fullKB} KB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
