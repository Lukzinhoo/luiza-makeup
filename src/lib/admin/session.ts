import "server-only";
import { connection } from "next/server";

import { getDatabase } from "../database";

import { ADMIN_CONFIG } from "./config";

import {
  generateAdminId,
  generateSessionToken,
  hashSessionToken,
} from "./crypto";

import {
  getAdminSessionCookie,
  setAdminSessionCookie,
  clearAdminSessionCookie,
} from "./cookies";

import type {
  AdminRole,
  AuthenticatedAdmin,
} from "./types";

// ==========================================
// CRIAR SESSAO
// ==========================================

export async function createAdminSession(
  userId: string
): Promise<void> {
  const db = getDatabase();

  const sessionId = generateAdminId();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  const now = Date.now();
  const expiresAt =
    now + ADMIN_CONFIG.sessionDurationMs;

  try {
    const result = await db.execute({
      sql: `
        INSERT INTO admin_sessions (
          id,
          user_id,
          token_hash,
          expires_at,
          created_at
        )
        SELECT ?, id, ?, ?, ?
        FROM admin_users
        WHERE id = ?
          AND is_active = 1
      `,
      args: [
        sessionId,
        tokenHash,
        expiresAt,
        now,
        userId,
      ],
    });

    if (result.rowsAffected !== 1) {
      throw new Error(
        "Administrador indisponivel."
      );
    }

    try {
      await setAdminSessionCookie(
        token,
        expiresAt
      );
    } catch (error) {
      await db.execute({
        sql: `
          UPDATE admin_sessions
          SET revoked_at = ?
          WHERE id = ?
        `,
        args: [Date.now(), sessionId],
      });

      throw error;
    }

  } finally {
    db.close();
  }
}

// ==========================================
// CONSULTAR SESSAO ATUAL
// ==========================================

export async function getAdminSession():
  Promise<AuthenticatedAdmin | null> {
  await connection();


  const token = await getAdminSessionCookie();

  if (
    !token ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const db = getDatabase();

  try {
    const result = await db.execute({
      sql: `
        SELECT
          s.id AS session_id,
          s.user_id,
          s.expires_at,
          s.created_at AS session_created_at,
          u.name,
          u.email,
          u.role,
          u.is_active

        FROM admin_sessions s

        INNER JOIN admin_users u
          ON u.id = s.user_id

        WHERE s.token_hash = ?
          AND s.revoked_at IS NULL
          AND s.expires_at > ?
          AND u.is_active = 1

        LIMIT 1
      `,
      args: [
        tokenHash,
        Date.now(),
      ],
    });

    const row = result.rows[0];

    if (!row) {
      return null;
    }

    const role = String(row.role);

    if (role !== "owner" && role !== "admin") {
      return null;
    }

    return {
      user: {
        id: String(row.user_id),
        name: String(row.name),
        email: String(row.email),
        role: role as AdminRole,
        isActive: Number(row.is_active) === 1,
      },

      session: {
        id: String(row.session_id),
        userId: String(row.user_id),
        expiresAt: Number(row.expires_at),
        createdAt: Number(
          row.session_created_at
        ),
      },
    };

  } finally {
    db.close();
  }
}

// ==========================================
// ENCERRAR SESSAO
// ==========================================

export async function destroyAdminSession():
  Promise<void> {

  const token = await getAdminSessionCookie();

  if (
    token &&
    /^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    const db = getDatabase();

    try {
      await db.execute({
        sql: `
          UPDATE admin_sessions
          SET revoked_at = ?
          WHERE token_hash = ?
            AND revoked_at IS NULL
        `,
        args: [
          Date.now(),
          hashSessionToken(token),
        ],
      });

    } finally {
      db.close();
    }
  }

  await clearAdminSessionCookie();
}

// ==========================================
// REVOGAR TODAS AS SESSOES
// ==========================================

export async function revokeAllAdminSessions(
  userId: string
): Promise<void> {

  const db = getDatabase();

  try {
    await db.execute({
      sql: `
        UPDATE admin_sessions
        SET revoked_at = ?
        WHERE user_id = ?
          AND revoked_at IS NULL
      `,
      args: [
        Date.now(),
        userId,
      ],
    });

  } finally {
    db.close();
  }
}

