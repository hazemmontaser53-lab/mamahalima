import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { adminSettingsSchema } from "@/lib/validation";

export async function PUT(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => null);
  const parsed = adminSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الإعدادات غير صالحة" }, { status: 400 });
  }
  const repo = await getRepo();
  const settings = await repo.updateSettings(parsed.data);
  return NextResponse.json({ settings });
}
