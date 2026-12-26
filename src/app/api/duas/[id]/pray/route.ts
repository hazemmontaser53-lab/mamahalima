import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "معرّف الدعاء غير صالح" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  try {
    const result = await repo.recordDuaPrayer(id, actor.actorKey, actor.user?.id ?? null);
    const stats = await repo.getCommunityStats();
    const res = NextResponse.json({ ...result, stats });
    if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "الدعاء غير موجود" }, { status: 404 });
    }
    return NextResponse.json({ error: "تعذّر تسجيل الدعاء" }, { status: 500 });
  }
}
