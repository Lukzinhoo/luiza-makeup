import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const migrations = [
  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    min_price_cents INTEGER NOT NULL CHECK(min_price_cents >= 0),
    max_price_cents INTEGER NOT NULL CHECK(max_price_cents >= min_price_cents),
    duration_minutes INTEGER NOT NULL DEFAULT 90,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS financial_entries (
    id TEXT PRIMARY KEY,
    appointment_id TEXT REFERENCES appointments(id),
    type TEXT NOT NULL CHECK(type IN ('income','expense')),
    description TEXT NOT NULL,
    amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
    category TEXT,
    payment_method TEXT,
    entry_date TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS portfolio_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    image_url TEXT NOT NULL,
    description TEXT,
    is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS testimonials (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    message TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES admin_users(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE INDEX IF NOT EXISTS idx_appointments_admin
    ON appointments(booking_date, status, start_minutes)`,

  `CREATE INDEX IF NOT EXISTS idx_financial_date
    ON financial_entries(entry_date)`,

  `CREATE INDEX IF NOT EXISTS idx_audit_date
    ON admin_audit_logs(created_at)`
];

try {
  await db.batch(migrations, "write");

  const result = await db.execute(`
    SELECT name FROM sqlite_master
    WHERE type = 'table'
    ORDER BY name
  `);

  console.log("=== TABELAS DISPONIVEIS ===");

  for (const row of result.rows) {
    console.log("[OK]", row.name);
  }

  console.log("[SUCESSO] Migracao concluida.");
} catch (error) {
  console.error("[ERRO]", error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
