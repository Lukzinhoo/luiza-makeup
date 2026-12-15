import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";
import { getAdminSession } from "@/lib/admin/session";

const queries = {
  agenda: `
    SELECT id, booking_date, start_minutes, end_minutes,
      customer_name, customer_phone, service, status,
      (
        SELECT total_cents FROM appointment_billing
        WHERE appointment_id = appointments.id
      ) AS total_cents,
      COALESCE((
        SELECT SUM(amount_cents)
        FROM financial_entries
        WHERE appointment_id = appointments.id
          AND type = 'income'
      ), 0) AS paid_cents
    FROM appointments
    WHERE status IN ('pending','confirmed','completed','cancelled')
    ORDER BY booking_date DESC, start_minutes
    LIMIT 200
  `,
  clientes: `
    SELECT id, name, phone, email, created_at
    FROM customers
    ORDER BY name
    LIMIT 200
  `,
  servicos: `
    SELECT id, name, description, min_price_cents,
      max_price_cents, duration_minutes, is_active
    FROM services
    ORDER BY name
    LIMIT 200
  `,
  disponibilidade: `
    SELECT id, blocked_date, reason
    FROM blocked_dates
    ORDER BY blocked_date
    LIMIT 200
  `,
  financeiro: `
    SELECT id, type, description, amount_cents,
      category, payment_method, entry_date
    FROM financial_entries
    ORDER BY entry_date DESC, created_at DESC
    LIMIT 200
  `,
  portfolio: `
    SELECT id, title, image_url, description, is_published
    FROM portfolio_items
    ORDER BY created_at DESC
    LIMIT 200
  `,
  avaliacoes: `
    SELECT id, customer_name, message, rating, is_published
    FROM testimonials
    ORDER BY created_at DESC
    LIMIT 200
  `,
  configuracoes: `
    SELECT opening_time, last_start_time, duration_minutes,
      buffer_minutes, interval_minutes, max_bookings_per_day,
      hold_minutes, timezone
    FROM booking_settings
    WHERE id = 1
  `,
} as const;

function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function validOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  const expected = process.env.NODE_ENV === "production"
    ? process.env.ADMIN_APP_ORIGIN
    : new URL(request.url).origin;

  return Boolean(
    origin && expected &&
    origin === expected &&
    (process.env.NODE_ENV !== "production" ||
      expected.startsWith("https://"))
  );
}

