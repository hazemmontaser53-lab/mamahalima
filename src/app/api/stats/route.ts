import { NextResponse } from "next/server";
import { getRepo } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const repo = await getRepo();
  const stats = await repo.getCommunityStats();
  return NextResponse.json({ stats });
}
