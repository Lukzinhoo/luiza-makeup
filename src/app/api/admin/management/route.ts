import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";
import { getAdminSession } from "@/lib/admin/session";

const queries = {
  disponibilidade: `
    SELECT * FROM blocked_dates
    ORDER BY blocked_date
  `,
  financeiro: `
    SELECT * FROM financial_entries
    ORDER BY entry_date DESC, created_at DESC
  `,
  portfolio: `
    SELECT * FROM portfolio_items
    ORDER BY created_at DESC
  `,
  avaliacoes: `
    SELECT * FROM testimonials
    ORDER BY created_at DESC
  `,
  configuracoes: `
    SELECT * FROM booking_settings WHERE id = 1
  `,
};

function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function text(value: unknown, max = 500) {
  if (typeof value !== "string" || value.length > max) {
    throw new Error("Texto inválido.");
  }

  return value.trim();
}

function required(value: unknown, max = 500) {
  const result = text(value, max);

  if (!result) throw new Error("Campo obrigatório.");

  return result;
}

function integer(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new Error("Valor numérico inválido.");
  }

  return value;
}

function date(value: unknown) {
  const result = required(value, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) {
    throw new Error("Data inválida.");
  }

  const parsed = new Date(result + "T00:00:00Z");

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== result
  ) {
    throw new Error("Data inválida.");
  }

  return result;
}

function time(value: unknown) {
  const result = required(value, 5);

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result)) {
    throw new Error("Horário inválido.");
  }

  return result;
}

export async function GET(request: NextRequest) {
  const auth = await getAdminSession();

  if (!auth) {
    return response({ error: "Não autorizado." }, 401);
  }

  const key = request.nextUrl.searchParams.get("section") ?? "";

  if (!Object.prototype.hasOwnProperty.call(queries, key)) {
    return response({ error: "Módulo inválido." }, 400);
  }

  const db = getDatabase();

  try {
    const result = await db.execute(
      queries[key as keyof typeof queries]
    );

    const appointments =
      key === "financeiro" || key === "disponibilidade"
        ? await db.execute(`
            SELECT id, booking_date, start_minutes,
              end_minutes, blocked_until_minutes,
              customer_name, service, status
            FROM appointments
            WHERE status IN (
              'pending', 'confirmed', 'completed'
            )
            ORDER BY booking_date DESC, start_minutes
          `)
        : null;

    return response({
      rows: result.rows,
      appointments: appointments?.rows ?? [],
    });

  } catch {
    return response({ error: "Falha ao consultar dados." }, 500);
  } finally {
    db.close();
  }
}

