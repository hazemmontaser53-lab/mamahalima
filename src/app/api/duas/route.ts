import { NextRequest, NextResponse } from "next/server";
import { attachGuestCookie } from "@/lib/auth";
import { getRepo, resolveActorContext } from "@/lib/db";
import type { DuaCategory } from "@/lib/types";
import { duaCategorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const actor = await resolveActorContext();
  const repo = await getRepo();
  const rawCategory = req.nextUrl.searchParams.get("category");
  let category: DuaCategory | undefined;
  if (rawCategory && rawCategory !== "all") {
    const parsed = duaCategorySchema.safeParse(rawCategory);
    if (!parsed.success) {
      return NextResponse.json({ error: "تصنيف غير صالح" }, { status: 400 });
    }
    category = parsed.data;
  }

  const [duas, daily] = await Promise.all([
    repo.listDuas({ category, actorKey: actor.actorKey }),
    repo.getDailyDuaAndPrevious(actor.actorKey),
  ]);

  const res = NextResponse.json({
    duas,
    todayDua: daily.todayDua,
    previousDuas: daily.previousDuas,
  });
  if (actor.newGuestCookie) attachGuestCookie(res, actor.guestId);
  return res;
}
