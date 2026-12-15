import "server-only";

import { cookies } from "next/headers";

import { ADMIN_CONFIG } from "./config";

export async function setAdminSessionCookie(
  token: string,
  expiresAt: number
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    ADMIN_CONFIG.cookieName,
    token,
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(expiresAt),
      priority: "high",
    }
  );
}

export async function getAdminSessionCookie():
  Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(
    ADMIN_CONFIG.cookieName
  )?.value ?? null;
}

export async function clearAdminSessionCookie():
  Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(
    ADMIN_CONFIG.cookieName,
    "",
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    }
  );
}
