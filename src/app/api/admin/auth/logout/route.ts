import { unstable_rethrow } from "next/navigation";

import {
  adminResponse,
  validateAdminOrigin,
} from "@/lib/admin/request";

import {
  destroyAdminSession,
} from "@/lib/admin/session";

export async function POST(request: Request) {
  try {
    if (!validateAdminOrigin(request)) {
      return adminResponse({
        success: false,
        message: "Origem nao autorizada.",
      }, 403);
    }

    await destroyAdminSession();

    return adminResponse({
      success: true,
      message: "Sessao encerrada.",
    });

  } catch (error) {
    unstable_rethrow(error);

    console.error("[ADMIN_LOGOUT] Falha interna.");

    return adminResponse({
      success: false,
      message: "Nao foi possivel encerrar a sessao.",
    }, 500);
  }
}
