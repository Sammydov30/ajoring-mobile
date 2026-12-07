// Shared React Native UI primitives so every screen reads as one system and no
// styling is repeated. Brand teal matches the web/admin apps and the emails.

import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";

export const colors = {
  brand: "#0f766e",
  brandDark: "#115e59",
  bg: "#f8fafc",
  card: "#ffffff",
  border: "#e2e8f0",
  inputBorder: "#cbd5e1",
  text: "#0f172a",
  muted: "#64748b",
  danger: "#b91c1c",
};

export function Button({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
}) {
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        s.button,
        isPrimary && { backgroundColor: colors.brand },
        isDanger && { backgroundColor: "#fff", borderWidth: 1, borderColor: "#fecaca" },
        variant === "secondary" && { backgroundColor: "#fff", borderWidth: 1, borderColor: colors.inputBorder },
        (disabled || loading) && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? "#fff" : colors.brand} />
      ) : (
        <Text
          style={[
            s.buttonText,
            isPrimary ? { color: "#fff" } : isDanger ? { color: colors.danger } : { color: colors.text },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      {children}
      {hint && !error ? <Text style={s.hint}>{hint}</Text> : null}
      {error ? <Text style={s.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps & { invalid?: boolean }) {
  const { invalid, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor="#94a3b8"
      style={[s.input, invalid && { borderColor: "#f87171" }, style]}
      {...rest}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Alert({ tone = "info", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const toneStyle =
    tone === "error"
      ? { backgroundColor: "#fef2f2", color: "#991b1b" }
      : tone === "success"
        ? { backgroundColor: "#ecfdf5", color: "#065f46" }
        : { backgroundColor: "#f0fdfa", color: colors.brandDark };
  return (
    <View style={[s.alert, { backgroundColor: toneStyle.backgroundColor }]}>
      <Text style={{ color: toneStyle.color, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Badge({ value }: { value: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    PENDING: { bg: "#fef3c7", fg: "#92400e" },
    APPROVED: { bg: "#d1fae5", fg: "#065f46" },
    REJECTED: { bg: "#fee2e2", fg: "#991b1b" },
    ACTIVE: { bg: "#d1fae5", fg: "#065f46" },
  };
  const c = map[value] ?? { bg: "#e2e8f0", fg: "#334155" };
  return (
    <View style={[s.badge, { backgroundColor: c.bg }]}>
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: "700" }}>{value}</Text>
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={{ color: colors.muted }}>{label}</Text>
      <Text style={{ fontWeight: "600", color: colors.text, flexShrink: 1, textAlign: "right" }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  button: { borderRadius: 10, paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  buttonText: { fontWeight: "700", fontSize: 15 },
  label: { fontSize: 14, fontWeight: "600", color: "#334155" },
  hint: { fontSize: 12, color: colors.muted },
  fieldError: { fontSize: 12, color: "#dc2626", fontWeight: "500" },
  input: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: "#fff",
  },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
  alert: { borderRadius: 10, padding: 12 },
  badge: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
});
