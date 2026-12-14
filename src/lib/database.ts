import "server-only";
import { createClient } from "@libsql/client";

export function getDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    throw new Error("Banco de dados não configurado.");
  }

  return createClient({
    url,
    authToken,
  });
}
