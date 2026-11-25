import { DatabaseSync } from "node:sqlite";

export class Db {
  #path;
  #db;
  #orders = new WeakMap();

  constructor(path) {
    this.#path = path;
    this.#db = null;
  }

  async createTables() {
    const db = await this.#connect();

    db.exec(`
        CREATE TABLE IF NOT EXISTS order(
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

  async #connect() {
    if (this.#db) return this.#db;

    this.#db = new DatabaseSync(this.#path || ":memory:");

    return this.#db;
  }

  async #query(sql, params) {
    const db = await this.connect();

    return db.prepare(sql).all(params);
  }
}
