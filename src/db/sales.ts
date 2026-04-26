import { getReportRanges } from "../utils/dates";
import { calculateCartTotals } from "../utils/money";
import { BillDetail, CartLine, ReportSummary, Sale, SaleItem } from "../types/models";
import { getDatabase } from "./database";

type SumRow = {
  total: number | null;
};

type CountRow = {
  count: number | null;
};

const requireValidCart = (cart: CartLine[]) => {
  if (!cart.length) {
    throw new Error("Add at least one item to create a bill.");
  }

  for (const line of cart) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`Enter a valid quantity for ${line.item.name}.`);
    }

    if (line.quantity > line.item.stock) {
      throw new Error(`${line.item.name} has only ${line.item.stock} in stock.`);
    }
  }
};

export const createSale = async (cart: CartLine[]) => {
  requireValidCart(cart);

  const totals = calculateCartTotals(cart);
  const db = await getDatabase();
  const createdAt = new Date().toISOString();
  let saleId = 0;

  await db.withTransactionAsync(async () => {
    for (const line of cart) {
      const latest = await db.getFirstAsync<{ stock: number }>("SELECT stock FROM items WHERE id = ?", line.item.id);

      if (!latest) {
        throw new Error(`${line.item.name} no longer exists.`);
      }

      if (latest.stock < line.quantity) {
        throw new Error(`${line.item.name} has only ${latest.stock} in stock.`);
      }
    }

    const saleResult = await db.runAsync(
      "INSERT INTO sales (subtotal, cgst, sgst, total, created_at) VALUES (?, ?, ?, ?, ?)",
      totals.subtotal,
      totals.cgst,
      totals.sgst,
      totals.total,
      createdAt
    );

    saleId = saleResult.lastInsertRowId;

    for (const line of cart) {
      await db.runAsync(
        "INSERT INTO sale_items (sale_id, item_id, item_name, quantity, price, gst_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        saleId,
        line.item.id,
        line.item.name,
        line.quantity,
        line.item.price,
        line.item.gst_rate,
        createdAt
      );

      await db.runAsync("UPDATE items SET stock = stock - ?, updated_at = ? WHERE id = ?", line.quantity, createdAt, line.item.id);
    }
  });

  return saleId;
};

export const listSales = async () => {
  const db = await getDatabase();
  return db.getAllAsync<Sale>("SELECT * FROM sales ORDER BY created_at DESC, id DESC");
};

export const getSaleDetail = async (saleId: number): Promise<BillDetail | null> => {
  const db = await getDatabase();
  const sale = await db.getFirstAsync<Sale>("SELECT * FROM sales WHERE id = ?", saleId);

  if (!sale) {
    return null;
  }

  const items = await db.getAllAsync<SaleItem>("SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id ASC", saleId);
  return { ...sale, items };
};

const sumSalesBetween = async (start: string, end: string) => {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SumRow>(
    "SELECT COALESCE(SUM(total), 0) AS total FROM sales WHERE created_at >= ? AND created_at <= ?",
    start,
    end
  );

  return row?.total ?? 0;
};

export const getReportSummary = async (): Promise<ReportSummary> => {
  const db = await getDatabase();
  const ranges = getReportRanges();

  const [dailySales, monthlySales, quarterlySales, yearlySales, gstRow, soldRow] = await Promise.all([
    sumSalesBetween(ranges.day.start, ranges.day.end),
    sumSalesBetween(ranges.month.start, ranges.month.end),
    sumSalesBetween(ranges.quarter.start, ranges.quarter.end),
    sumSalesBetween(ranges.year.start, ranges.year.end),
    db.getFirstAsync<SumRow>("SELECT COALESCE(SUM(cgst + sgst), 0) AS total FROM sales"),
    db.getFirstAsync<CountRow>("SELECT COALESCE(SUM(quantity), 0) AS count FROM sale_items")
  ]);

  return {
    dailySales,
    monthlySales,
    quarterlySales,
    yearlySales,
    totalGstCollected: gstRow?.total ?? 0,
    totalItemsSold: soldRow?.count ?? 0
  };
};

export const getTopSellingItems = async () => {
  const db = await getDatabase();
  return db.getAllAsync<{ item_name: string; quantity: number; amount: number }>(`
    SELECT item_name, SUM(quantity) AS quantity, SUM(quantity * price) AS amount
    FROM sale_items
    GROUP BY item_name
    ORDER BY quantity DESC
    LIMIT 8
  `);
};
