import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/database";



export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Data inválida." },
      { status: 400 }
    );
  }

  const db = getDatabase();

  try {
    const now = Math.floor(Date.now() / 1000);

    const settings = await db.execute(
      "SELECT * FROM booking_settings WHERE id = 1"
    );

    const config = settings.rows[0];

    if (!config) {
      throw new Error("Configuração ausente.");
    }

    const blocked = await db.execute({
      sql: `
        SELECT id FROM blocked_dates
        WHERE blocked_date = ?
      `,
      args: [date],
    });

    const appointments = await db.execute({
      sql: `
        SELECT start_minutes, blocked_until_minutes
        FROM appointments
        WHERE booking_date = ?
        AND (
          status IN ('pending', 'confirmed', 'completed')
          OR (status = 'held' AND expires_at > ?)
        )
      `,
      args: [date, now],
    });

    const toMinutes = (value: string) => {
      const [h, m] = value.split(":").map(Number);
      return h * 60 + m;
    };

    const opening = toMinutes(String(config.opening_time));
    const closing = toMinutes(String(config.last_start_time));

    const interval = Number(config.interval_minutes);
    const duration = Number(config.duration_minutes);
    const buffer = Number(config.buffer_minutes);
    const max = Number(config.max_bookings_per_day);

    if (interval <= 0) {
      throw new Error("Intervalo inválido.");
    }

    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Recife",
    }).format(new Date());

    const remaining = Math.max(
      0,
      max - appointments.rows.length
    );

    const slots = [];

    for (
      let start = opening;
      start <= closing;
      start += interval
    ) {
      const end = start + duration + buffer;

      const conflict = appointments.rows.some(
        (appointment) =>
          start < Number(appointment.blocked_until_minutes) &&
          end > Number(appointment.start_minutes)
      );

      const time =
        String(Math.floor(start / 60)).padStart(2, "0") +
        ":" +
        String(start % 60).padStart(2, "0");

      slots.push({
        time,
        available:
          date > today &&
          blocked.rows.length === 0 &&
          remaining > 0 &&
          !conflict,
      });
    }

    return NextResponse.json(
      {
        date,
        remaining:
          blocked.rows.length > 0 || date <= today
            ? 0
            : remaining,
        blocked: blocked.rows.length > 0,
        duration,
        slots,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    const token = process.env.TURSO_AUTH_TOKEN || "";

    let message = error instanceof Error
      ? error.message
      : String(error);

    if (token) {
      message = message.split(token).join("[OCULTO]");
    }

    console.error("[AGENDA] ERRO REAL:", message);

    return NextResponse.json(
      { error: "Não foi possível consultar a agenda." },
      { status: 500 }
    );
  } finally {
    db.close();
  }
}



