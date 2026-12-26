import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import { getPublicVapidKey, isVapidConfigured } from "@/lib/push";
import { pushSubscribeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const subs = await repo.getActivePushSubscriptions(actor.actorKey);
  const res = NextResponse.json({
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
  });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = pushSubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الاشتراك غير صالحة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const sub = await repo.upsertPushSubscription({
    actorKey: actor.actorKey,
    userId: actor.user?.id ?? null,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    preferredTime: parsed.data.preferred_time,
    timezone: parsed.data.timezone,
  });

  const res = NextResponse.json({
    subscription: sub,
    vapidConfigured: isVapidConfigured(),
  });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}

export async function DELETE(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint) {
    return NextResponse.json({ error: "بيانات إلغاء الاشتراك غير كاملة" }, { status: 400 });
  }
  const actor = await resolveActorContext();
  const repo = await getRepo();
  await repo.disablePushSubscription(endpoint, actor.actorKey);
  if (actor.user) {
    await repo.updateUserPreferences(
      actor.user.id,
      actor.user.preferred_reminder_time,
      false
    );
  }
  const res = NextResponse.json({ ok: true });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
