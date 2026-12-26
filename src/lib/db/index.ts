import {
  type ActorContext,
  generateGuestId,
  isSupabaseConfigured,
  readActorCookies,
  verifySessionToken,
} from "@/lib/auth";
import type { SessionUser } from "@/lib/types";
import { sqliteRepo } from "./sqlite";
import { supabaseRepo } from "./supabase";

export function getActiveBackend(): "supabase" | "sqlite" {
  return isSupabaseConfigured() ? "supabase" : "sqlite";
}

export async function getRepo() {
  return isSupabaseConfigured() ? supabaseRepo : sqliteRepo;
}

export async function resolveActorContext(): Promise<ActorContext> {
  const { guestId: existingGuest, sessionToken, sbAccessToken } = await readActorCookies();
  const guestId = existingGuest || generateGuestId();
  const newGuestCookie = !existingGuest;

  let user: SessionUser | null = null;
  if (isSupabaseConfigured()) {
    if (sbAccessToken) {
      try {
        user = await supabaseRepo.getUserByAccessToken(sbAccessToken);
      } catch {
        user = null;
      }
    }
  } else {
    const parsed = verifySessionToken(sessionToken ?? undefined);
    if (parsed) {
      user = sqliteRepo.getUserById(parsed.userId);
    }
  }

  return {
    user,
    actorKey: user ? `user:${user.id}` : `guest:${guestId}`,
    guestId,
    newGuestCookie,
  };
}
