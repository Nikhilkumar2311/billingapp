import { StyleSheet, Text, View } from "react-native";
import { BillTotals, GstRate } from "../types/models";
import { displayDateTime } from "../utils/dates";
import { formatAmount, lineGst, roundMoney } from "../utils/money";
import { colors } from "../utils/theme";

export type InvoiceLine = {
  name: string;
  quantity: number;
  price: number;
  gstRate: GstRate;
};

type Props = {
  createdAt?: string;
  lines: InvoiceLine[];
  totals: BillTotals;
};

const nowDisplay = () =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date());

const buildTaxRows = (lines: InvoiceLine[]) => {
  const rows = new Map<GstRate, { taxable: number; tax: number }>();

  for (const line of lines) {
    const taxable = line.price * line.quantity;
    const current = rows.get(line.gstRate) ?? { taxable: 0, tax: 0 };
    rows.set(line.gstRate, {
      taxable: current.taxable + taxable,
      tax: current.tax + lineGst(line.price, line.quantity, line.gstRate)
    });
  }

  return Array.from(rows.entries())
    .filter(([, row]) => row.taxable > 0)
    .map(([rate, row]) => ({ rate, taxable: roundMoney(row.taxable), tax: roundMoney(row.tax) }));
};

export function InvoicePreview({ createdAt, lines, totals }: Props) {
  const taxRows = buildTaxRows(lines);

  return (
    <View style={styles.receipt}>
      <View style={styles.dash} />
      <Text style={styles.invoiceTitle}>Tax Invoice</Text>

      <View style={styles.metaRow}>
        <Text style={styles.metaStrong}>Cash Sale</Text>
        <View style={styles.metaRight}>
          <Text style={styles.metaText}>Date: {createdAt ? displayDateTime(createdAt) : nowDisplay()}</Text>
        </View>
      </View>

      <View style={styles.dash} />
      <View style={styles.tableHeader}>
        <Text style={[styles.th, styles.nameCol]}>Item Name</Text>
        <Text style={[styles.th, styles.qtyCol]}>Qty</Text>
        <Text style={[styles.th, styles.priceCol]}>Price</Text>
        <Text style={[styles.th, styles.amountCol]}>Amount</Text>
      </View>
      <View style={styles.dash} />

      {lines.length ? (
        lines.map((line, index) => (
          <View key={`${line.name}-${index}`} style={styles.itemRow}>
            <Text style={[styles.td, styles.nameCol]} numberOfLines={2}>
              {line.name}
            </Text>
            <Text style={[styles.td, styles.qtyCol]}>{line.quantity}</Text>
            <Text style={[styles.td, styles.priceCol]}>{formatAmount(line.price)}</Text>
            <Text style={[styles.td, styles.amountCol]}>{formatAmount(line.price * line.quantity)}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.empty}>No items added</Text>
      )}

      <View style={styles.dash} />
      <View style={styles.summaryLine}>
        <Text style={styles.summaryLabel}>Subtotal</Text>
        <Text style={styles.colon}>:</Text>
        <Text style={styles.summaryValue}>{formatAmount(totals.subtotal)}</Text>
      </View>
      <View style={styles.summaryLine}>
        <Text style={styles.summaryLabel}>Taxes</Text>
        <Text style={styles.colon}>:</Text>
        <Text style={styles.summaryValue}>{formatAmount(totals.gst)}</Text>
      </View>
      <View style={styles.summaryLine}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.colon}>:</Text>
        <Text style={styles.totalValue}>{formatAmount(totals.total)}</Text>
      </View>

      <View style={styles.dash} />
      <View style={styles.tableHeader}>
        <Text style={[styles.th, styles.taxTypeCol]}>Tax Type</Text>
        <Text style={[styles.th, styles.taxableCol]}>Taxable Amt</Text>
        <Text style={[styles.th, styles.taxAmtCol]}>Tax Amt</Text>
      </View>
      <View style={styles.dash} />

      {taxRows.map((row) => (
        <View key={row.rate} style={styles.itemRow}>
          <Text style={[styles.td, styles.taxTypeCol]}>GST @{row.rate}%</Text>
          <Text style={[styles.td, styles.taxableCol]}>{formatAmount(row.taxable)}</Text>
          <Text style={[styles.td, styles.taxAmtCol]}>{formatAmount(row.tax)}</Text>
        </View>
      ))}

      <View style={styles.taxTotalRow}>
        <Text style={styles.taxTotal}>Total Tax: {formatAmount(totals.gst)}</Text>
      </View>

      <View style={styles.dash} />
      <Text style={styles.termsTitle}>Terms & Conditions</Text>
      <Text style={styles.terms}>Thank you for doing business with us.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  receipt: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    gap: 7
  },
  dash: {
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.invoiceInk
  },
  invoiceTitle: {
    color: colors.invoiceInk,
    fontWeight: "900",
    textAlign: "center",
    fontSize: 13
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8
  },
  metaStrong: {
    color: colors.invoiceInk,
    fontWeight: "900",
    fontSize: 12
  },
  metaRight: {
    alignItems: "flex-end",
    flex: 1
  },
  metaText: {
    color: colors.invoiceInk,
    fontSize: 11,
    fontWeight: "600"
  },
  tableHeader: {
    flexDirection: "row",
    alignItems: "center"
  },
  th: {
    color: colors.invoiceInk,
    fontSize: 11,
    fontWeight: "900"
  },
  td: {
    color: colors.invoiceInk,
    fontSize: 11,
    fontWeight: "600"
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 20
  },
  nameCol: {
    flex: 1.3
  },
  qtyCol: {
    width: 38,
    textAlign: "center"
  },
  priceCol: {
    width: 68,
    textAlign: "right"
  },
  amountCol: {
    width: 76,
    textAlign: "right"
  },
  summaryLine: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 18
  },
  summaryLabel: {
    flex: 1,
    color: colors.invoiceInk,
    fontSize: 11,
    fontWeight: "600"
  },
  colon: {
    width: 18,
    color: colors.invoiceInk,
    textAlign: "center"
  },
  summaryValue: {
    width: 90,
    color: colors.invoiceInk,
    textAlign: "right",
    fontSize: 11,
    fontWeight: "700"
  },
  totalLabel: {
    flex: 1,
    color: colors.invoiceInk,
    fontSize: 12,
    fontWeight: "900"
  },
  totalValue: {
    width: 90,
    color: colors.invoiceInk,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "900"
  },
  taxTypeCol: {
    flex: 1
  },
  taxableCol: {
    width: 100,
    textAlign: "right"
  },
  taxAmtCol: {
    width: 90,
    textAlign: "right"
  },
  taxTotalRow: {
    alignItems: "flex-end",
    paddingTop: 6
  },
  taxTotal: {
    color: colors.invoiceInk,
    fontSize: 12,
    fontWeight: "900"
  },
  termsTitle: {
    color: colors.invoiceInk,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 4
  },
  terms: {
    color: colors.invoiceInk,
    textAlign: "center",
    fontSize: 11
  },
  empty: {
    color: colors.muted,
    fontSize: 11,
    paddingVertical: 8
  }
});
