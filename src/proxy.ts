import { NextRequest, NextResponse } from "next/server";

const PUBLIC_HOST =
  "luiza-makeup-production.up.railway.app";

const ADMIN_HOST =
  "luiza-makeup-admin.up.railway.app";

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "")
    .toLowerCase()
    .split(":")[0];

  const pathname = request.nextUrl.pathname;

  const isAdminPage =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  const isAdminApi =
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");

  const isApi =
    pathname === "/api" ||
    pathname.startsWith("/api/");

  // Dominio administrativo.
  if (host === ADMIN_HOST) {
    if (pathname === "/") {
      return NextResponse.redirect(
        new URL("/admin", `https://${ADMIN_HOST}`)
      );
    }

    if (!isAdminPage && !isApi) {
      return NextResponse.redirect(
        new URL(pathname, `https://${PUBLIC_HOST}`)
      );
    }

    return NextResponse.next();
  }

  // Dominio das clientes.
  if (host === PUBLIC_HOST) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Acesso nao autorizado neste dominio." },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    if (isAdminPage) {
      return NextResponse.redirect(
        new URL(pathname, `https://${ADMIN_HOST}`)
      );
    }

    return NextResponse.next();
  }

  // Impede acesso administrativo por outros hosts em producao.
  if (
    process.env.NODE_ENV === "production" &&
    (isAdminPage || isAdminApi)
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Desenvolvimento local.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|favicon.ico|robots.txt|sitemap.xml|images/|.*\\.[^/]+$).*)",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
