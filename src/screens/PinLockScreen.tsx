import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../components/AppButton";
import { Field } from "../components/Field";
import { Screen } from "../components/Screen";
import { useAuthStore } from "../store/authStore";
import { colors } from "../utils/theme";

export function PinLockScreen() {
  const { hasPin, unlock, setPin } = useAuthStore();
  const [pin, setPinValue] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const submit = async () => {
    try {
      if (!hasPin) {
        if (pin !== confirmPin) {
          Alert.alert("PIN mismatch", "Please enter the same PIN twice.");
          return;
        }

        await setPin(pin);
        return;
      }

      const ok = await unlock(pin);
      if (!ok) {
        Alert.alert("Wrong PIN", "Please try again.");
        setPinValue("");
      }
    } catch (error) {
      Alert.alert("PIN error", error instanceof Error ? error.message : "Could not verify PIN.");
    }
  };

  return (
    <Screen scroll={false} style={styles.container}>
      <View style={styles.panel}>
        <Text style={styles.title}>ShopSetu POS</Text>
        <Text style={styles.subtitle}>{hasPin ? "Enter your PIN to continue" : "Set a PIN to protect your shop data"}</Text>
        <Field label="PIN" value={pin} onChangeText={setPinValue} keyboardType="number-pad" secureTextEntry />
        {!hasPin ? (
          <Field label="Confirm PIN" value={confirmPin} onChangeText={setConfirmPin} keyboardType="number-pad" secureTextEntry />
        ) : null}
        <AppButton title={hasPin ? "Unlock" : "Set PIN"} onPress={submit} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20
  },
  panel: {
    width: "100%",
    gap: 14,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: 18
  },
  title: {
    fontSize: 28,
    color: colors.text,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginBottom: 6
  }
});
