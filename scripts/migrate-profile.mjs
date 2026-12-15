import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

try {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS professional_profile (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      name TEXT NOT NULL,
      biography TEXT NOT NULL DEFAULT '',
      instagram TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      photo TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `INSERT OR IGNORE INTO professional_profile
      (id, name, biography, message)
      VALUES (
        1,
        'Luiza Gomes',
        'Maquiagem pensada para valorizar sua beleza.',
        'Olá, Luiza! Gostaria de saber mais sobre seus serviços.'
      )`
  ], "write");

  console.log("[OK] Perfil profissional criado.");
  console.log("[OK] Dados existentes preservados.");
} finally {
  db.close();
}
