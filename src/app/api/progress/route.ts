import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { progressSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const progress = await repo.getReadingProgress(actor.actorKey);
  const res = NextResponse.json({ progress });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات التقدم غير صالحة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const progress = await repo.saveReadingProgress(
    actor.actorKey,
    actor.user?.id ?? null,
    parsed.data
  );
  const res = NextResponse.json({ progress });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
