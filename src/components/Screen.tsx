// Screen scaffolding. `Screen` is a scrollable, safe-area padded surface.
// `GuardedScreen` additionally requires an authenticated user, redirecting to
// /login otherwise, and renders a header with the title and a sign-out action.

import { useRouter } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { colors } from "@/components/ui";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function GuardedScreen({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <SafeAreaView style={[styles.safe, styles.center]}>
        <ActivityIndicator color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.brand}>AjoRing</Text>
        <Pressable
          onPress={() => void logout().then(() => router.replace("/login"))}
          style={styles.signout}
        >
          <Text style={styles.signoutText}>Sign out</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{title}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: "#fff",
  },
  brand: { fontSize: 18, fontWeight: "800", color: colors.brand },
  signout: { borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 },
  signoutText: { fontWeight: "600", color: colors.text },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
});
