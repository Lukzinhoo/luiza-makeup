import { NextRequest, NextResponse } from "next/server";
import { getDatabase } from "@/lib/database";
import { getAdminSession } from "@/lib/admin/session";

function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: NextRequest) {
  const auth = await getAdminSession();

  if (!auth) {
    return response({ error: "Não autorizado." }, 401);
  }

  const id = request.nextUrl.searchParams.get("id");
  const db = getDatabase();

  try {
    if (id) {
      const customer = await db.execute({
        sql: "SELECT * FROM customers WHERE id = ?",
        args: [id],
      });

      if (!customer.rows.length) {
        return response({ error: "Cliente não encontrada." }, 404);
      }

      const phone = String(customer.rows[0].phone);

      const history = await db.execute({
        sql: `
          SELECT id, booking_date, start_minutes,
            end_minutes, service, status,
            customer_address, notes
          FROM appointments
          WHERE customer_phone = ?
          AND status IN (
            'pending','confirmed','completed','cancelled'
          )
          ORDER BY booking_date DESC, start_minutes DESC
        `,
        args: [phone],
      });

      return response({
        customer: customer.rows[0],
        history: history.rows,
      });
    }

    const result = await db.execute(`
      SELECT
        c.id,
        c.name,
        c.phone,
        c.email,
        c.notes,
        c.created_at,

        (
          SELECT COUNT(*)
          FROM appointments a
          WHERE a.customer_phone = c.phone
          AND a.status = 'completed'
        ) AS total_completed,

        (
          SELECT COUNT(*)
          FROM appointments a
          WHERE a.customer_phone = c.phone
          AND a.status IN ('pending','confirmed')
        ) AS total_pending,

        (
          SELECT MAX(a.booking_date)
          FROM appointments a
          WHERE a.customer_phone = c.phone
          AND a.status = 'completed'
        ) AS last_appointment,

        (
          SELECT a.customer_address
          FROM appointments a
          WHERE a.customer_phone = c.phone
          AND a.status IN ('pending','confirmed','completed')
          ORDER BY a.updated_at DESC, a.id DESC
          LIMIT 1
        ) AS address,

        (
          SELECT COALESCE(SUM(f.amount_cents), 0)
          FROM financial_entries f
          JOIN appointments a ON a.id = f.appointment_id
          WHERE a.customer_phone = c.phone
          AND f.type = 'income'
        ) AS total_paid

      FROM customers c
      ORDER BY c.name COLLATE NOCASE
    `);

    return response({ customers: result.rows });

  } catch {
    return response({ error: "Falha ao consultar clientes." }, 500);
  } finally {
    db.close();
  }
}

export async function PATCH(request: NextRequest) {
  const origin = request.headers.get("origin");

  const expected = process.env.NODE_ENV === "production"
    ? process.env.ADMIN_APP_ORIGIN
    : new URL(request.url).origin;

  if (!origin || !expected || origin !== expected ||
      (process.env.NODE_ENV === "production" &&
       !expected.startsWith("https://"))) {
    return response({ error: "Origem inválida." }, 403);
  }

  const auth = await getAdminSession();

  if (!auth) {
    return response({ error: "Não autorizado." }, 401);
  }

  if (auth.user.role !== "owner") {
    return response({ error: "Acesso restrito." }, 403);
  }

  if (!request.headers.get("content-type")
      ?.toLowerCase().startsWith("application/json")) {
    return response({ error: "Formato inválido." }, 415);
  }

  let body;

  try {
    const reader = request.body?.getReader();

    if (!reader) {
      return response({ error: "Corpo inválido." }, 400);
    }

    const decoder = new TextDecoder();
    let raw = "";
    let size = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      size += value.byteLength;

      if (size > 16384) {
        await reader.cancel();
        return response({ error: "Dados muito grandes." }, 413);
      }

      raw += decoder.decode(value, { stream: true });
    }

    raw += decoder.decode();
    body = JSON.parse(raw);

  } catch {
    return response({ error: "Dados inválidos." }, 400);
  }

  if (!body ||
      typeof body.id !== "string" ||
      typeof body.name !== "string" ||
      typeof body.email !== "string" ||
      typeof body.notes !== "string" ||
      body.name.trim().length < 3 ||
      body.name.length > 120 ||
      body.email.length > 254 ||
      body.notes.length > 3000 ||
      (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) {
    return response({ error: "Confira os dados." }, 400);
  }

  const db = getDatabase();

  try {
    const result = await db.execute({
      sql: `
        UPDATE customers
        SET name = ?, email = ?, notes = ?
        WHERE id = ?
      `,
      args: [
        body.name.trim(),
        body.email.trim() || null,
        body.notes.trim(),
        body.id,
      ],
    });

    if (result.rowsAffected !== 1) {
      return response({ error: "Cliente não encontrada." }, 404);
    }

    return response({ success: true });

  } catch {
    return response({ error: "Falha ao atualizar cliente." }, 500);
  } finally {
    db.close();
  }
}
