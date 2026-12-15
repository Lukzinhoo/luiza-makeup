import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  throw new Error("Banco Turso nao configurado.");
}

const db = createClient({ url, authToken });

console.log("========================================");
console.log(" LUIZA MAKEUP - ADMIN MIGRATION");
console.log("========================================");

try {
  await db.execute("SELECT 1");

  console.log("[OK] Banco conectado.");

  await db.batch([
    `CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner'
        CHECK (role IN ('owner', 'admin')),
      is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      revoked_at INTEGER,
      FOREIGN KEY (user_id)
        REFERENCES admin_users(id)
        ON DELETE CASCADE
    )`,

    `CREATE TABLE IF NOT EXISTS admin_login_attempts (
      identifier TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      window_started_at INTEGER NOT NULL,
      locked_until INTEGER,
      updated_at INTEGER NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_admin_sessions_user
      ON admin_sessions(user_id)`,

    `CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry
      ON admin_sessions(expires_at)`,

    `CREATE INDEX IF NOT EXISTS idx_admin_attempts_updated
      ON admin_login_attempts(updated_at)`

  ], "write");

  console.log("[OK] Migracao administrativa aplicada.");

  const expected = [
    "admin_users",
    "admin_sessions",
    "admin_login_attempts"
  ];

  const result = await db.execute(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
    ORDER BY name
  `);

  const tables = result.rows.map(row => row.name);

  console.log("\n=== VALIDACAO DAS TABELAS ===");

  for (const table of expected) {
    if (!tables.includes(table)) {
      throw new Error(`Tabela ausente: ${table}`);
    }

    console.log(`[OK] ${table}`);
  }

  console.log("\n=== TABELAS EXISTENTES ===");

  for (const table of tables) {
    console.log(table);
  }

  console.log("\n========================================");
  console.log(" [SUCESSO] MIGRACAO FINALIZADA");
  console.log("========================================");

} catch (error) {
  console.error("[ERRO]", error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
