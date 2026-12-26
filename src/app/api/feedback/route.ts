import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { feedbackSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "يرجى مراجعة البيانات المدخلة" },
      { status: 400 }
    );
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const report = await repo.createFeedback({
    actorKey: actor.actorKey,
    userId: actor.user?.id ?? null,
    category: parsed.data.category,
    message: parsed.data.message,
    pageUrl: parsed.data.page_url || null,
    contactEmail: parsed.data.contact_email || null,
  });

  const res = NextResponse.json({ report, ok: true });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
