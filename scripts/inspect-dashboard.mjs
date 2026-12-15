import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

console.log("========================================");
console.log(" LUIZA MAKEUP - DASHBOARD DIAGNOSTICO");
console.log("========================================");

try {
  await db.execute("SELECT 1");

  console.log("[OK] Banco conectado.");

  const result = await db.execute(`
    SELECT name, sql
    FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `);

  console.log("\n=== ESTRUTURA DO BANCO ===");

  for (const row of result.rows) {
    console.log("\n----------------------------------------");
    console.log("TABELA:", row.name);
    console.log("----------------------------------------");
    console.log(row.sql);
  }

  console.log("\n========================================");
  console.log(" [SUCESSO] DIAGNOSTICO FINALIZADO");
  console.log("========================================");

} catch {
  console.error("[ERRO] Falha ao consultar banco.");
  process.exitCode = 1;
} finally {
  db.close();
}
