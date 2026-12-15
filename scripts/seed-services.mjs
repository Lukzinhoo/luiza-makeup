import { createClient } from "@libsql/client";
import { randomUUID } from "node:crypto";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const services = [
  ["Make Express / Dia a Dia", 6000, 8000],
  ["Maquiagem Social", 8500, 11000],
  ["Maquiagem Glam / Festa", 11000, 14000],
  ["Maquiagem Artística", 10000, 18000],
];

try {
  await db.batch(
    services.map(([name, min, max]) => ({
      sql: `
        INSERT INTO services
          (id, name, min_price_cents,
           max_price_cents, duration_minutes)
        VALUES (?, ?, ?, ?, 90)
        ON CONFLICT(name) DO NOTHING
      `,
      args: [randomUUID(), name, min, max],
    })),
    "write"
  );

  console.log("[OK] Catalogo inicial cadastrado.");
} catch {
  console.error("[ERRO] Falha ao cadastrar servicos.");
  process.exitCode = 1;
} finally {
  db.close();
}
