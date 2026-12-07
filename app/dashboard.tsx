import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

export default function Dashboard() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (!user) return null;

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>
        <Pressable onPress={onLogout} style={styles.signout}>
          <Text style={styles.signoutText}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Row label="Email" value={user.email} />
        <Row label="Phone" value={user.phone ?? "—"} />
        <Row label="Status" value={user.status} />
        <Row label="Roles" value={user.roles.join(", ")} />
      </View>

      <Text style={styles.note}>
        Signed in against the AjoRing API. Accounts, transfers and loans will appear here as those
        modules are built.
      </Text>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "700" },
  signout: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  signoutText: { fontWeight: "600" },
  card: { marginTop: 24, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 12, padding: 16, gap: 10 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { color: "#6b7280" },
  rowValue: { fontWeight: "600" },
  note: { marginTop: 24, color: "#9ca3af" },
});
