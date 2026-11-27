export async function createTables(db) {
  db.exec(`
        CREATE TABLE IF NOT EXISTS pizza_order (
            id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            pizza_type TEXT NOT NULL,
            status TEXT NOT NULL,
            eta REAL,
            created_at TIMESTAMP NOT NULL,
            updated_at TIMESTAMP
        )
    `);
}

export async function closeDb(db) {
  await db.close();
}
