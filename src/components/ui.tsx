// Shared React Native UI primitives so every screen reads as one system and no
// styling is repeated. All colours come from the theme (useTheme), so every
// component works in light and dark. Brand teal matches the web/admin apps.

import { useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { Info, CheckCircle2, AlertTriangle, AlertCircle, Eye, EyeOff, type LucideIcon } from "lucide-react-native";
import { useTheme, type ThemeColors } from "@/lib/theme";

export const FONT = "PlusJakarta";
export const FONT_BOLD = "PlusJakartaBold";

export function Button({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon: Icon,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
}) {
  const { colors } = useTheme();
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";
  const fg = isPrimary ? colors.onBrand : isDanger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isPrimary && { backgroundColor: colors.brand },
        isDanger && { backgroundColor: colors.card, borderWidth: 1, borderColor: "#fca5a5" },
        variant === "secondary" && { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder },
        (disabled || loading) && { opacity: 0.6 },
        pressed && { opacity: 0.85 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {Icon ? <Icon size={18} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg, fontFamily: FONT_BOLD }]}>{title}</Text>
        </View>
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
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: "600", color: colors.text, fontFamily: FONT_BOLD }}>
        {label}
      </Text>
      {children}
      {hint && !error ? <Text style={{ fontSize: 12, color: colors.muted, fontFamily: FONT }}>{hint}</Text> : null}
      {error ? <Text style={{ fontSize: 12, color: colors.danger, fontWeight: "500", fontFamily: FONT }}>{error}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps & { invalid?: boolean }) {
  const { colors } = useTheme();
  const { invalid, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      style={[
        {
          borderWidth: 1,
          borderColor: invalid ? "#f87171" : colors.inputBorder,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 12,
          fontSize: 16,
          color: colors.text,
          backgroundColor: colors.card,
          fontFamily: FONT,
        },
        style,
      ]}
      {...rest}
    />
  );
}

// A password field with a show/hide toggle. Drop-in for <Input secureTextEntry />:
// it owns the masking so callers never pass secureTextEntry themselves.
export function PasswordInput(props: Omit<TextInputProps, "secureTextEntry"> & { invalid?: boolean }) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  return (
    <View style={{ position: "relative", justifyContent: "center" }}>
      <Input {...props} secureTextEntry={!show} style={[{ paddingRight: 46 }, props.style]} />
      <Pressable
        onPress={() => setShow((s) => !s)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={show ? "Hide password" : "Show password"}
        style={{ position: "absolute", right: 12, padding: 4 }}
      >
        {show ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
      </Pressable>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 16 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * A notification. Each tone has its own hue and icon so it reads as an alert and
 * the tones stay distinct - in particular `info` is blue, never the teal brand
 * (which would look like "success"). Mirrors the web/admin status palette.
 */
export function Alert({
  tone = "info",
  children,
}: {
  tone?: "error" | "success" | "info" | "warning";
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const dark = colors.scheme === "dark";
  const meta = {
    info: { bg: "rgba(59,130,246,0.14)", fg: dark ? "#93c5fd" : "#1d4ed8", Icon: Info },
    success: { bg: "rgba(16,185,129,0.14)", fg: dark ? "#6ee7b7" : "#065f46", Icon: CheckCircle2 },
    warning: { bg: "rgba(245,158,11,0.16)", fg: dark ? "#fcd34d" : "#92400e", Icon: AlertTriangle },
    error: { bg: "rgba(239,68,68,0.14)", fg: dark ? "#fca5a5" : "#991b1b", Icon: AlertCircle },
  }[tone];
  const Icon = meta.Icon;
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start", borderRadius: 12, padding: 12, backgroundColor: meta.bg }}>
      <View style={{ marginTop: 1 }}>
        <Icon size={18} color={meta.fg} />
      </View>
      <Text style={{ flex: 1, color: meta.fg, fontSize: 14, fontFamily: FONT }}>{children}</Text>
    </View>
  );
}

export function Badge({ value }: { value: string }) {
  const { colors } = useTheme();
  const dark = colors.scheme === "dark";
  const amber = { bg: "rgba(245,158,11,0.18)", fg: dark ? "#fcd34d" : "#92400e" };
  const green = { bg: "rgba(16,185,129,0.18)", fg: dark ? "#6ee7b7" : "#065f46" };
  const red = { bg: "rgba(239,68,68,0.18)", fg: dark ? "#fca5a5" : "#991b1b" };
  const info = { bg: "rgba(59,130,246,0.18)", fg: dark ? "#93c5fd" : "#1d4ed8" };
  const map: Record<string, { bg: string; fg: string }> = {
    PENDING: amber,
    APPROVED: green,
    REJECTED: red,
    ACTIVE: green,
    FROZEN: amber,
    CLOSED: { bg: colors.surface2, fg: colors.muted },
    APPLIED: info,
    DISBURSED: green,
    CANCELLED: { bg: colors.surface2, fg: colors.muted },
    PARTIAL: amber,
    PAID: green,
    SUCCESS: green,
    FAILED: red,
  };
  const c = map[value] ?? { bg: colors.surface2, fg: colors.muted };
  return (
    <View style={{ alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: c.bg }}>
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: "700", fontFamily: FONT_BOLD }}>{value}</Text>
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={{ color: colors.muted, fontFamily: FONT }}>{label}</Text>
      <Text style={{ fontWeight: "600", color: colors.text, flexShrink: 1, textAlign: "right", fontFamily: FONT_BOLD }}>
        {value}
      </Text>
    </View>
  );
}

/** A tinted circular chip holding a Lucide icon - used for stat tiles. */
export function IconChip({ icon: Icon, size = 44 }: { icon: LucideIcon; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(13,148,136,0.14)",
      }}
    >
      <Icon size={size * 0.46} color={colors.brandText} />
    </View>
  );
}

/** Labelled statistic with an icon - the dashboard's building block. */
export function StatTile({ icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <IconChip icon={icon} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", color: colors.muted, fontFamily: FONT_BOLD }}>
          {label}
        </Text>
        <View style={{ marginTop: 4 }}>{children}</View>
      </View>
    </Card>
  );
}

/** Convenience hook for screens that build their own StyleSheet from the theme. */
export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(factory: (c: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => StyleSheet.create(factory(colors)), [colors, factory]);
}

const styles = StyleSheet.create({
  button: { borderRadius: 12, paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  buttonInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  buttonText: { fontWeight: "700", fontSize: 15 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
});
