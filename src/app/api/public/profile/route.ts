import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/database";

export async function GET() {
  const db = getDatabase();

  try {
    const result = await db.execute(`
      SELECT name, biography, instagram,
        whatsapp, photo, message
      FROM professional_profile
      WHERE id = 1
    `);

    return NextResponse.json(result.rows[0] ?? {}, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Perfil indisponível." },
      { status: 500 }
    );
  } finally {
    db.close();
  }
}
