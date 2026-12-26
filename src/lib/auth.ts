import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SessionUser } from "./types";

export const GUEST_COOKIE = "mh_guest";
export const SESSION_COOKIE = "mh_session";
export const SB_ACCESS_COOKIE = "mh_sb_access";
export const SB_REFRESH_COOKIE = "mh_sb_refresh";

const isSecureCookie =
  process.env.NODE_ENV === "production" &&
  (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ||
    process.env.VERCEL === "1" ||
    process.env.FORCE_SECURE_COOKIES === "true");

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (cachedSecret) return cachedSecret;

  // Persist a generated secret locally so sessions survive dev server restarts without hardcoding any secret in code
  const secretPath = path.join(process.cwd(), "data", ".session-secret");
  try {
    if (fs.existsSync(secretPath)) {
      cachedSecret = fs.readFileSync(secretPath, "utf8").trim();
      if (cachedSecret.length >= 32) return cachedSecret;
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedSecret = generated;
    return generated;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString("hex");
    return cachedSecret;
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function signSessionToken(userId: string, role: "user" | "admin"): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30; // 30 days
  const payload = Buffer.from(JSON.stringify({ sub: userId, role, exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): { userId: string; role: "user" | "admin" } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.sub || typeof parsed.exp !== "number" || parsed.exp < Date.now() / 1000) {
      return null;
    }
    return {
      userId: String(parsed.sub),
      role: parsed.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}

export function attachGuestCookie(res: NextResponse, guestId: string): void {
  res.cookies.set(GUEST_COOKIE, guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie,
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 2,
  });
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(SB_ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(SB_REFRESH_COOKIE, "", { path: "/", maxAge: 0 });
}

export async function readActorCookies(): Promise<{
  guestId: string | null;
  sessionToken: string | null;
  sbAccessToken: string | null;
  sbRefreshToken: string | null;
}> {
  const store = await cookies();
  return {
    guestId: store.get(GUEST_COOKIE)?.value ?? null,
    sessionToken: store.get(SESSION_COOKIE)?.value ?? null,
    sbAccessToken: store.get(SB_ACCESS_COOKIE)?.value ?? null,
    sbRefreshToken: store.get(SB_REFRESH_COOKIE)?.value ?? null,
  };
}

export function generateGuestId(): string {
  return crypto.randomUUID();
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface ActorContext {
  user: SessionUser | null;
  actorKey: string;
  guestId: string;
  newGuestCookie: boolean;
}
