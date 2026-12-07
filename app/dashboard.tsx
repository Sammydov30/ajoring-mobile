import { useRouter } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { Hash, ShieldCheck, BadgeCheck, UserRound, FileText, KeyRound } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Badge, Button, Card, StatTile, FONT_BOLD } from "@/components/ui";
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
  const { colors } = useTheme();
  const { profile, loaded, error } = useMemberProfile();

  return (
    <GuardedScreen title={profile ? `Welcome, ${profile.firstName}` : "Welcome"}>
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          <KycCallout profile={profile} />

          <StatTile icon={Hash} label="Member no.">
            <Text style={{ fontSize: 18, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD }}>
              {profile?.memberNo ?? "—"}
            </Text>
          </StatTile>
          <StatTile icon={ShieldCheck} label="Account">
            <Badge value={user?.status ?? "—"} />
          </StatTile>
          <StatTile icon={BadgeCheck} label="KYC status">
            {profile ? <Badge value={profile.kycStatus} /> : <Text style={{ color: colors.muted }}>Not started</Text>}
          </StatTile>

          <Card style={{ gap: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text, fontFamily: FONT_BOLD }}>Next steps</Text>
            <Button
              title={profile ? "Edit profile" : "Set up profile"}
              icon={UserRound}
              onPress={() => router.push("/profile")}
            />
            <Button title="Manage documents" variant="secondary" icon={FileText} onPress={() => router.push("/documents")} />
            <Button title="Settings" variant="secondary" icon={KeyRound} onPress={() => router.push("/settings")} />
          </Card>
        </>
      )}
    </GuardedScreen>
  );
}
