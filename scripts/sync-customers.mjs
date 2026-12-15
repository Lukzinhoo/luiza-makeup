import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

try {
  await db.batch([
    `
    CREATE TRIGGER IF NOT EXISTS trg_customer_booking_update
    AFTER UPDATE ON appointments
    WHEN NEW.status IN ('pending','confirmed','completed')
      AND LENGTH(TRIM(COALESCE(NEW.customer_name,''))) >= 3
      AND LENGTH(TRIM(COALESCE(NEW.customer_phone,''))) IN (10,11)
    BEGIN
      INSERT INTO customers (id, name, phone)
      VALUES (
        LOWER(HEX(RANDOMBLOB(16))),
        TRIM(NEW.customer_name),
        TRIM(NEW.customer_phone)
      )
      ON CONFLICT(phone) DO NOTHING;
    END
    `,
    `
    CREATE TRIGGER IF NOT EXISTS trg_customer_booking_insert
    AFTER INSERT ON appointments
    WHEN NEW.status IN ('pending','confirmed','completed')
      AND LENGTH(TRIM(COALESCE(NEW.customer_name,''))) >= 3
      AND LENGTH(TRIM(COALESCE(NEW.customer_phone,''))) IN (10,11)
    BEGIN
      INSERT INTO customers (id, name, phone)
      VALUES (
        LOWER(HEX(RANDOMBLOB(16))),
        TRIM(NEW.customer_name),
        TRIM(NEW.customer_phone)
      )
      ON CONFLICT(phone) DO NOTHING;
    END
    `,
    `
    INSERT INTO customers (id, name, phone)
    SELECT
      LOWER(HEX(RANDOMBLOB(16))),
      TRIM(customer_name),
      TRIM(customer_phone)
    FROM appointments
    WHERE status IN ('pending','confirmed','completed')
      AND LENGTH(TRIM(COALESCE(customer_name,''))) >= 3
      AND LENGTH(TRIM(COALESCE(customer_phone,''))) IN (10,11)
    ORDER BY updated_at DESC, id DESC
    ON CONFLICT(phone) DO NOTHING
    `
  ], "write");

  const result = await db.execute(
    "SELECT COUNT(*) AS total FROM customers"
  );

  console.log("[OK] Cadastro automatico ativado.");
  console.log("[OK] Clientes cadastradas:", result.rows[0].total);
  console.log("[OK] Agendamentos preservados.");

} catch (error) {
  console.error("[ERRO]", error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
