import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/database";
import { getAdminSession } from "@/lib/admin/session";

export async function POST(request: NextRequest) {
  const auth = await getAdminSession();

  if (!auth || auth.user.role !== "owner") {
    return NextResponse.json(
      { error: "Acesso não autorizado." },
      { status: 403 }
    );
  }

  const origin = process.env.NODE_ENV === "production"
    ? process.env.ADMIN_APP_ORIGIN
    : new URL(request.url).origin;

  if (!origin || request.headers.get("origin") !== origin) {
    return NextResponse.json(
      { error: "Origem inválida." },
      { status: 403 }
    );
  }

  if (request.headers.get("content-type")
    ?.split(";")[0].trim() !== "application/json") {
    return NextResponse.json(
      { error: "Formato inválido." },
      { status: 415 }
    );
  }

  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error();

    const decoder = new TextDecoder();
    let raw = "";
    let size = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.byteLength;

      if (size > 700000) {
        await reader.cancel();
        return NextResponse.json(
          { error: "Arquivo muito grande." },
          { status: 413 }
        );
      }

      raw += decoder.decode(value, { stream: true });
    }

    raw += decoder.decode();

    const body = JSON.parse(raw);

    const name = String(body.name ?? "").trim();
    const biography = String(body.biography ?? "").trim();
    const instagram = String(body.instagram ?? "")
      .trim().replace(/^@/, "");

    const whatsapp = String(body.whatsapp ?? "")
      .replace(/\D/g, "");

    const phone = whatsapp.length === 10 || whatsapp.length === 11
      ? "55" + whatsapp
      : whatsapp;

    const photo = String(body.photo ?? "");
    const message = String(body.message ?? "").trim();

    if (
      !name || name.length > 100 ||
      biography.length > 3000 ||
      message.length > 500 ||
      (instagram && !/^[a-zA-Z0-9._]{1,30}$/.test(instagram)) ||
      (phone && !/^55[1-9]\d{9,10}$/.test(phone)) ||
      photo.length > 600000 ||
      (photo && !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))
    ) {
      return NextResponse.json(
        { error: "Confira as informações preenchidas." },
        { status: 400 }
      );
    }

    const db = getDatabase();

    try {
      await db.execute({
        sql: `
          UPDATE professional_profile SET
            name = ?, biography = ?, instagram = ?,
            whatsapp = ?, photo = ?, message = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = 1
        `,
        args: [
          name, biography, instagram,
          phone, photo, message
        ],
      });

      return NextResponse.json({ success: true });
    } finally {
      db.close();
    }
  } catch {
    return NextResponse.json(
      { error: "Não foi possível salvar o perfil." },
      { status: 400 }
    );
  }
}
