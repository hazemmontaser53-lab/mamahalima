import { NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getActiveBackend, getRepo, resolveActorContext } from "@/lib/db";
import { getPublicVapidKey, isVapidConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();

  const [settings, dailyDuaData, dailyMessage, stats, progress, subs] = await Promise.all([
    repo.getSettings(),
    repo.getDailyDuaAndPrevious(actor.actorKey),
    repo.getDailyMessage(),
    repo.getCommunityStats(),
    repo.getReadingProgress(actor.actorKey),
    repo.getActivePushSubscriptions(actor.actorKey),
  ]);

  const res = NextResponse.json({
    settings,
    todayDua: dailyDuaData.todayDua,
    previousDuas: dailyDuaData.previousDuas,
    todayDate: dailyDuaData.todayDate,
    dailyMessage,
    stats,
    progress,
    user: actor.user,
    vapidConfigured: isVapidConfigured(),
    vapidPublicKey: getPublicVapidKey(),
    hasPushSubscription: subs.length > 0,
    backend: getActiveBackend(),
  });

  if (actor.newGuestCookie) {
    attachGuestCookie(res, actor.guestId);
  }
  return res;
}
