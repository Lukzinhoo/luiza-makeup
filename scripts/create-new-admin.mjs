import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

const name = process.env.NEW_ADMIN_NAME?.trim();
const email = process.env.NEW_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.NEW_ADMIN_PASSWORD;

if (!name || !email || !password) {
  throw new Error("Preencha todos os campos.");
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("E-mail invalido.");
}

if (
  password.length < 12 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  throw new Error("A senha deve ter pelo menos 12 caracteres e no maximo 72 bytes.");
}

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

try {
  const existing = await db.execute({
    sql: "SELECT id FROM admin_users WHERE email = ? COLLATE NOCASE",
    args: [email],
  });

  if (existing.rows.length > 0) {
    throw new Error("Este e-mail ja esta cadastrado.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await db.execute({
    sql: `
      INSERT INTO admin_users (
        id, name, email, password_hash,
        role, is_active
      )
      VALUES (?, ?, ?, ?, 'owner', 1)
    `,
    args: [
      randomUUID(),
      name,
      email,
      passwordHash
    ],
  });

  console.log("\n========================================");
  console.log(" NOVO ADMINISTRADOR CRIADO");
  console.log("========================================");
  console.log("Nome:", name);
  console.log("E-mail:", email);
  console.log("Permissao: Proprietario");
  console.log("Status: Ativo");
  console.log("[OK] Senha protegida com bcrypt.");
  console.log("[OK] Usuario anterior preservado.");
} finally {
  db.close();
}
