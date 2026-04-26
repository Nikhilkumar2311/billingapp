import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Alert } from "react-native";
import { BackupPayload, Item, Sale, SaleItem } from "../types/models";
import { formatAmount, lineGst, roundMoney } from "../utils/money";
import { getDatabase, initDatabase, resetAllTables } from "./database";

const APP_ID = "shopsetu-pos";
const LEGACY_APP_ID = "offline-pos-gst";

const csvEscape = (value: unknown) => {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
};

const toCsv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) {
    return "";
  }

  const headers = Object.keys(rows[0]);
  const body = rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","));
  return [headers.join(","), ...body].join("\n");
};

const sectionCsv = (title: string, rows: Record<string, unknown>[]) => {
  if (!rows.length) {
    return `${title}\nNo data\n`;
  }

  return `${title}\n${toCsv(rows)}\n`;
};

const buildReadableCsv = (backup: BackupPayload) => {
  const saleById = new Map(backup.sales.map((sale) => [sale.id, sale]));

  const inventoryRows = backup.items.map((item) => ({
    "Item ID": item.id,
    "Item Name": item.name,
    Category: item.category || "Uncategorised",
    "Selling Price": formatAmount(item.price),
    "Stock Available": item.stock,
    "GST Rate": `${item.gst_rate}%`,
    "Image Saved": item.image_uri ? "Yes" : "No"
  }));

  const billRows = backup.sales.map((sale) => {
    const itemCount = backup.sale_items
      .filter((item) => item.sale_id === sale.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    return {
      "Bill No": sale.id,
      "Bill Date": sale.created_at,
      "Total Items": itemCount,
      Subtotal: formatAmount(sale.subtotal),
      CGST: formatAmount(sale.cgst),
      SGST: formatAmount(sale.sgst),
      "Total GST": formatAmount(sale.cgst + sale.sgst),
      "Final Total": formatAmount(sale.total)
    };
  });

  const billItemRows = backup.sale_items.map((item) => {
    const sale = saleById.get(item.sale_id);
    const taxable = item.price * item.quantity;
    const gst = lineGst(item.price, item.quantity, item.gst_rate);

    return {
      "Bill No": item.sale_id,
      "Bill Date": sale?.created_at ?? "",
      "Item Name": item.item_name,
      Quantity: item.quantity,
      "Unit Price": formatAmount(item.price),
      "Taxable Amount": formatAmount(taxable),
      "GST Rate": `${item.gst_rate}%`,
      CGST: formatAmount(roundMoney(gst / 2)),
      SGST: formatAmount(roundMoney(gst / 2)),
      "Total GST": formatAmount(gst),
      "Line Total": formatAmount(taxable + gst)
    };
  });

  return [
    `ShopSetu POS Export`,
    `Exported At,${csvEscape(backup.exported_at)}`,
    "",
    sectionCsv("Inventory", inventoryRows),
    sectionCsv("Bills Summary", billRows),
    sectionCsv("Bill Line Items", billItemRows)
  ].join("\n");
};

export const buildBackupPayload = async (): Promise<BackupPayload> => {
  const db = await getDatabase();
  const [items, sales, saleItems] = await Promise.all([
    db.getAllAsync<Item>("SELECT * FROM items ORDER BY id ASC"),
    db.getAllAsync<Sale>("SELECT * FROM sales ORDER BY id ASC"),
    db.getAllAsync<SaleItem>("SELECT * FROM sale_items ORDER BY id ASC")
  ]);

  return {
    exported_at: new Date().toISOString(),
    app: APP_ID,
    version: 1,
    items,
    sales,
    sale_items: saleItems
  };
};

export const exportBackupFiles = async () => {
  const backup = await buildBackupPayload();
  const folder = `${FileSystem.documentDirectory}backups/`;
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true });

  const stamp = backup.exported_at.replace(/[:.]/g, "-");
  const jsonUri = `${folder}shopsetu-restore-backup-${stamp}.json`;
  const readableCsvUri = `${folder}shopsetu-owner-report-${stamp}.csv`;
  const itemsCsvUri = `${folder}items-${stamp}.csv`;
  const salesCsvUri = `${folder}sales-${stamp}.csv`;
  const saleItemsCsvUri = `${folder}sale-items-${stamp}.csv`;

  await Promise.all([
    FileSystem.writeAsStringAsync(jsonUri, JSON.stringify(backup, null, 2)),
    FileSystem.writeAsStringAsync(readableCsvUri, buildReadableCsv(backup)),
    FileSystem.writeAsStringAsync(itemsCsvUri, toCsv(backup.items as unknown as Record<string, unknown>[])),
    FileSystem.writeAsStringAsync(salesCsvUri, toCsv(backup.sales as unknown as Record<string, unknown>[])),
    FileSystem.writeAsStringAsync(saleItemsCsvUri, toCsv(backup.sale_items as unknown as Record<string, unknown>[]))
  ]);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(readableCsvUri, {
      dialogTitle: "Share ShopSetu CSV report",
      mimeType: "text/csv"
    });
  }

  return { jsonUri, readableCsvUri, itemsCsvUri, salesCsvUri, saleItemsCsvUri };
};

export const importBackupFile = async () => {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true
  });

  if (result.canceled) {
    return false;
  }

  const file = result.assets[0];
  const content = await FileSystem.readAsStringAsync(file.uri);
  const backup = JSON.parse(content) as BackupPayload;

  const validApp = backup.app === APP_ID || backup.app === LEGACY_APP_ID;

  if (!validApp || !Array.isArray(backup.items) || !Array.isArray(backup.sales) || !Array.isArray(backup.sale_items)) {
    throw new Error("This file is not a valid POS backup.");
  }

  await restoreBackup(backup);
  return true;
};

export const restoreBackup = async (backup: BackupPayload) => {
  await initDatabase();
  await resetAllTables();

  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const item of backup.items) {
      await db.runAsync(
        "INSERT INTO items (id, name, price, stock, gst_rate, category, image_uri, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        item.id,
        item.name,
        item.price,
        item.stock,
        item.gst_rate,
        item.category,
        item.image_uri ?? null,
        item.created_at ?? new Date().toISOString(),
        item.updated_at ?? new Date().toISOString()
      );
    }

    for (const sale of backup.sales) {
      await db.runAsync(
        "INSERT INTO sales (id, subtotal, cgst, sgst, total, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        sale.id,
        sale.subtotal,
        sale.cgst,
        sale.sgst,
        sale.total,
        sale.created_at
      );
    }

    for (const saleItem of backup.sale_items) {
      await db.runAsync(
        "INSERT INTO sale_items (id, sale_id, item_id, item_name, quantity, price, gst_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        saleItem.id,
        saleItem.sale_id,
        saleItem.item_id,
        saleItem.item_name,
        saleItem.quantity,
        saleItem.price,
        saleItem.gst_rate,
        saleItem.created_at ?? new Date().toISOString()
      );
    }
  });

  Alert.alert("Restore complete", "Backup data has been restored.");
};
