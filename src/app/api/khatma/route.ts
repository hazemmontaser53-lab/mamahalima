import { NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const [overview, stats] = await Promise.all([
    repo.getKhatmaOverview(actor.actorKey),
    repo.getCommunityStats(),
  ]);
  const res = NextResponse.json({ ...overview, stats });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
