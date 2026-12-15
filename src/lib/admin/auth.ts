import "server-only";

import { getDatabase } from "../database";

import {
  normalizeEmail,
  verifyPassword,
} from "./crypto";

import {
  reserveLoginAttempt,
  clearLoginAttempts,
} from "./rate-limit";

const DUMMY_HASH =
  "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxeQ8ZJgq1VfGJ0W5BfKxO3XK7K";

type LoginResult =
  | { status: "success"; userId: string }
  | { status: "invalid" }
  | { status: "locked" };

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<LoginResult> {

  const normalizedEmail = normalizeEmail(email);

  const allowed = await reserveLoginAttempt(
    normalizedEmail
  );

  if (!allowed) {
    return { status: "locked" };
  }

  const db = getDatabase();

  try {
    const result = await db.execute({
      sql: `
        SELECT id, password_hash, is_active
        FROM admin_users
        WHERE email = ?
        LIMIT 1
      `,
      args: [normalizedEmail],
    });

    const user = result.rows[0];

    const passwordHash = user
      ? String(user.password_hash)
      : DUMMY_HASH;

    const valid = await verifyPassword(
      password,
      passwordHash
    );

    if (
      !user ||
      !valid ||
      Number(user.is_active) !== 1
    ) {
      return { status: "invalid" };
    }

    await clearLoginAttempts(normalizedEmail);

    return {
      status: "success",
      userId: String(user.id),
    };

  } finally {
    db.close();
  }
}
