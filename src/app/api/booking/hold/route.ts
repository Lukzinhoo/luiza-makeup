import { NextRequest, NextResponse } from "next/server";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { getDatabase } from "@/lib/database";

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

  const date = body?.date;
  const time = body?.time;

  if (
    typeof date !== "string" ||
    typeof time !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time)
  ) {
    return NextResponse.json(
      { error: "Data ou horário inválido." },
      { status: 400 }
    );
  }

  const parsedDate = new Date(date + "T12:00:00Z");

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return NextResponse.json(
      { error: "Data inválida." },
      { status: 400 }
    );
  }

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Recife",
  }).format(new Date());

  if (date <= today) {
    return NextResponse.json(
      { error: "Escolha uma data futura." },
      { status: 400 }
    );
  }

  const [hours, minutes] = time.split(":").map(Number);

  if (hours > 23 || minutes > 59) {
    return NextResponse.json(
      { error: "Horário inválido." },
      { status: 400 }
    );
  }

  const start = hours * 60 + minutes;
  const db = getDatabase();

  let transaction;

  try {
    transaction = await db.transaction("write");

    const now = Math.floor(Date.now() / 1000);

    await transaction.execute({
      sql: `
        UPDATE appointments
        SET status = 'expired',
            updated_at = CURRENT_TIMESTAMP
        WHERE status = 'held'
        AND expires_at <= ?
      `,
      args: [now],
    });

    const settings = await transaction.execute(
      "SELECT * FROM booking_settings WHERE id = 1"
    );

    const config = settings.rows[0];

    if (!config) {
      throw new Error("Configuração ausente.");
    }

    const toMinutes = (value: string) => {
      const [h, m] = value.split(":").map(Number);
      return h * 60 + m;
    };

    const opening = toMinutes(String(config.opening_time));
    const closing = toMinutes(String(config.last_start_time));

    const duration = Number(config.duration_minutes);
    const buffer = Number(config.buffer_minutes);
    const interval = Number(config.interval_minutes);
    const max = Number(config.max_bookings_per_day);

    if (
      interval <= 0 ||
      start < opening ||
      start > closing ||
      (start - opening) % interval !== 0
    ) {
      await transaction.rollback();

      return NextResponse.json(
        { error: "Horário fora do expediente." },
        { status: 400 }
      );
    }

    const blocked = await transaction.execute({
      sql: `
        SELECT id FROM blocked_dates
        WHERE blocked_date = ?
      `,
      args: [date],
    });

    if (blocked.rows.length > 0) {
      await transaction.rollback();

      return NextResponse.json(
        { error: "Esta data está indisponível." },
        { status: 409 }
      );
    }

    const appointments = await transaction.execute({
      sql: `
        SELECT start_minutes, blocked_until_minutes
        FROM appointments
        WHERE booking_date = ?
        AND status IN (
          'held',
          'pending',
          'confirmed',
          'completed'
        )
      `,
      args: [date],
    });

    if (appointments.rows.length >= max) {
      await transaction.rollback();

      return NextResponse.json(
        { error: "Limite diário atingido." },
        { status: 409 }
      );
    }

    const end = start + duration;
    const blockedUntil = end + buffer;

    const conflict = appointments.rows.some(
      (appointment) =>
        start < Number(appointment.blocked_until_minutes) &&
        blockedUntil > Number(appointment.start_minutes)
    );

    if (conflict) {
      await transaction.rollback();

      return NextResponse.json(
        { error: "Este horário não está mais disponível." },
        { status: 409 }
      );
    }

    const id = randomUUID();
    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt =
      now + Number(config.hold_minutes) * 60;

    await transaction.execute({
      sql: `
        INSERT INTO appointments (
          id,
          booking_date,
          start_minutes,
          end_minutes,
          blocked_until_minutes,
          hold_token_hash,
          status,
          expires_at
        )
        VALUES (?, ?, ?, ?, ?, ?, 'held', ?)
      `,
      args: [
        id,
        date,
        start,
        end,
        blockedUntil,
        tokenHash,
        expiresAt,
      ],
    });

    await transaction.commit();

    return NextResponse.json({
      success: true,
      id,
      token,
      expiresAt,
      date,
      time,
    });

  } catch {
    if (transaction && !transaction.closed) {
      await transaction.rollback().catch(() => {});
    }

    return NextResponse.json(
      { error: "Não foi possível reservar. Tente novamente." },
      { status: 503 }
    );

  } finally {
    transaction?.close();
    db.close();
  }
}

