import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { readingSessionSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = readingSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات جلسة القراءة غير صالحة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const result = await repo.recordReadingSession(
    actor.actorKey,
    actor.user?.id ?? null,
    parsed.data
  );
  const stats = await repo.getCommunityStats();
  const res = NextResponse.json({ ...result, stats });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
