import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/database";

export async function GET() {
  const db = getDatabase();

  try {
    const [services, portfolio, testimonials, settings] =
      await Promise.all([
        db.execute(`
          SELECT id, name, description,
            min_price_cents, max_price_cents,
            duration_minutes
          FROM services
          WHERE is_active = 1
          ORDER BY name
        `),

        db.execute(`
          SELECT id, title, image_url, description
          FROM portfolio_items
          WHERE is_published = 1
          ORDER BY created_at DESC
        `),

        db.execute(`
          SELECT id, customer_name, message, rating
          FROM testimonials
          WHERE is_published = 1
          ORDER BY created_at DESC
        `),

        db.execute(`
          SELECT opening_time, last_start_time,
            duration_minutes, max_bookings_per_day,
            timezone
          FROM booking_settings
          WHERE id = 1
        `),
      ]);

    return NextResponse.json({
      services: services.rows,
      portfolio: portfolio.rows,
      testimonials: testimonials.rows,
      settings: settings.rows[0] ?? null,
    }, {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });

  } catch {
    return NextResponse.json({
      error: "Não foi possível carregar o conteúdo."
    }, { status: 500 });
  } finally {
    db.close();
  }
}
