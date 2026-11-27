/**
 * Create the order table when it is not already there.
 *
 * `eta` is a number of minutes. `created_at` is required. `updated_at`
 * stays null until the order changes.
 *
 * @param {import("node:sqlite").DatabaseSync} db
 */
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

/**
 * Close the database handle.
 *
 * @param {import("node:sqlite").DatabaseSync} db
 */
export async function closeDb(db) {
  await db.close();
}
