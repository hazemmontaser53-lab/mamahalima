import { NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { getPublicVapidKey, isVapidConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const [achievements, subs, settings] = await Promise.all([
    repo.getPersonalAchievements(actor.actorKey),
    repo.getActivePushSubscriptions(actor.actorKey),
    repo.getSettings(),
  ]);
  const res = NextResponse.json({
    achievements,
    user: actor.user,
    vapidConfigured: isVapidConfigured(),
    vapidPublicKey: getPublicVapidKey(),
    subscription: subs[0]
      ? {
          endpoint: subs[0].endpoint,
          preferred_time: subs[0].preferred_time,
          timezone: subs[0].timezone,
          enabled: subs[0].enabled,
        }
      : null,
    defaultReminderTime: settings.default_reminder_time,
  });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
