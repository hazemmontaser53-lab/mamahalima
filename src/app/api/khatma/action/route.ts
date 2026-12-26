import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { khatmaActionSchema } from "@/lib/validation";

const ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  KHATMA_NOT_FOUND: { status: 404, message: "الختمة غير موجودة." },
  KHATMA_ALREADY_COMPLETED: { status: 409, message: "تم إتمام هذه الختمة بالفعل." },
  JUZ_NOT_FOUND: { status: 404, message: "الجزء غير موجود." },
  JUZ_ALREADY_COMPLETED: {
    status: 409,
    message: "تم تسجيل إتمام هذا الجزء بالفعل في الختمة الحالية.",
  },
  JUZ_ALREADY_RESERVED: {
    status: 409,
    message: "هذا الجزء محجوز حاليًا من قِبل مشارك آخر.",
  },
  JUZ_RESERVED_BY_OTHER: {
    status: 409,
    message: "هذا الجزء قيد القراءة حاليًا بواسطة مشارك آخر.",
  },
  NOT_OWNER: {
    status: 403,
    message: "يمكنك إلغاء حجز الأجزاء التي قمت بحجزها فقط.",
  },
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = khatmaActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات المشاركة غير صالحة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();

  try {
    const outcome = await repo.performKhatmaAction({
      khatmaId: parsed.data.khatma_id,
      juzNumber: parsed.data.juz_number,
      action: parsed.data.action,
      actorKey: actor.actorKey,
      userId: actor.user?.id ?? null,
      readerName: parsed.data.reader_name || actor.user?.display_name || "مشارك",
      isAdmin: actor.user?.role === "admin",
    });

    const [overview, stats] = await Promise.all([
      repo.getKhatmaOverview(actor.actorKey),
      repo.getCommunityStats(),
    ]);

    const res = NextResponse.json({ ...outcome, ...overview, stats });
    if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
    return res;
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    const mapped = ERROR_MESSAGES[code];
    if (mapped) {
      return NextResponse.json({ error: mapped.message }, { status: mapped.status });
    }
    return NextResponse.json({ error: "تعذّر تنفيذ الإجراء الآن" }, { status: 500 });
  }
}
