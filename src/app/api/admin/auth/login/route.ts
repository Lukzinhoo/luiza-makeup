import { unstable_rethrow } from "next/navigation";

import {
  adminResponse,
  validateAdminOrigin,
} from "@/lib/admin/request";

import {
  authenticateAdmin,
} from "@/lib/admin/auth";

import {
  createAdminSession,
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

    const contentType =
      request.headers.get("content-type") ?? "";

    if (
      contentType.split(";")[0].trim().toLowerCase()
        !== "application/json"
    ) {
      return adminResponse({
        success: false,
        message: "Formato nao suportado.",
      }, 415);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return adminResponse({
        success: false,
        message: "Requisicao invalida.",
      }, 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      !("email" in body) ||
      !("password" in body)
    ) {
      return adminResponse({
        success: false,
        message: "Informe e-mail e senha.",
      }, 400);
    }

    const { email, password } = body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length === 0 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return adminResponse({
        success: false,
        message: "Credenciais invalidas.",
      }, 400);
    }

    const result = await authenticateAdmin(
      email,
      password
    );

    if (result.status === "locked") {
      return adminResponse({
        success: false,
        message: "Muitas tentativas. Tente novamente mais tarde.",
      }, 429);
    }

    if (result.status !== "success") {
      return adminResponse({
        success: false,
        message: "E-mail ou senha incorretos.",
      }, 401);
    }

    await destroyAdminSession();
    await createAdminSession(result.userId);

    return adminResponse({
      success: true,
      message: "Login realizado.",
    });

  } catch (error) {
    unstable_rethrow(error);

    console.error("[ADMIN_LOGIN] Falha interna.");

    return adminResponse({
      success: false,
      message: "Nao foi possivel entrar.",
    }, 500);
  }
}
