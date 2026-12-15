import "server-only";

import { getDatabase } from "@/lib/database";

export interface DashboardAppointment {
  id: string;
  date: string;
  time: string;
  customer: string;
  service: string;
  status: string;
}

export interface DashboardData {
  appointments: number;
  customers: number;
  pending: number;
  confirmed: number;
  completed: number;
  upcoming: DashboardAppointment[];
}

function getRecifeDateTime() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Recife",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function formatTime(minutes: number) {
  return (
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0")
  );
}

export async function getDashboardData(): Promise<DashboardData> {
  const db = getDatabase();
  const now = getRecifeDateTime();

  try {
    const [summary, upcoming] = await db.batch(
      [
        {
          sql: `
            SELECT
              COUNT(*) AS appointments,

              COUNT(DISTINCT CASE
                WHEN status IN ('confirmed', 'completed')
                THEN NULLIF(TRIM(customer_phone), '')
              END) AS customers,

              COALESCE(SUM(
                CASE WHEN status = 'pending'
                THEN 1 ELSE 0 END
              ), 0) AS pending,

              COALESCE(SUM(
                CASE WHEN status = 'confirmed'
                THEN 1 ELSE 0 END
              ), 0) AS confirmed,

              COALESCE(SUM(
                CASE WHEN status = 'completed'
                THEN 1 ELSE 0 END
              ), 0) AS completed

            FROM appointments

            WHERE status IN (
              'pending',
              'confirmed',
              'completed',
              'cancelled'
            )
          `,
          args: [],
        },
        {
          sql: `
            SELECT
              id,
              booking_date,
              start_minutes,
              customer_name,
              service,
              status

            FROM appointments

            WHERE status IN ('pending', 'confirmed')

              AND (
                booking_date > ?
                OR (
                  booking_date = ?
                  AND start_minutes >= ?
                )
              )

            ORDER BY booking_date, start_minutes

            LIMIT 8
          `,
          args: [
            now.date,
            now.date,
            now.minutes,
          ],
        },
      ],
      "read"
    );

    const row = summary.rows[0];

    return {
      appointments: Number(row?.appointments ?? 0),
      customers: Number(row?.customers ?? 0),
      pending: Number(row?.pending ?? 0),
      confirmed: Number(row?.confirmed ?? 0),
      completed: Number(row?.completed ?? 0),

      upcoming: upcoming.rows.map((item) => ({
        id: String(item.id),
        date: String(item.booking_date),
        time: formatTime(Number(item.start_minutes)),
        customer: String(item.customer_name ?? "Não informado"),
        service: String(item.service ?? "Não informado"),
        status: String(item.status),
      })),
    };
  } finally {
    db.close();
  }
}
