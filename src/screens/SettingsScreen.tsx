import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { Field } from "../components/Field";
import { Screen } from "../components/Screen";
import { exportBackupFiles, importBackupFile } from "../db/backup";
import { resetAllTables, resetSalesTables } from "../db/database";
import { useAuthStore } from "../store/authStore";
import { usePosStore } from "../store/posStore";
import { colors } from "../utils/theme";

export function SettingsScreen() {
  const [pin, setPinValue] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const setPin = useAuthStore((state) => state.setPin);
  const lock = useAuthStore((state) => state.lock);
  const refreshAll = usePosStore((state) => state.refreshAll);

  const savePin = async () => {
    try {
      if (pin !== confirmPin) {
        Alert.alert("PIN mismatch", "Please enter the same PIN twice.");
        return;
      }

      await setPin(pin);
      setPinValue("");
      setConfirmPin("");
      Alert.alert("PIN saved", "Your app PIN has been updated.");
    } catch (error) {
      Alert.alert("Could not save PIN", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const exportData = async () => {
    try {
      const files = await exportBackupFiles();
      Alert.alert("CSV report ready", `A shop-owner friendly CSV was created and shared.\n\nRestore backup also saved:\n${files.jsonUri}`);
    } catch (error) {
      Alert.alert("Export failed", error instanceof Error ? error.message : "Could not create backup.");
    }
  };

  const importData = async () => {
    try {
      const restored = await importBackupFile();
      if (restored) {
        await refreshAll();
      }
    } catch (error) {
      Alert.alert("Restore failed", error instanceof Error ? error.message : "Could not restore backup.");
    }
  };

  const confirmResetSales = () => {
    Alert.alert("Reset sales data?", "This clears bills and sale items. Inventory items remain unchanged.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          await resetSalesTables();
          await refreshAll();
        }
      }
    ]);
  };

  const confirmResetAll = () => {
    Alert.alert("Reset all app data?", "This clears inventory, bills, and sale items from this device.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset all",
        style: "destructive",
        onPress: async () => {
          await resetAllTables();
          await refreshAll();
        }
      }
    ]);
  };

  return (
    <Screen>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PIN lock</Text>
        <Field label="New PIN" value={pin} onChangeText={setPinValue} keyboardType="number-pad" secureTextEntry />
        <Field label="Confirm PIN" value={confirmPin} onChangeText={setConfirmPin} keyboardType="number-pad" secureTextEntry />
        <View style={styles.rowActions}>
          <AppButton title="Save PIN" onPress={savePin} style={styles.actionButton} />
          <AppButton title="Lock Now" variant="secondary" onPress={lock} style={styles.actionButton} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Backup and restore</Text>
        <Text style={styles.copy}>Export shares an Excel-friendly CSV report and also saves a JSON file for restore.</Text>
        <View style={styles.rowActions}>
          <AppButton title="Export" onPress={exportData} style={styles.actionButton} />
          <AppButton title="Import JSON" variant="secondary" onPress={importData} style={styles.actionButton} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data management</Text>
        <Text style={styles.copy}>Reset options only affect this device because the app has no backend.</Text>
        <AppButton title="Reset Sales Data" variant="secondary" onPress={confirmResetSales} />
        <AppButton title="Reset All Data" variant="danger" onPress={confirmResetAll} />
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
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  copy: {
    color: colors.muted,
    lineHeight: 20
  },
  rowActions: {
    flexDirection: "row",
    gap: 10
  },
  actionButton: {
    flex: 1
  }
});
