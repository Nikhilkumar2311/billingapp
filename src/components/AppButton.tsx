import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { colors } from "../utils/theme";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  style?: ViewStyle;
};

export function AppButton({ title, onPress, variant = "primary", disabled, style }: Props) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style
      ]}
    >
      <Text style={[styles.text, (variant === "secondary" || variant === "ghost") && styles.darkText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    borderRadius: 8,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  primary: {
    backgroundColor: colors.primary
  },
  secondary: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border
  },
  danger: {
    backgroundColor: colors.danger
  },
  ghost: {
    backgroundColor: "transparent"
  },
  text: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15
  },
  darkText: {
    color: colors.text
  },
  disabled: {
    opacity: 0.55
  },
  pressed: {
    opacity: 0.84
  }
});
