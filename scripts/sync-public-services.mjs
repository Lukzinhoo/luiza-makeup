import { createClient } from "@libsql/client";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const descriptions = [
  [
    "Make Express / Dia a Dia",
    "Preparação de pele leve, correção suave, máscara de cílios, blush/contorno e gloss ou batom."
  ],
  [
    "Maquiagem Social",
    "Pele completa com boa cobertura, olhos esfumados (neutros ou coloridos), delineado e cílios postiços tradicionais inclusos."
  ],
  [
    "Maquiagem Glam / Festa",
    "Pele blindada (alta durabilidade), técnicas mais elaboradas (cut crease, glitter, pigmentos, brilho intenso) e cílios postiços volumosos."
  ],
  [
    "Maquiagem Artística",
    "Produções temáticas (Halloween, Carnaval, ensaios criativos, personagens) com pinturas faciais, pedrarias, sangue artificial ou efeitos especiais."
  ],
];

try {
  await db.batch(
    descriptions.map(([name, description]) => ({
      sql: `
        UPDATE services
        SET description = ?
        WHERE name = ?
        AND TRIM(COALESCE(description, '')) = ''
      `,
      args: [description, name],
    })),
    "write"
  );

  console.log("[OK] Descricoes originais preservadas.");
} finally {
  db.close();
}
