import { BillTotals, CartLine } from "../types/models";

export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(value || 0);

export const formatAmount = (value: number) => (value || 0).toFixed(2);

export const calculateCartTotals = (cart: CartLine[]): BillTotals => {
  const subtotal = cart.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const gst = cart.reduce((sum, line) => sum + line.item.price * line.quantity * (line.item.gst_rate / 100), 0);
  const cgst = gst / 2;
  const sgst = gst / 2;

  return {
    subtotal: roundMoney(subtotal),
    gst: roundMoney(gst),
    cgst: roundMoney(cgst),
    sgst: roundMoney(sgst),
    total: roundMoney(subtotal + gst)
  };
};

export const lineGst = (price: number, quantity: number, gstRate: number) =>
  roundMoney(price * quantity * (gstRate / 100));
