import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getRepo } from "@/lib/db";
import { isVapidConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;
  const repo = await getRepo();
  const overview = await repo.getAdminDashboardData(isVapidConfigured());
  return NextResponse.json(overview);
}
