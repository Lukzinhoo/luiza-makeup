import { createClient } from "@libsql/client";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

const name = "Luiza Gomes";
const email = process.env.ADMIN_SETUP_EMAIL
  ?.trim()
  .toLowerCase();

const password = process.env.ADMIN_SETUP_PASSWORD;

if (!url || !authToken) {
  throw new Error("Banco Turso nao configurado.");
}

if (
  !email ||
  email.length > 254 ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
) {
  throw new Error("E-mail invalido.");
}

if (
  !password ||
  password.length < 12 ||
  Buffer.byteLength(password, "utf8") > 72
) {
  throw new Error(
    "A senha precisa ter pelo menos 12 caracteres e no maximo 72 bytes."
  );
}

const db = createClient({ url, authToken });

console.log("========================================");
console.log(" LUIZA MAKEUP - CRIACAO ADMIN");
console.log("========================================");

try {
  await db.execute("SELECT 1");

  console.log("[OK] Banco conectado.");

  const passwordHash = await bcrypt.hash(
    password,
    12
  );

  console.log("[OK] Senha protegida.");

  const tx = await db.transaction("write");

  try {
    const existing = await tx.execute({
      sql: `
        SELECT id
        FROM admin_users
        WHERE email = ?
           OR role = 'owner'
        LIMIT 1
      `,
      args: [email],
    });

    if (existing.rows.length > 0) {
      throw new Error(
        "Ja existe uma conta proprietaria ou este e-mail esta cadastrado."
      );
    }

    await tx.execute({
      sql: `
        INSERT INTO admin_users (
          id,
          name,
          email,
          password_hash,
          role,
          is_active
        )
        VALUES (?, ?, ?, ?, 'owner', 1)
      `,
      args: [
        randomUUID(),
        name,
        email,
        passwordHash,
      ],
    });

    await tx.commit();

  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }

  console.log("[OK] Administradora cadastrada.");

  const result = await db.execute({
    sql: `
      SELECT name, role, is_active
      FROM admin_users
      WHERE email = ?
    `,
    args: [email],
  });

  const user = result.rows[0];

  if (!user) {
    throw new Error("Conta nao localizada.");
  }

  console.log("\n=== VALIDACAO DA CONTA ===");
  console.log("Nome:", user.name);
  console.log("Permissao:", user.role);
  console.log(
    "Status:",
    Number(user.is_active) === 1
      ? "Ativo"
      : "Inativo"
  );

  console.log("\n========================================");
  console.log(" [SUCESSO] CONTA ADMIN CRIADA");
  console.log("========================================");

} catch (error) {
  console.error("[ERRO]", error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
