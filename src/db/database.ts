import * as SQLite from "expo-sqlite";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDatabase = () => {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync("offline_pos_gst.db");
  }

  return dbPromise;
};

export const initDatabase = async () => {
  const db = await getDatabase();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL CHECK(price >= 0),
      stock INTEGER NOT NULL CHECK(stock >= 0),
      gst_rate INTEGER NOT NULL CHECK(gst_rate IN (0, 5, 12, 18)),
      category TEXT NOT NULL DEFAULT '',
      image_uri TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subtotal REAL NOT NULL,
      cgst REAL NOT NULL,
      sgst REAL NOT NULL,
      total REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      item_id INTEGER,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      price REAL NOT NULL,
      gst_rate INTEGER NOT NULL CHECK(gst_rate IN (0, 5, 12, 18)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
  `);

  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(items)");
  const hasImageUri = columns.some((column) => column.name === "image_uri");

  if (!hasImageUri) {
    await db.runAsync("ALTER TABLE items ADD COLUMN image_uri TEXT");
  }
};

export const resetSalesTables = async () => {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM sale_items");
    await db.runAsync("DELETE FROM sales");
  });
};

export const resetAllTables = async () => {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM sale_items");
    await db.runAsync("DELETE FROM sales");
    await db.runAsync("DELETE FROM items");
  });
};
