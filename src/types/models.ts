export type GstRate = 0 | 5 | 12 | 18;

export type Item = {
  id: number;
  name: string;
  price: number;
  stock: number;
  gst_rate: GstRate;
  category: string;
  image_uri?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type Sale = {
  id: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  total: number;
  created_at: string;
};

export type SaleItem = {
  id: number;
  sale_id: number;
  item_id: number | null;
  item_name: string;
  quantity: number;
  price: number;
  gst_rate: GstRate;
  created_at?: string;
};

export type CartLine = {
  item: Item;
  quantity: number;
};

export type BillTotals = {
  subtotal: number;
  gst: number;
  cgst: number;
  sgst: number;
  total: number;
};

export type BillDetail = Sale & {
  items: SaleItem[];
};

export type ReportSummary = {
  dailySales: number;
  monthlySales: number;
  quarterlySales: number;
  yearlySales: number;
  totalGstCollected: number;
  totalItemsSold: number;
};

export type BackupPayload = {
  exported_at: string;
  app: string;
  version: number;
  items: Item[];
  sales: Sale[];
  sale_items: SaleItem[];
};
