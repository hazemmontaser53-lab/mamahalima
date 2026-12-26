import type { QuranFullData, QuranMeta } from "./types";

let metaPromise: Promise<QuranMeta> | null = null;
let fullPromise: Promise<QuranFullData> | null = null;

export function loadQuranMeta(): Promise<QuranMeta> {
  if (!metaPromise) {
    metaPromise = fetch("/data/quran-meta.json").then((res) => {
      if (!res.ok) throw new Error("تعذّر تحميل فهرس المصحف الشريف");
      return res.json() as Promise<QuranMeta>;
    });
    metaPromise.catch(() => {
      metaPromise = null;
    });
  }
  return metaPromise;
}

export function loadQuranFull(): Promise<QuranFullData> {
  if (!fullPromise) {
    fullPromise = fetch("/data/quran-uthmani.json").then((res) => {
      if (!res.ok) throw new Error("تعذّر تحميل نص المصحف الشريف");
      return res.json() as Promise<QuranFullData>;
    });
    fullPromise.catch(() => {
      fullPromise = null;
    });
  }
  return fullPromise;
}
