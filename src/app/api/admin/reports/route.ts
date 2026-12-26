import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "reviewed", "resolved"]),
});

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }
  const repo = await getRepo();
  await repo.updateReportStatus(parsed.data.id, parsed.data.status);
  return NextResponse.json({ ok: true });
}
