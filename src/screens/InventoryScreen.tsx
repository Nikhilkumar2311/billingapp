import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { Alert, Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { Field } from "../components/Field";
import { Screen } from "../components/Screen";
import { createItem, deleteItem, updateItem } from "../db/items";
import { usePosStore } from "../store/posStore";
import { GstRate, Item } from "../types/models";
import { captureItemImage, pickItemImageFromGallery } from "../utils/itemImages";
import { formatMoney } from "../utils/money";
import { colors } from "../utils/theme";

const gstRates: GstRate[] = [0, 5, 12, 18];

const emptyForm = {
  name: "",
  price: "",
  stock: "",
  gst_rate: 5 as GstRate,
  category: "",
  image_uri: null as string | null
};

export function InventoryScreen() {
  const { items, loadItems } = usePosStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState(emptyForm);

  useFocusEffect(
    useCallback(() => {
      loadItems().catch(console.error);
    }, [loadItems])
  );

  const grouped = useMemo(() => {
    return items.reduce<Record<string, Item[]>>((acc, item) => {
      const key = item.category || "Uncategorised";
      acc[key] = [...(acc[key] ?? []), item];
      return acc;
    }, {});
  }, [items]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalVisible(true);
  };

  const openEdit = (item: Item) => {
    setEditing(item);
    setForm({
      name: item.name,
      price: String(item.price),
      stock: String(item.stock),
      gst_rate: item.gst_rate,
      category: item.category,
      image_uri: item.image_uri ?? null
    });
    setModalVisible(true);
  };

  const setImageFromCamera = async () => {
    try {
      const uri = await captureItemImage();
      if (uri) {
        setForm((prev) => ({ ...prev, image_uri: uri }));
      }
    } catch (error) {
      Alert.alert("Camera unavailable", error instanceof Error ? error.message : "Could not capture image.");
    }
  };

  const setImageFromGallery = async () => {
    try {
      const uri = await pickItemImageFromGallery();
      if (uri) {
        setForm((prev) => ({ ...prev, image_uri: uri }));
      }
    } catch (error) {
      Alert.alert("Could not choose image", error instanceof Error ? error.message : "Could not open gallery.");
    }
  };

  const save = async () => {
    try {
      const payload = {
        name: form.name,
        price: Number(form.price),
        stock: Number(form.stock),
        gst_rate: form.gst_rate,
        category: form.category,
        image_uri: form.image_uri
      };

      if (editing) {
        await updateItem(editing.id, payload);
      } else {
        await createItem(payload);
      }

      setModalVisible(false);
      await loadItems();
    } catch (error) {
      Alert.alert("Could not save item", error instanceof Error ? error.message : "Check the item details.");
    }
  };

  const confirmDelete = (item: Item) => {
    Alert.alert("Delete item?", `${item.name} will be removed from inventory. Past bills will keep the item name.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteItem(item.id);
          await loadItems();
        }
      }
    ]);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Inventory</Text>
          <Text style={styles.caption}>{items.length} items in local database</Text>
        </View>
        <AppButton title="Add" onPress={openAdd} style={styles.addButton} />
      </View>

      {Object.entries(grouped).map(([category, categoryItems]) => (
        <View key={category} style={styles.section}>
          <Text style={styles.category}>{category}</Text>
          {categoryItems.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Pressable onPress={() => openEdit(item)} style={styles.thumbWrap}>
                {item.image_uri ? <Image source={{ uri: item.image_uri }} style={styles.thumb} /> : <Text style={styles.thumbText}>{item.name.charAt(0).toUpperCase()}</Text>}
              </Pressable>
              <Pressable style={styles.itemMain} onPress={() => openEdit(item)}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>
                  {formatMoney(item.price)} | GST {item.gst_rate}%
                </Text>
              </Pressable>
              <View style={styles.stockWrap}>
                <Text style={[styles.stock, item.stock <= 5 && styles.lowStock]}>{item.stock}</Text>
                <Text style={styles.stockLabel}>stock</Text>
              </View>
              <AppButton title="Edit" variant="secondary" onPress={() => openEdit(item)} />
              <AppButton title="Del" variant="ghost" onPress={() => confirmDelete(item)} />
            </View>
          ))}
        </View>
      ))}

      {!items.length ? <Text style={styles.empty}>Add items to start billing.</Text> : null}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editing ? "Edit item" : "Add item"}</Text>
            <View style={styles.photoRow}>
              <View style={styles.photoPreview}>
                {form.image_uri ? <Image source={{ uri: form.image_uri }} style={styles.photo} /> : <Text style={styles.photoPlaceholder}>Photo</Text>}
              </View>
              <View style={styles.photoActions}>
                <AppButton title="Camera" variant="secondary" onPress={setImageFromCamera} />
                <AppButton title="Gallery" variant="secondary" onPress={setImageFromGallery} />
                {form.image_uri ? <AppButton title="Remove Photo" variant="ghost" onPress={() => setForm((prev) => ({ ...prev, image_uri: null }))} /> : null}
              </View>
            </View>
            <Field label="Name" value={form.name} onChangeText={(name) => setForm((prev) => ({ ...prev, name }))} />
            <Field label="Price" value={form.price} onChangeText={(price) => setForm((prev) => ({ ...prev, price }))} keyboardType="decimal-pad" />
            <Field label="Stock" value={form.stock} onChangeText={(stock) => setForm((prev) => ({ ...prev, stock }))} keyboardType="number-pad" />
            <Field label="Category" value={form.category} onChangeText={(category) => setForm((prev) => ({ ...prev, category }))} />
            <Text style={styles.label}>GST rate</Text>
            <View style={styles.segment}>
              {gstRates.map((rate) => (
                <Pressable
                  key={rate}
                  onPress={() => setForm((prev) => ({ ...prev, gst_rate: rate }))}
                  style={[styles.segmentButton, form.gst_rate === rate && styles.segmentActive]}
                >
                  <Text style={[styles.segmentText, form.gst_rate === rate && styles.segmentTextActive]}>{rate}%</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalActions}>
              <AppButton title="Cancel" variant="secondary" onPress={() => setModalVisible(false)} style={styles.modalButton} />
              <AppButton title="Save" onPress={save} style={styles.modalButton} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900"
  },
  caption: {
    color: colors.muted
  },
  addButton: {
    minWidth: 84
  },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    gap: 10
  },
  category: {
    color: colors.primary,
    fontWeight: "900",
    fontSize: 17
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted
  },
  itemMain: {
    flex: 1,
    gap: 3
  },
  thumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  thumb: {
    width: "100%",
    height: "100%"
  },
  thumbText: {
    color: colors.primary,
    fontWeight: "900",
    fontSize: 18
  },
  itemName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  },
  itemMeta: {
    color: colors.muted,
    fontSize: 12
  },
  stockWrap: {
    minWidth: 46,
    alignItems: "center"
  },
  stock: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 18
  },
  lowStock: {
    color: colors.danger
  },
  stockLabel: {
    color: colors.muted,
    fontSize: 10
  },
  empty: {
    color: colors.muted,
    textAlign: "center"
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.26)"
  },
  modal: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: 16,
    gap: 12
  },
  modalTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 22
  },
  photoRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center"
  },
  photoPreview: {
    width: 92,
    height: 92,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  photo: {
    width: "100%",
    height: "100%"
  },
  photoPlaceholder: {
    color: colors.muted,
    fontWeight: "800"
  },
  photoActions: {
    flex: 1,
    gap: 8
  },
  label: {
    color: colors.muted,
    fontWeight: "800"
  },
  segment: {
    flexDirection: "row",
    gap: 8
  },
  segmentButton: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  segmentText: {
    color: colors.text,
    fontWeight: "800"
  },
  segmentTextActive: {
    color: "#fff"
  },
  modalActions: {
    flexDirection: "row",
    gap: 10
  },
  modalButton: {
    flex: 1
  }
});
