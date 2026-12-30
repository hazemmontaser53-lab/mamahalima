import type { DuaCategory, DuaSourceType } from "./types";

export const APP_NAME = "حليمة القرآن";
export const APP_SUBTITLE = "صدقة جارية";
export const APP_FULL_TITLE = "حليمة القرآن | صدقة جارية";
export const APP_SLOGAN = "كل آية تقرأها، وكل دعوة ترفعها، لعلها تكون نورًا ورحمة.";
export const APP_DEDICATION =
  "صدقة جارية على روح ماما حليمة، نسأل الله أن يجعل قبرها روضة من رياض الجنة.";
export const DEFAULT_TIMEZONE = process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE || "Africa/Cairo";
export const DEFAULT_REMINDER_TIME = "21:00";

export const DUA_CATEGORIES: { id: DuaCategory; label: string; description: string }[] = [
  {
    id: "deceased",
    label: "أدعية للمتوفى",
    description: "أدعية ثابتة ومأثورة لرحمة ماما حليمة وسائر أموات المسلمين",
  },
  {
    id: "forgiveness",
    label: "دعاء المغفرة والرحمة",
    description: "الاستغفار وطلب العفو والرحمة من الله تعالى",
  },
  {
    id: "adhkar",
    label: "أذكار الصباح والمساء",
    description: "أذكار يومية صحيحة تحفظ القلب وتملأ اليوم سكينة",
  },
  {
    id: "quranic",
    label: "أدعية قرآنية",
    description: "آيات كريمة من كتاب الله تعالى بصيغة الدعاء",
  },
  {
    id: "sunnah",
    label: "أدعية من السنة النبوية",
    description: "أدعية صحيحة مأثورة عن النبي صلى الله عليه وسلم",
  },
];

export const DUA_CATEGORY_LABELS: Record<DuaCategory, string> = {
  deceased: "أدعية للمتوفى",
  forgiveness: "دعاء المغفرة والرحمة",
  adhkar: "أذكار الصباح والمساء",
  quranic: "أدعية قرآنية",
  sunnah: "أدعية من السنة النبوية",
};

export const DUA_SOURCE_TYPE_LABELS: Record<DuaSourceType, string> = {
  quran: "آية قرآنية",
  hadith: "حديث صحيح",
  dua: "دعاء مأثور",
};

export const REMINDER_TIME_OPTIONS = [
  { value: "05:00", label: "5:00 صباحًا (بعد الفجر)" },
  { value: "08:00", label: "8:00 صباحًا" },
  { value: "12:00", label: "12:00 ظهرًا" },
  { value: "16:00", label: "4:00 عصرًا" },
  { value: "19:00", label: "7:00 مساءً" },
  { value: "20:00", label: "8:00 مساءً" },
  { value: "21:00", label: "9:00 مساءً (المقترح)" },
  { value: "22:00", label: "10:00 مساءً" },
];

export function getTodayDateString(timeZone = DEFAULT_TIMEZONE): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getCurrentHourMinute(timeZone = DEFAULT_TIMEZONE): { hour: string; minute: string; date: string } {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
    const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
    return { hour: hour === "24" ? "00" : hour, minute, date: getTodayDateString(timeZone) };
  } catch {
    const now = new Date();
    return {
      hour: String(now.getUTCHours()).padStart(2, "0"),
      minute: String(now.getUTCMinutes()).padStart(2, "0"),
      date: now.toISOString().slice(0, 10),
    };
  }
}

export function dayIndexFromDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

export function formatNumberAr(value: number): string {
  return new Intl.NumberFormat("ar-EG").format(value);
}

export function formatDateAr(isoOrDate: string): string {
  try {
    const d = isoOrDate.length === 10 ? new Date(`${isoOrDate}T12:00:00Z`) : new Date(isoOrDate);
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(d);
  } catch {
    return isoOrDate;
  }
}

export function calculateStreakDays(sessionDates: string[], todayStr: string): number {
  const uniqueDays = new Set(sessionDates);
  if (uniqueDays.size === 0) return 0;

  const todayIdx = dayIndexFromDate(todayStr);
  const dateFromIdx = (idx: number) => new Date(idx * 86_400_000).toISOString().slice(0, 10);

  let cursor = todayIdx;
  if (!uniqueDays.has(dateFromIdx(cursor))) {
    // Allow streak to stay intact if user read yesterday and hasn't read yet today
    cursor -= 1;
    if (!uniqueDays.has(dateFromIdx(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(dateFromIdx(cursor))) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

export const JUZ_NAMES_AR: Record<number, string> = {
  1: "الجزء الأول",
  2: "الجزء الثاني",
  3: "الجزء الثالث",
  4: "الجزء الرابع",
  5: "الجزء الخامس",
  6: "الجزء السادس",
  7: "الجزء السابع",
  8: "الجزء الثامن",
  9: "الجزء التاسع",
  10: "الجزء العاشر",
  11: "الجزء الحادي عشر",
  12: "الجزء الثاني عشر",
  13: "الجزء الثالث عشر",
  14: "الجزء الرابع عشر",
  15: "الجزء الخامس عشر",
  16: "الجزء السادس عشر",
  17: "الجزء السابع عشر",
  18: "الجزء الثامن عشر",
  19: "الجزء التاسع عشر",
  20: "الجزء العشرون",
  21: "الجزء الحادي والعشرون",
  22: "الجزء الثاني والعشرون",
  23: "الجزء الثالث والعشرون",
  24: "الجزء الرابع والعشرون",
  25: "الجزء الخامس والعشرون",
  26: "الجزء السادس والعشرون",
  27: "الجزء السابع والعشرون",
  28: "الجزء الثامن والعشرون",
  29: "الجزء التاسع والعشرون",
  30: "الجزء الثلاثون",
};

export const BISMILLAH_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
