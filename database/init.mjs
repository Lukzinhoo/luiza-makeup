import { createClient } from "@libsql/client";

const db = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN
});

console.log("========================================");
console.log("    LUIZA MAKEUP - CRIACAO DO BANCO");
console.log("========================================");

try {
    await db.execute("SELECT 1");

    console.log("[OK] Turso conectado.");

    await db.execute(`
        CREATE TABLE IF NOT EXISTS booking_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            opening_time TEXT NOT NULL DEFAULT '08:00',
            last_start_time TEXT NOT NULL DEFAULT '18:00',
            duration_minutes INTEGER NOT NULL DEFAULT 90,
            buffer_minutes INTEGER NOT NULL DEFAULT 30,
            interval_minutes INTEGER NOT NULL DEFAULT 30,
            max_bookings_per_day INTEGER NOT NULL DEFAULT 2,
            hold_minutes INTEGER NOT NULL DEFAULT 10,
            timezone TEXT NOT NULL DEFAULT 'America/Recife',
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    console.log("[OK] booking_settings criada.");

    await db.execute(`
        INSERT OR IGNORE INTO booking_settings (id)
        VALUES (1)
    `);

    console.log("[OK] Configuracoes iniciais inseridas.");

    await db.execute(`
        CREATE TABLE IF NOT EXISTS appointments (
            id TEXT PRIMARY KEY,
            booking_date TEXT NOT NULL,
            start_minutes INTEGER NOT NULL,
            end_minutes INTEGER NOT NULL,
            blocked_until_minutes INTEGER NOT NULL,
            service TEXT,
            customer_name TEXT,
            customer_phone TEXT,
            customer_address TEXT,
            notes TEXT,
            hold_token_hash TEXT,
            status TEXT NOT NULL DEFAULT 'held'
                CHECK (status IN (
                    'held',
                    'pending',
                    'confirmed',
                    'cancelled',
                    'completed',
                    'expired'
                )),
            expires_at INTEGER,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            CHECK (start_minutes >= 0),
            CHECK (end_minutes > start_minutes),
            CHECK (blocked_until_minutes >= end_minutes)
        )
    `);

    console.log("[OK] appointments criada.");

    await db.execute(`
        CREATE TABLE IF NOT EXISTS blocked_dates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            blocked_date TEXT NOT NULL UNIQUE,
            reason TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    console.log("[OK] blocked_dates criada.");

    await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_appointments_date
        ON appointments (booking_date)
    `);

    await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_appointments_status
        ON appointments (status)
    `);

    await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_appointments_expiration
        ON appointments (expires_at)
    `);

    await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_appointments_availability
        ON appointments (
            booking_date,
            status,
            start_minutes,
            blocked_until_minutes
        )
    `);

    console.log("[OK] Indices criados.");

    const tables = await db.execute(`
        SELECT name FROM sqlite_master
        WHERE type = 'table'
        ORDER BY name
    `);

    console.log("\n=== TABELAS EXISTENTES ===");
    console.table(tables.rows);

    const settings = await db.execute(`
        SELECT * FROM booking_settings WHERE id = 1
    `);

    console.log("\n=== CONFIGURACOES DA AGENDA ===");
    console.table(settings.rows);

    console.log("\n[SUCESSO] Banco preparado!");

} catch (error) {
    const token = process.env.TURSO_AUTH_TOKEN;
    const message = String(error.message);

    console.error("[ERRO]", error.code || error.name);
    console.error(
        token ? message.split(token).join("[OCULTO]") : message
    );

    process.exitCode = 1;
} finally {
    db.close();
}
