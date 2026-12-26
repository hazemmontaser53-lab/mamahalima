import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { dispatchDailyPushNotifications } from "@/lib/push-dispatcher";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => ({}));
  const forceWindow = Boolean(body?.forceWindow);
  const summary = await dispatchDailyPushNotifications({ forceWindow });
  return NextResponse.json({ summary });
}
