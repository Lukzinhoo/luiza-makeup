import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getDatabase } from "@/lib/database";

const services = [
  "Make Express / Dia a Dia",
  "Maquiagem Social",
  "Maquiagem Glam / Festa",
  "Maquiagem Artística",
];

export async function POST(request: NextRequest) {
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Solicitação inválida." },
      { status: 400 }
    );
  }

  const {
    id, token, service, name, phone, address, notes
  } = body ?? {};

  if (
    typeof id !== "string" ||
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token) ||
    typeof service !== "string" ||
    !services.includes(service) ||
    typeof name !== "string" ||
    name.trim().length < 3 ||
    name.length > 120 ||
    typeof phone !== "string" ||
    !/^[1-9][0-9]9[0-9]{8}$/.test(phone.replace(/\D/g, "")) ||
    typeof address !== "string" ||
    address.trim().length < 5 ||
    address.length > 500 ||
    (notes != null &&
      (typeof notes !== "string" || notes.length > 1000))
  ) {
    return NextResponse.json(
      { error: "Confira os dados informados." },
      { status: 400 }
    );
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const db = getDatabase();

  try {
    const result = await db.execute({
      sql: `
        UPDATE appointments
        SET
          service = ?,
          customer_name = ?,
          customer_phone = ?,
          customer_address = ?,
          notes = ?,
          status = 'pending',
          expires_at = NULL,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND hold_token_hash = ?
          AND status = 'held'
          AND expires_at > unixepoch()
      `,
      args: [
        service,
        name.trim(),
        phone.replace(/\D/g, ""),
        address.trim(),
        (notes ?? "").trim(),
        id,
        tokenHash
      ],
    });

    if (result.rowsAffected !== 1) {
      return NextResponse.json(
        { error: "Reserva expirada ou já finalizada." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      id,
      status: "pending",
      message: "Agendamento solicitado com sucesso."
    });

  } catch {
    return NextResponse.json(
      { error: "Não foi possível finalizar o agendamento." },
      { status: 500 }
    );
  } finally {
    db.close();
  }
}
