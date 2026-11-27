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
