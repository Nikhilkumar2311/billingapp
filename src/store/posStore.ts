import { create } from "zustand";
import { listItems, listLowStockItems } from "../db/items";
import { getReportSummary, listSales } from "../db/sales";
import { Item, ReportSummary, Sale } from "../types/models";

type PosState = {
  items: Item[];
  lowStockItems: Item[];
  sales: Sale[];
  report: ReportSummary;
  refreshToken: number;
  loadItems: () => Promise<void>;
  loadSales: () => Promise<void>;
  loadReport: () => Promise<void>;
  refreshAll: () => Promise<void>;
};

const emptyReport: ReportSummary = {
  dailySales: 0,
  monthlySales: 0,
  quarterlySales: 0,
  yearlySales: 0,
  totalGstCollected: 0,
  totalItemsSold: 0
};

export const usePosStore = create<PosState>((set, get) => ({
  items: [],
  lowStockItems: [],
  sales: [],
  report: emptyReport,
  refreshToken: 0,
  loadItems: async () => {
    const [items, lowStockItems] = await Promise.all([listItems(), listLowStockItems()]);
    set({ items, lowStockItems, refreshToken: get().refreshToken + 1 });
  },
  loadSales: async () => {
    const sales = await listSales();
    set({ sales, refreshToken: get().refreshToken + 1 });
  },
  loadReport: async () => {
    const report = await getReportSummary();
    set({ report, refreshToken: get().refreshToken + 1 });
  },
  refreshAll: async () => {
    const [items, lowStockItems, sales, report] = await Promise.all([
      listItems(),
      listLowStockItems(),
      listSales(),
      getReportSummary()
    ]);

    set({ items, lowStockItems, sales, report, refreshToken: get().refreshToken + 1 });
  }
}));
