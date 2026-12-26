import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  isSupabaseConfigured,
  SB_ACCESS_COOKIE,
  SB_REFRESH_COOKIE,
  signSessionToken,
} from "@/lib/auth";
import { resolveActorContext } from "@/lib/db";
import { sqliteRepo } from "@/lib/db/sqlite";
import { supabaseRepo } from "@/lib/db/supabase";
import { authLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = authLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات الدخول غير صالحة" },
      { status: 400 }
    );
  }

  const actor = await resolveActorContext();
  const guestActorKey = actor.user ? undefined : actor.actorKey;

  if (isSupabaseConfigured()) {
    const result = await supabaseRepo.loginUser(
      parsed.data.email,
      parsed.data.password,
      guestActorKey
    );
    if (!result) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }
    const res = NextResponse.json({ user: result.user });
    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set(SB_ACCESS_COOKIE, result.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set(SB_REFRESH_COOKIE, result.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  const user = sqliteRepo.loginUser(parsed.data.email, parsed.data.password, guestActorKey);
  if (!user) {
    return NextResponse.json(
      { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
      { status: 401 }
    );
  }
  const res = NextResponse.json({ user });
  attachSessionCookie(res, signSessionToken(user.id, user.role));
  return res;
}
