/**
 * Delete every application table and reclaim the file.
 *
 * Foreign keys are turned off for the duration so the deletes do not
 * depend on order. The `sqlite_sequence` table is cleared too, when it
 * exists, so autoincrement counters start over. Used by the service tests
 * between cases.
 *
 * @param {import("node:sqlite").DatabaseSync} db
 */
export async function truncateAllTables(db) {
  db.exec("PRAGMA foreign_keys = OFF;");
  db.exec("BEGIN TRANSACTION;");

  try {
    const tables = db
      .prepare(
        `
      SELECT name FROM sqlite_master 
      WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
    `,
      )
      .all();

    for (const { name } of tables) {
      db.exec(`DELETE FROM "${name}";`);
    }

    // Reset AUTOINCREMENT counters if the sequence table exists
    const hasSequence = db
      .prepare(
        `
      SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'
    `,
      )
      .get();

    if (hasSequence) {
      db.exec(`DELETE FROM sqlite_sequence;`);
    }

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }

  db.exec("VACUUM;");
}

/**
 * Insert a plain order object. `Date` values are stored as ISO strings,
 * and missing values are stored as null.
 *
 * @param {Record<string, unknown>} order
 * @param {import("node:sqlite").DatabaseSync} db
 */
export async function createOrder(order, db) {
  const data = Object.fromEntries(
    Object.entries(order).map(([key, value]) => [
      key,
      value instanceof Date ? value.toISOString() : (value ?? null),
    ]),
  );

  await db
    .prepare(
      `
    INSERT INTO pizza_order (id, customer_name, pizza_type, status, eta, created_at, updated_at) VALUES (
      :id, :customerName, :pizzaType, :status, :eta, :createdAt, :updatedAt
    )
  `,
    )
    .run(data);
}
