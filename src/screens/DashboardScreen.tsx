import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { Screen } from "../components/Screen";
import { SummaryCard } from "../components/SummaryCard";
import { usePosStore } from "../store/posStore";
import { formatMoney } from "../utils/money";
import { colors } from "../utils/theme";

export function DashboardScreen() {
  const navigation = useNavigation();
  const { report, lowStockItems, sales, refreshAll } = usePosStore();

  useFocusEffect(
    useCallback(() => {
      refreshAll().catch(console.error);
    }, [refreshAll])
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Today at a glance</Text>
        <Text style={styles.caption}>Local sales, inventory, and GST summary</Text>
      </View>

      <View style={styles.grid}>
        <SummaryCard label="Daily sales" value={formatMoney(report.dailySales)} tone="success" />
        <SummaryCard label="GST collected" value={formatMoney(report.totalGstCollected)} />
        <SummaryCard label="Items sold" value={String(report.totalItemsSold)} />
        <SummaryCard label="Low stock" value={String(lowStockItems.length)} tone={lowStockItems.length ? "warning" : "default"} />
      </View>

      <View style={styles.actions}>
        <AppButton title="New Bill" onPress={() => navigation.navigate("Billing" as never)} style={styles.actionButton} />
        <AppButton title="Add Item" variant="secondary" onPress={() => navigation.navigate("Inventory" as never)} style={styles.actionButton} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Low stock items</Text>
        {lowStockItems.length ? (
          lowStockItems.slice(0, 6).map((item) => (
            <View key={item.id} style={styles.row}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={[styles.badge, item.stock === 0 && styles.dangerBadge]}>{item.stock} left</Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>All items have healthy stock.</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent bills</Text>
        {sales.slice(0, 5).map((sale) => (
          <View key={sale.id} style={styles.row}>
            <Text style={styles.rowTitle}>Bill #{sale.id}</Text>
            <Text style={styles.amount}>{formatMoney(sale.total)}</Text>
          </View>
        ))}
        {!sales.length ? <Text style={styles.empty}>No bills saved yet.</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.text
  },
  caption: {
    color: colors.muted
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  actions: {
    flexDirection: "row",
    gap: 12
  },
  actionButton: {
    flex: 1
  },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    gap: 10
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: 10
  },
  rowTitle: {
    flex: 1,
    color: colors.text,
    fontWeight: "700"
  },
  badge: {
    color: colors.warning,
    fontWeight: "800"
  },
  dangerBadge: {
    color: colors.danger
  },
  amount: {
    color: colors.primary,
    fontWeight: "900"
  },
  empty: {
    color: colors.muted
  }
});
