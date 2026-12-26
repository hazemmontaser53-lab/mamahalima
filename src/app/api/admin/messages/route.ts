import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { adminMessageSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => null);
  const parsed = adminMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الرسالة غير صالحة" }, { status: 400 });
  }
  const repo = await getRepo();
  const message = await repo.saveMessage(parsed.data);
  return NextResponse.json({ message });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });
  const repo = await getRepo();
  await repo.deleteMessage(id);
  return NextResponse.json({ ok: true });
}
