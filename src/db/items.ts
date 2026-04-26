import { getDatabase } from "./database";
import { GstRate, Item } from "../types/models";

export type ItemInput = {
  name: string;
  price: number;
  stock: number;
  gst_rate: GstRate;
  category: string;
  image_uri?: string | null;
};

const normalizeItem = (input: ItemInput) => ({
  name: input.name.trim(),
  price: Number(input.price),
  stock: Math.trunc(Number(input.stock)),
  gst_rate: input.gst_rate,
  category: input.category.trim(),
  image_uri: input.image_uri?.trim() || null
});

export const validateItemInput = (input: ItemInput) => {
  const item = normalizeItem(input);

  if (!item.name) {
    throw new Error("Item name is required.");
  }

  if (!Number.isFinite(item.price) || item.price < 0) {
    throw new Error("Price must be a valid number.");
  }

  if (!Number.isInteger(item.stock) || item.stock < 0) {
    throw new Error("Stock must be a whole number.");
  }

  return item;
};

export const listItems = async () => {
  const db = await getDatabase();
  return db.getAllAsync<Item>("SELECT * FROM items ORDER BY category COLLATE NOCASE, name COLLATE NOCASE");
};

export const listLowStockItems = async (threshold = 5) => {
  const db = await getDatabase();
  return db.getAllAsync<Item>("SELECT * FROM items WHERE stock <= ? ORDER BY stock ASC, name COLLATE NOCASE", threshold);
};

export const getItemById = async (id: number) => {
  const db = await getDatabase();
  return db.getFirstAsync<Item>("SELECT * FROM items WHERE id = ?", id);
};

export const createItem = async (input: ItemInput) => {
  const item = validateItemInput(input);
  const db = await getDatabase();

  const result = await db.runAsync(
    "INSERT INTO items (name, price, stock, gst_rate, category, image_uri, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    item.name,
    item.price,
    item.stock,
    item.gst_rate,
    item.category,
    item.image_uri,
    new Date().toISOString(),
    new Date().toISOString()
  );

  return result.lastInsertRowId;
};

export const updateItem = async (id: number, input: ItemInput) => {
  const item = validateItemInput(input);
  const db = await getDatabase();

  await db.runAsync(
    "UPDATE items SET name = ?, price = ?, stock = ?, gst_rate = ?, category = ?, image_uri = ?, updated_at = ? WHERE id = ?",
    item.name,
    item.price,
    item.stock,
    item.gst_rate,
    item.category,
    item.image_uri,
    new Date().toISOString(),
    id
  );
};

export const deleteItem = async (id: number) => {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM items WHERE id = ?", id);
};
