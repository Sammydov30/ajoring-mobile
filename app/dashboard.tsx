import { useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Badge, Button, Card, Row, colors } from "@/components/ui";
import type { MemberResponse } from "@/lib/api";

function KycCallout({ profile }: { profile: MemberResponse | null }) {
  if (!profile) return <Alert tone="info">Set up your member profile to begin KYC verification.</Alert>;
  if (profile.kycStatus === "APPROVED") return <Alert tone="success">Your KYC is approved — your account is fully active.</Alert>;
  if (profile.kycStatus === "REJECTED")
    return (
      <Alert tone="error">
        Your KYC was rejected{profile.rejectionReason ? `: ${profile.rejectionReason}` : ""}. Update your
        profile and documents for another review.
      </Alert>
    );
  return <Alert tone="info">Your KYC is pending review. Make sure your documents are uploaded.</Alert>;
}

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, loaded, error } = useMemberProfile();

  return (
    <GuardedScreen title={profile ? `Welcome, ${profile.firstName}` : "Welcome"}>
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!loaded ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          <KycCallout profile={profile} />

          <Card>
            <Row label="Member no." value={profile?.memberNo ?? "—"} />
            <Row label="Account" value={user?.status ?? "—"} />
            <View style={styles.kycRow}>
              <Text style={{ color: colors.muted }}>KYC status</Text>
              {profile ? <Badge value={profile.kycStatus} /> : <Text style={{ color: "#94a3b8" }}>Not started</Text>}
            </View>
          </Card>

          <Card style={{ gap: 10 }}>
            <Text style={styles.cardTitle}>Next steps</Text>
            <Button title={profile ? "Edit profile" : "Set up profile"} onPress={() => router.push("/profile")} />
            <Button title="Manage documents" variant="secondary" onPress={() => router.push("/documents")} />
            <Button title="Settings" variant="secondary" onPress={() => router.push("/settings")} />
          </Card>
        </>
      )}
    </GuardedScreen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 32, alignItems: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  kycRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 },
});
