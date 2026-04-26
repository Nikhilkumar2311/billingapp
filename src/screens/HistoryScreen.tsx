import { useFocusEffect } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useCallback, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { InvoicePreview } from "../components/InvoicePreview";
import { Screen } from "../components/Screen";
import { getSaleDetail } from "../db/sales";
import { usePosStore } from "../store/posStore";
import { BillDetail } from "../types/models";
import { displayDateTime } from "../utils/dates";
import { formatMoney } from "../utils/money";
import { colors } from "../utils/theme";

export function HistoryScreen() {
  const { sales, loadSales } = usePosStore();
  const [selected, setSelected] = useState<BillDetail | null>(null);
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [fromTime, setFromTime] = useState<Date | null>(null);
  const [toTime, setToTime] = useState<Date | null>(null);
  const [picker, setPicker] = useState<"fromDate" | "toDate" | "fromTime" | "toTime" | null>(null);
  const invoiceLines = useMemo(
    () =>
      selected
        ? selected.items.map((item) => ({
            name: item.item_name,
            quantity: item.quantity,
            price: item.price,
            gstRate: item.gst_rate
          }))
        : [],
    [selected]
  );
  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const date = new Date(sale.created_at);
      const minutes = date.getHours() * 60 + date.getMinutes();

      if (fromDate) {
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0);
        if (date < start) {
          return false;
        }
      }

      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        if (date > end) {
          return false;
        }
      }

      if (fromTime) {
        const startMinutes = fromTime.getHours() * 60 + fromTime.getMinutes();
        if (minutes < startMinutes) {
          return false;
        }
      }

      if (toTime) {
        const endMinutes = toTime.getHours() * 60 + toTime.getMinutes();
        if (minutes > endMinutes) {
          return false;
        }
      }

      return true;
    });
  }, [fromDate, fromTime, sales, toDate, toTime]);

  useFocusEffect(
    useCallback(() => {
      loadSales().catch(console.error);
    }, [loadSales])
  );

  const openSale = async (saleId: number) => {
    const detail = await getSaleDetail(saleId);
    setSelected(detail);
  };

  const formatFilterDate = (date: Date | null) =>
    date
      ? new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium"
        }).format(date)
      : "Any date";

  const formatFilterTime = (date: Date | null) =>
    date
      ? new Intl.DateTimeFormat("en-IN", {
          timeStyle: "short"
        }).format(date)
      : "Any time";

  const clearFilters = () => {
    setFromDate(null);
    setToDate(null);
    setFromTime(null);
    setToTime(null);
  };

  const applyPickerValue = (_event: DateTimePickerEvent, date?: Date) => {
    if (!date || !picker) {
      setPicker(null);
      return;
    }

    if (picker === "fromDate") {
      setFromDate(date);
    } else if (picker === "toDate") {
      setToDate(date);
    } else if (picker === "fromTime") {
      setFromTime(date);
    } else {
      setToTime(date);
    }

    setPicker(null);
  };

  const pickerValue = () => {
    if (picker === "fromDate") {
      return fromDate ?? new Date();
    }
    if (picker === "toDate") {
      return toDate ?? new Date();
    }
    if (picker === "fromTime") {
      return fromTime ?? new Date();
    }
    return toTime ?? new Date();
  };

  return (
    <Screen>
      <Text style={styles.title}>Bill History</Text>

      <View style={styles.filterPanel}>
        <Text style={styles.filterTitle}>Filter bills</Text>
        <View style={styles.filterGrid}>
          <Pressable style={styles.filterButton} onPress={() => setPicker("fromDate")}>
            <Text style={styles.filterLabel}>From Date</Text>
            <Text style={styles.filterValue}>{formatFilterDate(fromDate)}</Text>
          </Pressable>
          <Pressable style={styles.filterButton} onPress={() => setPicker("toDate")}>
            <Text style={styles.filterLabel}>To Date</Text>
            <Text style={styles.filterValue}>{formatFilterDate(toDate)}</Text>
          </Pressable>
          <Pressable style={styles.filterButton} onPress={() => setPicker("fromTime")}>
            <Text style={styles.filterLabel}>From Time</Text>
            <Text style={styles.filterValue}>{formatFilterTime(fromTime)}</Text>
          </Pressable>
          <Pressable style={styles.filterButton} onPress={() => setPicker("toTime")}>
            <Text style={styles.filterLabel}>To Time</Text>
            <Text style={styles.filterValue}>{formatFilterTime(toTime)}</Text>
          </Pressable>
        </View>
        <View style={styles.filterFooter}>
          <Text style={styles.resultCount}>{filteredSales.length} bills shown</Text>
          <AppButton title="Clear" variant="secondary" onPress={clearFilters} />
        </View>
      </View>

      {picker ? (
        <DateTimePicker
          value={pickerValue()}
          mode={picker.endsWith("Time") ? "time" : "date"}
          display="default"
          onChange={applyPickerValue}
        />
      ) : null}

      {filteredSales.map((sale) => (
        <Pressable key={sale.id} style={({ pressed }) => [styles.saleRow, pressed && styles.pressed]} onPress={() => openSale(sale.id)}>
          <View style={styles.saleMain}>
            <Text style={styles.saleTitle}>Bill #{sale.id}</Text>
            <Text style={styles.saleDate}>{displayDateTime(sale.created_at)}</Text>
          </View>
          <Text style={styles.saleAmount}>{formatMoney(sale.total)}</Text>
        </Pressable>
      ))}
      {!sales.length ? <Text style={styles.empty}>No bills saved yet.</Text> : null}
      {sales.length && !filteredSales.length ? <Text style={styles.empty}>No bills match these filters.</Text> : null}

      <Modal visible={Boolean(selected)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            {selected ? (
              <>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>Bill #{selected.id}</Text>
                    <Text style={styles.saleDate}>{displayDateTime(selected.created_at)}</Text>
                  </View>
                  <AppButton title="Close" variant="secondary" onPress={() => setSelected(null)} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <InvoicePreview
                    createdAt={selected.created_at}
                    lines={invoiceLines}
                    totals={{
                      subtotal: selected.subtotal,
                      gst: selected.cgst + selected.sgst,
                      cgst: selected.cgst,
                      sgst: selected.sgst,
                      total: selected.total
                    }}
                  />
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  filterPanel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    gap: 12
  },
  filterTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 17
  },
  filterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  filterButton: {
    width: "48%",
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.background,
    padding: 10,
    justifyContent: "center",
    gap: 4
  },
  filterLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  filterValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900"
  },
  filterFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  resultCount: {
    color: colors.muted,
    fontWeight: "800"
  },
  saleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14
  },
  pressed: {
    opacity: 0.75
  },
  saleMain: {
    flex: 1,
    gap: 4
  },
  saleTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900"
  },
  saleDate: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600"
  },
  saleAmount: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "900"
  },
  empty: {
    color: colors.muted,
    textAlign: "center"
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.25)"
  },
  modal: {
    maxHeight: "88%",
    backgroundColor: colors.background,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: 16,
    gap: 14
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  modalTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900"
  },
  table: {}
});
