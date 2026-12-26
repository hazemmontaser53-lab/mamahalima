import { NextRequest, NextResponse } from "next/server";
import { constantTimeEqual } from "@/lib/auth";
import { dispatchDailyPushNotifications } from "@/lib/push-dispatcher";

export const dynamic = "force-dynamic";

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 12) return false;
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  return constantTimeEqual(token, secret);
}

async function handle(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await dispatchDailyPushNotifications({ forceWindow: false });
  return NextResponse.json({ ok: true, summary });
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
