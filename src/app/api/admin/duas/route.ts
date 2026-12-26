import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { adminDuaSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => null);
  const parsed = adminDuaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات الدعاء غير صالحة" },
      { status: 400 }
    );
  }
  const repo = await getRepo();
  const dua = await repo.saveDua(parsed.data);
  return NextResponse.json({ dua });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "المعرّف مطلوب" }, { status: 400 });
  const repo = await getRepo();
  await repo.deleteDua(id);
  return NextResponse.json({ ok: true });
}
