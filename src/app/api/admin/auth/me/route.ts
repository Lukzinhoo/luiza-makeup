import { unstable_rethrow } from "next/navigation";

import {
  adminResponse,
} from "@/lib/admin/request";

import {
  getAdminSession,
} from "@/lib/admin/session";

export async function GET() {
  try {
    const auth = await getAdminSession();

    if (!auth) {
      return adminResponse({
        success: false,
        message: "Nao autenticado.",
      }, 401);
    }

    return adminResponse({
      success: true,
      user: {
        id: auth.user.id,
        name: auth.user.name,
        email: auth.user.email,
        role: auth.user.role,
      },
      expiresAt: auth.session.expiresAt,
    });

  } catch (error) {
    unstable_rethrow(error);

    console.error("[ADMIN_ME] Falha interna.");

    return adminResponse({
      success: false,
      message: "Nao foi possivel consultar a sessao.",
    }, 500);
  }
}
