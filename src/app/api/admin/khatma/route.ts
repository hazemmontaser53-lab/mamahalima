import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { z } from "zod";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create_new") }),
  z.object({
    action: z.literal("reset_juz"),
    khatma_id: z.string().min(1),
    juz_number: z.number().int().min(1).max(30),
  }),
]);

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }
  const repo = await getRepo();
  if (parsed.data.action === "create_new") {
    const khatma = await repo.createNewActiveKhatma();
    return NextResponse.json({ khatma });
  }
  await repo.performKhatmaAction({
    khatmaId: parsed.data.khatma_id,
    juzNumber: parsed.data.juz_number,
    action: "release",
    actorKey: `user:${guard.user.id}`,
    userId: guard.user.id,
    isAdmin: true,
  });
  return NextResponse.json({ ok: true });
}