function validDate(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) return false;

  const date = new Date(value + "T00:00:00Z");

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function clean(value: unknown, max = 200) {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

export async function GET(request: NextRequest) {
  const auth = await getAdminSession();

  if (!auth) {
    return response({ error: "Não autorizado." }, 401);
  }

  const moduleKey = request.nextUrl.searchParams.get("module") ?? "";

  if (!Object.prototype.hasOwnProperty.call(queries, moduleKey)) {
    return response({ error: "Módulo inválido." }, 400);
  }

  const db = getDatabase();

  try {
    const result = await db.execute(
      queries[moduleKey as keyof typeof queries]
    );

    let summary = null;

    if (moduleKey === "financeiro") {
      const totals = await db.execute(`
        SELECT
          COALESCE(SUM(CASE WHEN type = 'income'
            THEN amount_cents ELSE 0 END), 0) AS income,
          COALESCE(SUM(CASE WHEN type = 'expense'
            THEN amount_cents ELSE 0 END), 0) AS expense
        FROM financial_entries
      `);

      summary = totals.rows[0];
    }

    return response({ rows: result.rows, summary });
  } catch {
    return response({ error: "Falha ao consultar dados." }, 500);
  } finally {
    db.close();
  }
}

export async function POST(request: NextRequest) {
  if (!validOrigin(request)) {
    return response({ error: "Origem não autorizada." }, 403);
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
      const { value, done } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > 16384) {
        await reader.cancel();
        return response({ error: "Solicitação muito grande." }, 413);
      }

      raw += decoder.decode(value, { stream: true });
    }

    raw += decoder.decode();
    body = JSON.parse(raw);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response({ error: "Dados inválidos." }, 400);
    }
  } catch {
    return response({ error: "Dados inválidos." }, 400);
  }

  const id = randomUUID();
  const action = clean(body.action);
  const db = getDatabase();

  try {
    switch (action) {
      case "appointment_complete":
      case "appointment_payment": {
        const appointmentId = clean(body.id, 100);
        const requestId = clean(body.request_id, 100);
        const received = body.received_cents;
        const total = body.total_cents;
        const method = clean(body.payment_method, 50);

        const methods = [
          "Pix",
          "Dinheiro",
          "Cartão de crédito",
          "Cartão de débito",
          "Transferência",
          "Outro",
        ];

        const completing = action === "appointment_complete";

        if (
          !appointmentId ||
          !/^[a-f0-9-]{36}$/i.test(requestId) ||
          typeof received !== "number" ||
          !Number.isSafeInteger(received) ||
          received < 0 ||
          received > 100000000 ||
          (!completing && received === 0) ||
          (received > 0 && !methods.includes(method)) ||
          (completing && (
            typeof total !== "number" ||
            !Number.isSafeInteger(total) ||
            total < 0 ||
            total > 100000000
          ))
        ) {
          return response({
            error: "Confira os valores e o método de pagamento."
          }, 400);
        }

        const paymentId = `payment-${requestId}`;

        const tx = await db.transaction("write");

        try {
          const result = await tx.execute({
            sql: `
              SELECT a.id, a.status, a.service, a.customer_name,
                b.total_cents,
                COALESCE((
                  SELECT SUM(f.amount_cents)
                  FROM financial_entries f
                  WHERE f.appointment_id = a.id
                    AND f.type = 'income'
                ), 0) AS paid_cents
              FROM appointments a
              LEFT JOIN appointment_billing b
                ON b.appointment_id = a.id
              WHERE a.id = ?
            `,
            args: [appointmentId],
          });

          const appointment = result.rows[0];

          if (!appointment) {
            return response({
              error: "Atendimento não encontrado."
            }, 404);
          }

          const duplicate = await tx.execute({
            sql: `
              SELECT id FROM financial_entries
              WHERE id = ? AND appointment_id = ?
            `,
            args: [paymentId, appointmentId],
          });

          if (duplicate.rows.length) {
            return response({ success: true });
          }

          if (
            completing &&
            appointment.status !== "confirmed"
          ) {
            return response({
              error: "Este atendimento já foi concluído ou não está confirmado."
            }, 409);
          }

          if (
            !completing &&
            (
              appointment.status !== "completed" ||
              appointment.total_cents === null
            )
          ) {
            return response({
              error: "Atendimento sem cobrança registrada."
            }, 409);
          }

          const finalTotal = completing
            ? Number(total)
            : Number(appointment.total_cents);

          const alreadyPaid = Number(appointment.paid_cents);

          if (alreadyPaid + received > finalTotal) {
            return response({
              error: "O pagamento ultrapassa o saldo do atendimento."
            }, 400);
          }

          if (completing) {
            await tx.execute({
              sql: `
                INSERT INTO appointment_billing
                  (appointment_id, total_cents)
                VALUES (?, ?)
              `,
              args: [appointmentId, finalTotal],
            });

            await tx.execute({
              sql: `
                UPDATE appointments
                SET status = 'completed',
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND status = 'confirmed'
              `,
              args: [appointmentId],
            });
          }

          if (received > 0) {
            const today = new Intl.DateTimeFormat("sv-SE", {
              timeZone: "America/Recife",
            }).format(new Date());

            await tx.execute({
              sql: `
                INSERT INTO financial_entries (
                  id, appointment_id, type,
                  description, amount_cents,
                  category, payment_method, entry_date
                )
                VALUES (?, ?, 'income', ?, ?, ?, ?, ?)
              `,
              args: [
                paymentId,
                appointmentId,
                `${appointment.service ?? "Atendimento"} - ${appointment.customer_name ?? "Cliente"}`,
                received,
                "Atendimentos",
                method,
                today,
              ],
            });
          }

          await tx.execute({
            sql: `
              INSERT INTO admin_audit_logs (
                id, user_id, action,
                entity_type, entity_id
              ) VALUES (?, ?, ?, ?, ?)
            `,
            args: [
              randomUUID(),
              auth.user.id,
              action,
              "appointment",
              appointmentId,
            ],
          });

          await tx.commit();

          return response({
            success: true,
            total_cents: finalTotal,
            paid_cents: alreadyPaid + received,
            remaining_cents: finalTotal - alreadyPaid - received,
          });

        } finally {
          tx.close();
        }
      }

      case "appointment_status": {
        const status = clean(body.status);
        const appointmentId = clean(body.id);

        const previous: Record<string, string[]> = {
          confirmed: ["pending"],
          cancelled: ["pending", "confirmed"],

        };

        if (!Object.hasOwn(previous, status) || !appointmentId) {
          return response({ error: "Operação inválida." }, 400);
        }

        const allowed = previous[status];
        const placeholders = allowed.map(() => "?").join(",");

        const result = await db.execute({
          sql: `
            UPDATE appointments
            SET status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND status IN (${placeholders})
          `,
          args: [status, appointmentId, ...allowed],
        });

        if (result.rowsAffected !== 1) {
          return response({
            error: "Transição de status não permitida."
          }, 409);
        }

        break;
      }

      case "customer_create": {
        const name = clean(body.name, 120);
        const phone = clean(body.phone).replace(/\D/g, "");
        const email = clean(body.email);

        if (name.length < 3 || !/^\d{10,11}$/.test(phone)) {
          return response({ error: "Confira nome e telefone." }, 400);
        }

        await db.execute({
          sql: `
            INSERT INTO customers (id, name, phone, email)
            VALUES (?, ?, ?, ?)
          `,
          args: [id, name, phone, email || null],
        });

        break;
      }

      case "finance_create": {
        const type = clean(body.type);
        const description = clean(body.description);
        const amount = Number(body.amount_cents);

        if (
          !["income", "expense"].includes(type) ||
          !description ||
          !Number.isSafeInteger(amount) ||
          amount <= 0 ||
          amount > 100000000 ||
          !validDate(body.entry_date)
        ) {
          return response({ error: "Confira os dados financeiros." }, 400);
        }

        await db.execute({
          sql: `
            INSERT INTO financial_entries
              (id, type, description, amount_cents,
               category, payment_method, entry_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            id, type, description, amount,
            clean(body.category),
            clean(body.payment_method),
            body.entry_date,
          ],
        });

        break;
      }

      case "date_block": {
        if (!validDate(body.date)) {
          return response({ error: "Data inválida." }, 400);
        }

        const result = await db.execute({
          sql: `
            INSERT INTO blocked_dates (blocked_date, reason)
            SELECT ?, ?
            WHERE NOT EXISTS (
              SELECT 1 FROM appointments
              WHERE booking_date = ?
              AND (
                status IN ('pending','confirmed')
                OR (status = 'held' AND expires_at > unixepoch())
              )
            )
            ON CONFLICT(blocked_date) DO NOTHING
          `,
          args: [body.date, clean(body.reason), body.date],
        });

        if (result.rowsAffected !== 1) {
          return response({
            error: "Data já bloqueada ou com reservas ativas."
          }, 409);
        }

        break;
      }

      case "date_unblock": {
        if (!validDate(body.date)) {
          return response({ error: "Data inválida." }, 400);
        }

        await db.execute({
          sql: "DELETE FROM blocked_dates WHERE blocked_date = ?",
          args: [body.date],
        });

        break;
      }

      case "service_create": {
        const name = clean(body.name);
        const min = Number(body.min_price_cents);
        const max = Number(body.max_price_cents);
        const duration = Number(body.duration_minutes);

        if (
          !name ||
          !Number.isSafeInteger(min) ||
          !Number.isSafeInteger(max) ||
          min < 0 || max < min || max > 10000000 ||
          !Number.isInteger(duration) ||
          duration < 15 || duration > 480
        ) {
          return response({ error: "Confira os dados do serviço." }, 400);
        }

        await db.execute({
          sql: `
            INSERT INTO services
              (id, name, description, min_price_cents,
               max_price_cents, duration_minutes)
            VALUES (?, ?, ?, ?, ?, ?)
          `,
          args: [
            id, name, clean(body.description, 1000),
            min, max, duration,
          ],
        });

        break;
      }

      case "portfolio_create": {
        const title = clean(body.title);
        const image = clean(body.image_url, 2000);

        let url;

        try {
          url = new URL(image);
        } catch {
          return response({ error: "URL inválida." }, 400);
        }

        if (!title || url.protocol !== "https:" ||
            url.username || url.password) {
          return response({ error: "Informe uma imagem HTTPS." }, 400);
        }

        await db.execute({
          sql: `
            INSERT INTO portfolio_items
              (id, title, image_url, description)
            VALUES (?, ?, ?, ?)
          `,
          args: [id, title, image, clean(body.description, 1000)],
        });

        break;
      }

      case "testimonial_create": {
        const name = clean(body.customer_name, 120);
        const message = clean(body.message, 1000);
        const rating = Number(body.rating);

        if (!name || !message || !Number.isInteger(rating) ||
            rating < 1 || rating > 5) {
          return response({ error: "Avaliação inválida." }, 400);
        }

        await db.execute({
          sql: `
            INSERT INTO testimonials
              (id, customer_name, message, rating)
            VALUES (?, ?, ?, ?)
          `,
          args: [id, name, message, rating],
        });

        break;
      }

      default:
        return response({ error: "Operação inválida." }, 400);
    }

    return response({ success: true });

  } catch {
    return response({
      error: "Não foi possível concluir a operação. Confira os dados."
    }, 500);
  } finally {
    db.close();
  }
}



