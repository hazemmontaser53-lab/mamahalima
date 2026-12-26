import { NextResponse } from "next/server";
import { resolveActorContext } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await resolveActorContext();
  return NextResponse.json({ user: actor.user });
}
