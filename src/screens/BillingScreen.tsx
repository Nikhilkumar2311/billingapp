import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { InvoicePreview } from "../components/InvoicePreview";
import { Screen } from "../components/Screen";
import { createSale } from "../db/sales";
import { usePosStore } from "../store/posStore";
import { CartLine, Item } from "../types/models";
import { calculateCartTotals, formatMoney, lineGst } from "../utils/money";
import { colors } from "../utils/theme";

export function BillingScreen() {
  const { items, loadItems, refreshAll } = usePosStore();
  const [cart, setCart] = useState<CartLine[]>([]);
  const totals = useMemo(() => calculateCartTotals(cart), [cart]);
  const invoiceLines = useMemo(
    () =>
      cart.map((line) => ({
        name: line.item.name,
        quantity: line.quantity,
        price: line.item.price,
        gstRate: line.item.gst_rate
      })),
    [cart]
  );

  useFocusEffect(
    useCallback(() => {
      loadItems().catch(console.error);
    }, [loadItems])
  );

  const addItem = (item: Item) => {
    if (item.stock <= 0) {
      Alert.alert("Out of stock", `${item.name} is not available.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((line) => line.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stock) {
          Alert.alert("Stock limit", `${item.name} has only ${item.stock} in stock.`);
          return prev;
        }

        return prev.map((line) => (line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line));
      }

      return [...prev, { item, quantity: 1 }];
    });
  };

  const changeQuantity = (itemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.item.id !== itemId) {
            return line;
          }

          const next = line.quantity + delta;
          if (next > line.item.stock) {
            Alert.alert("Stock limit", `${line.item.name} has only ${line.item.stock} in stock.`);
            return line;
          }

          return { ...line, quantity: next };
        })
        .filter((line) => line.quantity > 0)
    );
  };

  const saveBill = async () => {
    try {
      const saleId = await createSale(cart);
      Alert.alert("Bill saved", `Bill #${saleId} has been saved.`);
      setCart([]);
      await refreshAll();
    } catch (error) {
      Alert.alert("Could not save bill", error instanceof Error ? error.message : "Please check the bill.");
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Billing</Text>
        <Text style={styles.caption}>Tap items, adjust quantity, save bill</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Items</Text>
        <View style={styles.itemGrid}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => addItem(item)}
              style={({ pressed }) => [styles.itemTile, item.stock <= 0 && styles.disabledTile, pressed && styles.pressed]}
            >
              <View style={styles.itemImageWrap}>
                {item.image_uri ? (
                  <Image source={{ uri: item.image_uri }} style={styles.itemImage} />
                ) : (
                  <Text style={styles.itemInitial}>{item.name.charAt(0).toUpperCase()}</Text>
                )}
              </View>
              <View style={styles.tileText}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.itemPrice}>{formatMoney(item.price)}</Text>
                <Text style={[styles.itemStock, item.stock <= 5 && styles.lowStock]}>{item.stock} left</Text>
              </View>
            </Pressable>
          ))}
        </View>
        {!items.length ? <Text style={styles.empty}>Add inventory items before billing.</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current bill</Text>
        {cart.map((line) => (
          <View key={line.item.id} style={styles.cartRow}>
            <View style={styles.cartMain}>
              <Text style={styles.cartName}>{line.item.name}</Text>
              <Text style={styles.cartMeta}>
                GST {line.item.gst_rate}% | Tax {formatMoney(lineGst(line.item.price, line.quantity, line.item.gst_rate))}
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable style={styles.stepButton} onPress={() => changeQuantity(line.item.id, -1)}>
                <Text style={styles.stepText}>-</Text>
              </Pressable>
              <Text style={styles.qty}>{line.quantity}</Text>
              <Pressable style={styles.stepButton} onPress={() => changeQuantity(line.item.id, 1)}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.lineTotal}>{formatMoney(line.item.price * line.quantity)}</Text>
          </View>
        ))}
        {!cart.length ? <Text style={styles.empty}>No items added.</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Invoice</Text>
        <InvoicePreview lines={invoiceLines} totals={totals} />
        <View style={styles.actions}>
          <AppButton title="Clear" variant="secondary" onPress={() => setCart([])} style={styles.actionButton} disabled={!cart.length} />
          <AppButton title="Save Bill" onPress={saveBill} style={styles.actionButton} disabled={!cart.length} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  caption: {
    color: colors.muted
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderColor: colors.border,
    borderWidth: 1,
    padding: 12,
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  itemGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  itemTile: {
    width: "31%",
    minHeight: 154,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.background,
    padding: 8,
    gap: 8
  },
  itemImageWrap: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  itemImage: {
    width: "100%",
    height: "100%"
  },
  itemInitial: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "900"
  },
  tileText: {
    gap: 3
  },
  disabledTile: {
    opacity: 0.45
  },
  pressed: {
    opacity: 0.75
  },
  itemName: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 14
  },
  itemPrice: {
    color: colors.primary,
    fontWeight: "900"
  },
  itemStock: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700"
  },
  lowStock: {
    color: colors.danger
  },
  cartRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: 10
  },
  cartMain: {
    flex: 1,
    gap: 3
  },
  cartName: {
    color: colors.text,
    fontWeight: "900"
  },
  cartMeta: {
    color: colors.muted,
    fontSize: 12
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    overflow: "hidden"
  },
  stepButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted
  },
  stepText: {
    fontSize: 20,
    color: colors.text,
    fontWeight: "900"
  },
  qty: {
    width: 34,
    textAlign: "center",
    color: colors.text,
    fontWeight: "900"
  },
  lineTotal: {
    minWidth: 72,
    textAlign: "right",
    color: colors.text,
    fontWeight: "900"
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6
  },
  actionButton: {
    flex: 1
  },
  empty: {
    color: colors.muted
  }
});
