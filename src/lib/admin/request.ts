import "server-only";

import { NextResponse } from "next/server";

export function adminResponse(
  body: object,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function validateAdminOrigin(
  request: Request
): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    const configuredOrigin = process.env.ADMIN_APP_ORIGIN;

    if (process.env.NODE_ENV === "production") {
      if (!configuredOrigin) {
        return false;
      }

      const expected = new URL(configuredOrigin);

      return (
        expected.protocol === "https:" &&
        origin === expected.origin
      );
    }

    return origin === new URL(request.url).origin;

  } catch {
    return false;
  }
}
