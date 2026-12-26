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
import { authRegisterSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = authRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات التسجيل غير صالحة" },
      { status: 400 }
    );
  }

  const actor = await resolveActorContext();
  const guestActorKey = actor.user ? undefined : actor.actorKey;

  try {
    if (isSupabaseConfigured()) {
      const result = await supabaseRepo.registerUser(
        parsed.data.email,
        parsed.data.password,
        parsed.data.display_name || "مشارك",
        guestActorKey
      );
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

    const user = sqliteRepo.registerUser(
      parsed.data.email,
      parsed.data.password,
      parsed.data.display_name || "مشارك",
      guestActorKey
    );
    const res = NextResponse.json({ user });
    attachSessionCookie(res, signSessionToken(user.id, user.role));
    return res;
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول." },
        { status: 409 }
      );
    }
    if (code === "EMAIL_CONFIRM_REQUIRED") {
      return NextResponse.json(
        {
          error:
            "تم إنشاء حسابك. يرجى تأكيد بريدك الإلكتروني أولًا ثم تسجيل الدخول.",
        },
        { status: 202 }
      );
    }
    return NextResponse.json({ error: "تعذّر إنشاء الحساب الآن" }, { status: 500 });
  }
}
