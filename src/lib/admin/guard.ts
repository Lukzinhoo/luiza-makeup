import "server-only";

import { redirect } from "next/navigation";

import { getAdminSession } from "./session";

import type {
  AuthenticatedAdmin,
} from "./types";

// ==========================================
// PROTEGER PAGINAS ADMINISTRATIVAS
// ==========================================

export async function requireAdmin():
  Promise<AuthenticatedAdmin> {

  const auth = await getAdminSession();

  if (!auth) {
    redirect("/admin/login");
  }

  return auth;
}

// ==========================================
// PROTEGER PAGINAS DA PROPRIETARIA
// ==========================================

export async function requireOwner():
  Promise<AuthenticatedAdmin> {

  const auth = await requireAdmin();

  if (auth.user.role !== "owner") {
    redirect("/admin");
  }

  return auth;
}
