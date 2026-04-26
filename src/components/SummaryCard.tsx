import { StyleSheet, Text, View } from "react-native";
import { colors } from "../utils/theme";

type Props = {
  label: string;
  value: string;
  tone?: "default" | "success" | "warning" | "danger";
};

export function SummaryCard({ label, value, tone = "default" }: Props) {
  return (
    <View style={[styles.card, tone !== "default" && styles[tone]]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: "46%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    gap: 6
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600"
  },
  value: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800"
  },
  success: {
    borderLeftWidth: 4,
    borderLeftColor: colors.success
  },
  warning: {
    borderLeftWidth: 4,
    borderLeftColor: colors.warning
  },
  danger: {
    borderLeftWidth: 4,
    borderLeftColor: colors.danger
  }
});
