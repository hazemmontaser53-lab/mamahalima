import { NextResponse } from "next/server";
import { resolveActorContext } from "@/lib/db";
import { isVapidConfigured } from "@/lib/push";
import { dispatchDailyPushNotifications } from "@/lib/push-dispatcher";

export async function POST() {
  if (!isVapidConfigured()) {
    return NextResponse.json(
      {
        error:
          "مفاتيح VAPID غير مُعدّة بعد في متغيرات البيئة. نفّذ npm run generate:vapid وأضف المفاتيح لإرسال الإشعارات الفعلية.",
      },
      { status: 503 }
    );
  }

  const actor = await resolveActorContext();
  const summary = await dispatchDailyPushNotifications({
    forceWindow: true,
    onlyActorKey: actor.actorKey,
  });

  if (summary.totalActiveSubscriptions === 0) {
    return NextResponse.json(
      { error: "لا يوجد اشتراك إشعارات مفعّل على هذا الجهاز حاليًا." },
      { status: 404 }
    );
  }

  return NextResponse.json({ summary });
}