export async function POST(request: NextRequest) {
  const auth = await getAdminSession();

  if (!auth) {
    return response({ error: "Não autorizado." }, 401);
  }

  if (auth.user.role !== "owner") {
    return response({ error: "Acesso restrito." }, 403);
  }

  const expected =
    process.env.NODE_ENV === "production"
      ? process.env.ADMIN_APP_ORIGIN
      : new URL(request.url).origin;

  if (!expected || request.headers.get("origin") !== expected) {
    return response({ error: "Origem inválida." }, 403);
  }

  if (
    request.headers.get("content-type")
      ?.split(";")[0].trim().toLowerCase() !== "application/json"
  ) {
    return response({ error: "Formato inválido." }, 415);
  }

  let body;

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

        return response({
          error: "Arquivo muito grande."
        }, 413);
      }

      raw += decoder.decode(value, { stream: true });
    }

    raw += decoder.decode();
    body = JSON.parse(raw);

  } catch {
    return response({ error: "Dados inválidos." }, 400);
  }

  if (!body || typeof body !== "object") {
    return response({ error: "Dados inválidos." }, 400);
  }

  const db = getDatabase();

  try {
    const section = required(body.section, 40);
    const action = required(body.action, 20);

    if (!["save", "delete"].includes(action)) {
      return response({ error: "Ação inválida." }, 400);
    }

    const id = body.id
      ? required(String(body.id), 100)
      : randomUUID();

    let sql = "";
    let args: (string | number | null)[] = [];

    if (section === "disponibilidade") {
      if (action === "delete") {
        sql = "DELETE FROM blocked_dates WHERE id = ?";
        args = [id];
      } else {
        sql = `
          INSERT INTO blocked_dates (blocked_date, reason)
          VALUES (?, ?)
          ON CONFLICT(blocked_date)
          DO UPDATE SET reason = excluded.reason
        `;

        args = [
          date(body.blocked_date),
          text(body.reason ?? "", 300),
        ];
      }
    }

    else if (section === "financeiro") {
      if (action === "delete") {
        sql = "DELETE FROM financial_entries WHERE id = ?";
        args = [id];
      } else {
        const type = required(body.type, 10);

        if (!["income", "expense"].includes(type)) {
          throw new Error("Tipo inválido.");
        }

        const appointmentId = body.appointment_id
          ? required(body.appointment_id, 100)
          : null;

        if (appointmentId) {
          const appointment = await db.execute({
            sql: `
              SELECT id FROM appointments
              WHERE id = ?
              AND status IN ('pending','confirmed','completed')
            `,
            args: [appointmentId],
          });

          if (!appointment.rows.length) {
            throw new Error("Agendamento inválido.");
          }
        }

        sql = `
          INSERT INTO financial_entries (
            id, type, description, amount_cents,
            category, payment_method, entry_date,
            appointment_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            type = excluded.type,
            description = excluded.description,
            amount_cents = excluded.amount_cents,
            category = excluded.category,
            payment_method = excluded.payment_method,
            entry_date = excluded.entry_date,
            appointment_id = excluded.appointment_id
        `;

        args = [
          id,
          type,
          required(body.description, 200),
          integer(body.amount_cents, 1, 100000000),
          text(body.category ?? "", 100),
          text(body.payment_method ?? "", 50),
          date(body.entry_date),
          appointmentId,
        ];
      }
    }

    else if (section === "portfolio") {
      if (action === "delete") {
        sql = "DELETE FROM portfolio_items WHERE id = ?";
        args = [id];
      } else {
        const image = required(body.image_url, 650000);

        const validImage =
          /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image);

        let validUrl = false;

        try {
          validUrl = new URL(image).protocol === "https:";
        } catch {}

        if (!validImage && !validUrl) {
          throw new Error("Imagem inválida.");
        }

        sql = `
          INSERT INTO portfolio_items (
            id, title, image_url, description, is_published
          ) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            image_url = excluded.image_url,
            description = excluded.description,
            is_published = excluded.is_published
        `;

        args = [
          id,
          required(body.title, 150),
          image,
          text(body.description ?? "", 1000),
          integer(body.is_published, 0, 1),
        ];
      }
    }

    else if (section === "avaliacoes") {
      if (action === "delete") {
        sql = "DELETE FROM testimonials WHERE id = ?";
        args = [id];
      } else {
        sql = `
          INSERT INTO testimonials (
            id, customer_name, message,
            rating, is_published
          ) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            customer_name = excluded.customer_name,
            message = excluded.message,
            rating = excluded.rating,
            is_published = excluded.is_published
        `;

        args = [
          id,
          required(body.customer_name, 120),
          required(body.message, 2000),
          integer(body.rating, 1, 5),
          integer(body.is_published, 0, 1),
        ];
      }
    }

    else if (section === "configuracoes") {
      if (action !== "save") {
        throw new Error("Ação inválida.");
      }

      const opening = time(body.opening_time);
      const lastStart = time(body.last_start_time);

      if (opening > lastStart) {
        throw new Error("Confira os horários.");
      }

      sql = `
        UPDATE booking_settings SET
          opening_time = ?,
          last_start_time = ?,
          duration_minutes = ?,
          buffer_minutes = ?,
          interval_minutes = ?,
          max_bookings_per_day = ?,
          hold_minutes = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `;

      args = [
        opening,
        lastStart,
        integer(body.duration_minutes, 15, 480),
        integer(body.buffer_minutes, 0, 180),
        integer(body.interval_minutes, 5, 120),
        integer(body.max_bookings_per_day, 1, 30),
        integer(body.hold_minutes, 2, 30),
      ];
    }

    else {
      return response({ error: "Módulo inválido." }, 400);
    }

    await db.batch([
      { sql, args },
      {
        sql: `
          INSERT INTO admin_audit_logs (
            id, user_id, action, entity_type, entity_id
          ) VALUES (?, ?, ?, ?, ?)
        `,
        args: [
          randomUUID(),
          auth.user.id,
          action,
          section,
          id,
        ],
      },
    ], "write");

    return response({ success: true });

  } catch {
    return response({
      error: "Não foi possível salvar. Confira os dados."
    }, 400);
  } finally {
    db.close();
  }
}
