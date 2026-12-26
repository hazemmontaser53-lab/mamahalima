import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { bookmarkSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const bookmarks = await repo.listBookmarks(actor.actorKey);
  const res = NextResponse.json({ bookmarks });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = bookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الإشارة المرجعية غير صالحة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const result = await repo.toggleBookmark(actor.actorKey, actor.user?.id ?? null, parsed.data);
  const res = NextResponse.json(result);
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "معرّف الإشارة مطلوب" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  await repo.deleteBookmark(actor.actorKey, id);
  const bookmarks = await repo.listBookmarks(actor.actorKey);
  const res = NextResponse.json({ bookmarks });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
