import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "../components/Screen";
import { SummaryCard } from "../components/SummaryCard";
import { getTopSellingItems } from "../db/sales";
import { usePosStore } from "../store/posStore";
import { formatMoney } from "../utils/money";
import { colors } from "../utils/theme";

type TopItem = {
  item_name: string;
  quantity: number;
  amount: number;
};

export function ReportsScreen() {
  const { report, loadReport } = usePosStore();
  const [topItems, setTopItems] = useState<TopItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadReport().catch(console.error);
      getTopSellingItems().then(setTopItems).catch(console.error);
    }, [loadReport])
  );

  const sales = [
    { label: "Daily", value: report.dailySales },
    { label: "Monthly", value: report.monthlySales },
    { label: "Quarterly", value: report.quarterlySales },
    { label: "Yearly", value: report.yearlySales }
  ];
  const max = Math.max(...sales.map((item) => item.value), 1);

  return (
    <Screen>
      <Text style={styles.title}>Reports</Text>
      <View style={styles.grid}>
        <SummaryCard label="Daily" value={formatMoney(report.dailySales)} />
        <SummaryCard label="Monthly" value={formatMoney(report.monthlySales)} />
        <SummaryCard label="Quarterly" value={formatMoney(report.quarterlySales)} />
        <SummaryCard label="Yearly" value={formatMoney(report.yearlySales)} />
        <SummaryCard label="GST collected" value={formatMoney(report.totalGstCollected)} tone="success" />
        <SummaryCard label="Items sold" value={String(report.totalItemsSold)} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sales summary</Text>
        {sales.map((item) => (
          <View key={item.label} style={styles.barRow}>
            <Text style={styles.barLabel}>{item.label}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.max((item.value / max) * 100, item.value > 0 ? 5 : 0)}%` }]} />
            </View>
            <Text style={styles.barValue}>{formatMoney(item.value)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Top selling items</Text>
        {topItems.map((item) => (
          <View key={item.item_name} style={styles.row}>
            <Text style={styles.itemName}>{item.item_name}</Text>
            <Text style={styles.itemQty}>{item.quantity} sold</Text>
            <Text style={styles.itemAmount}>{formatMoney(item.amount)}</Text>
          </View>
        ))}
        {!topItems.length ? <Text style={styles.empty}>No sales data yet.</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  section: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  barRow: {
    gap: 6
  },
  barLabel: {
    color: colors.text,
    fontWeight: "800"
  },
  barTrack: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
    overflow: "hidden"
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.primary
  },
  barValue: {
    color: colors.muted,
    fontWeight: "700"
  },
  row: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: 10
  },
  itemName: {
    flex: 1,
    color: colors.text,
    fontWeight: "800"
  },
  itemQty: {
    color: colors.muted,
    fontWeight: "700"
  },
  itemAmount: {
    color: colors.primary,
    fontWeight: "900"
  },
  empty: {
    color: colors.muted
  }
});
