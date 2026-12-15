import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

try {
  await db.batch([
    `
    CREATE TABLE IF NOT EXISTS appointment_billing (
      appointment_id TEXT PRIMARY KEY REFERENCES appointments(id),
      total_cents INTEGER NOT NULL CHECK(total_cents >= 0),
      completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
    `,
    `
    CREATE INDEX IF NOT EXISTS idx_financial_payment_method
    ON financial_entries(payment_method, entry_date)
    `,
    `
    CREATE INDEX IF NOT EXISTS idx_financial_billing
    ON financial_entries(appointment_id, type)
    `
  ], "write");

  console.log("[OK] Controle financeiro dos atendimentos criado.");
  console.log("[OK] Indices financeiros criados.");
  console.log("[OK] Dados existentes preservados.");
} finally {
  db.close();
}
