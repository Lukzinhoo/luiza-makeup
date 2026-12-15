import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

try {
  await db.batch([
    `
    CREATE INDEX IF NOT EXISTS idx_appointments_customer_history
    ON appointments(customer_phone, booking_date, status)
    `,
    `
    CREATE INDEX IF NOT EXISTS idx_financial_appointment
    ON financial_entries(appointment_id, type)
    `
  ], "write");

  console.log("[OK] Indices do CRM criados.");
  console.log("[OK] Nenhum cadastro removido.");
} finally {
  db.close();
}
