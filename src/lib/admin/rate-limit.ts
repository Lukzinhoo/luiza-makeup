import "server-only";

import { createHash } from "node:crypto";

import { getDatabase } from "../database";
import { ADMIN_CONFIG } from "./config";

function getIdentifier(email: string): string {
  return createHash("sha256")
    .update(email)
    .digest("hex");
}

export async function reserveLoginAttempt(
  email: string
): Promise<boolean> {
  const db = getDatabase();

  const now = Date.now();
  const identifier = getIdentifier(email);

  try {
    const result = await db.execute({
      sql: `
        INSERT INTO admin_login_attempts (
          identifier,
          attempts,
          window_started_at,
          locked_until,
          updated_at
        )
        VALUES (?, 1, ?, NULL, ?)

        ON CONFLICT(identifier) DO UPDATE SET

          attempts = CASE
            WHEN admin_login_attempts.locked_until IS NOT NULL
              OR admin_login_attempts.window_started_at <= ?
            THEN 1
            ELSE admin_login_attempts.attempts + 1
          END,

          window_started_at = CASE
            WHEN admin_login_attempts.locked_until IS NOT NULL
              OR admin_login_attempts.window_started_at <= ?
            THEN excluded.window_started_at
            ELSE admin_login_attempts.window_started_at
          END,

          locked_until = CASE
            WHEN admin_login_attempts.locked_until IS NOT NULL
              OR admin_login_attempts.window_started_at <= ?
            THEN NULL
            WHEN admin_login_attempts.attempts + 1 >= ?
            THEN ?
            ELSE NULL
          END,

          updated_at = excluded.updated_at

        WHERE admin_login_attempts.locked_until IS NULL
           OR admin_login_attempts.locked_until <= ?

        RETURNING attempts
      `,
      args: [
        identifier,
        now,
        now,
        now - ADMIN_CONFIG.loginWindowMs,
        now - ADMIN_CONFIG.loginWindowMs,
        now - ADMIN_CONFIG.loginWindowMs,
        ADMIN_CONFIG.maxLoginAttempts,
        now + ADMIN_CONFIG.lockDurationMs,
        now,
      ],
    });

    return result.rows.length === 1;

  } finally {
    db.close();
  }
}

export async function clearLoginAttempts(
  email: string
): Promise<void> {
  const db = getDatabase();

  try {
    await db.execute({
      sql: `
        DELETE FROM admin_login_attempts
        WHERE identifier = ?
      `,
      args: [getIdentifier(email)],
    });

  } finally {
    db.close();
  }
}
