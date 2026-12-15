import "server-only";

import {
  randomBytes,
  randomUUID,
  createHash,
} from "node:crypto";

import bcrypt from "bcryptjs";

import { ADMIN_CONFIG } from "./config";

export function generateAdminId(): string {
  return randomUUID();
}

export function generateSessionToken(): string {
  return randomBytes(
    ADMIN_CONFIG.tokenBytes
  ).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validatePassword(password: string): boolean {
  return (
    password.length >= ADMIN_CONFIG.passwordMinLength &&
    Buffer.byteLength(password, "utf8") <=
      ADMIN_CONFIG.passwordMaxBytes
  );
}

export async function hashPassword(
  password: string
): Promise<string> {
  if (!validatePassword(password)) {
    throw new Error("Senha fora dos requisitos de seguranca.");
  }

  return bcrypt.hash(
    password,
    ADMIN_CONFIG.bcryptRounds
  );
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  if (
    Buffer.byteLength(password, "utf8") >
    ADMIN_CONFIG.passwordMaxBytes
  ) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}
