import { NextResponse } from "next/server";
import { resolveActorContext } from "./db";
import type { SessionUser } from "./types";

export async function requireAdmin(): Promise<
  { ok: true; user: SessionUser } | { ok: false; response: NextResponse }
> {
  const actor = await resolveActorContext();
  if (!actor.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "يجب تسجيل الدخول بحساب مسؤول للوصول إلى لوحة التحكم." },
        { status: 401 }
      ),
    };
  }
  if (actor.user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "ليس لديك صلاحية الوصول إلى لوحة التحكم." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user: actor.user };
}
