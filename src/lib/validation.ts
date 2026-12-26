import { z } from "zod";

export const duaCategorySchema = z.enum([
  "deceased",
  "forgiveness",
  "adhkar",
  "quranic",
  "sunnah",
]);

export const duaSourceTypeSchema = z.enum(["quran", "hadith", "dua"]);

export const progressSchema = z.object({
  surah_number: z.number().int().min(1).max(114),
  ayah_number: z.number().int().min(1).max(286),
  page_number: z.number().int().min(1).max(604),
  juz_number: z.number().int().min(1).max(30),
});

export const bookmarkSchema = z.object({
  surah_number: z.number().int().min(1).max(114),
  ayah_number: z.number().int().min(1).max(286),
  page_number: z.number().int().min(1).max(604),
  juz_number: z.number().int().min(1).max(30),
  note: z.string().max(300).optional().nullable(),
});

export const readingSessionSchema = z.object({
  surah_number: z.number().int().min(1).max(114),
  start_ayah: z.number().int().min(1).max(286),
  end_ayah: z.number().int().min(1).max(286),
  pages_count: z.number().int().min(1).max(604).default(1),
  juz_number: z.number().int().min(1).max(30).optional().nullable(),
  duration_seconds: z.number().int().min(0).max(86400).default(0),
  dedup_key: z.string().max(120).optional().nullable(),
});

export const khatmaActionSchema = z.object({
  khatma_id: z.string().min(1).max(100),
  juz_number: z.number().int().min(1).max(30),
  action: z.enum(["reserve", "release", "complete"]),
  reader_name: z.string().trim().max(40).optional(),
});

export const authRegisterSchema = z.object({
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صحيح"),
  password: z.string().min(8, "كلمة المرور يجب ألا تقل عن 8 أحرف"),
  display_name: z.string().trim().min(1, "يرجى إدخال الاسم").max(40).optional(),
});

export const authLoginSchema = z.object({
  email: z.string().trim().email("يرجى إدخال بريد إلكتروني صحيح"),
  password: z.string().min(1, "يرجى إدخال كلمة المرور"),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({
    p256dh: z.string().min(10).max(500),
    auth: z.string().min(8).max(500),
  }),
  preferred_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "صيغة الوقت غير صحيحة")
    .default("21:00"),
  timezone: z.string().min(1).max(64).default("Africa/Cairo"),
});

export const feedbackSchema = z.object({
  category: z.enum(["content", "bug", "suggestion", "other"]),
  message: z.string().trim().min(5, "يرجى كتابة تفاصيل واضحة").max(1500),
  page_url: z.string().max(300).optional().nullable(),
  contact_email: z.string().trim().email().max(150).optional().or(z.literal("")).nullable(),
});

export const adminDuaSchema = z.object({
  id: z.string().max(100).optional(),
  category: duaCategorySchema,
  source_type: duaSourceTypeSchema,
  title: z.string().trim().max(120).optional().nullable(),
  text_ar: z.string().trim().min(5).max(3000),
  reference: z.string().trim().min(2).max(300),
  is_daily_eligible: z.boolean().default(false),
  scheduled_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal(""))
    .nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
});

export const adminMessageSchema = z.object({
  id: z.string().max(100).optional(),
  text_ar: z.string().trim().min(5).max(500),
  subtitle_ar: z.string().trim().max(300).optional().nullable(),
  scheduled_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal(""))
    .nullable(),
  sort_order: z.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
});

export const adminTemplateSchema = z.object({
  id: z.string().max(100).optional(),
  title_ar: z.string().trim().min(2).max(100),
  body_ar: z.string().trim().min(5).max(300),
  target_url: z.string().trim().min(1).max(120).default("/"),
  sort_order: z.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
});

export const adminSettingsSchema = z.object({
  welcome_title: z.string().trim().min(2).max(200),
  welcome_body: z.string().trim().min(5).max(600),
  dedication_text: z.string().trim().min(5).max(400),
  slogan_text: z.string().trim().min(5).max(300),
  default_reminder_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  timezone: z.string().trim().min(2).max(64),
  auto_create_next_khatma: z.boolean(),
  announcement_text: z.string().trim().max(400).default(""),
});
