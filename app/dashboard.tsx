import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Hash, ShieldCheck, BadgeCheck, Wallet, Landmark, Receipt, Banknote, CreditCard, FileText } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { TransactionList } from "@/components/TransactionList";
import { Alert, Badge, Button, Card, StatTile, FONT_BOLD } from "@/components/ui";
import { accountsApi, loansApi, type MemberResponse, type TransactionLine } from "@/lib/api";
import { naira } from "@/lib/format";

function BalanceCard({ profile }: { profile: MemberResponse | null }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [savings, setSavings] = useState<number | null>(null);
  const [outstanding, setOutstanding] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, loans] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => loansApi.listMine(t, 0, 100)),
        ]);
        if (!active) return;
        const own = accts.content
          .filter((a) => a.type !== "LOAN")
          .reduce((sum, a) => sum + a.balance, 0);
        const owed = loans.content
          .filter((l) => l.status === "DISBURSED")
          .reduce((sum, l) => sum + l.totalOutstanding, 0);
        setSavings(own);
        setOutstanding(owed);
      } catch {
        // Hero widget stays quiet on error.
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  if (!profile) return null;

  return (
    <Pressable onPress={() => router.push("/accounts")}>
      <View style={{ backgroundColor: colors.brand, borderRadius: 16, padding: 20, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: colors.onBrand, opacity: 0.85, fontSize: 13, fontWeight: "600" }}>
            Total balance
          </Text>
          <Wallet color={colors.onBrand} size={18} />
        </View>
        {!loaded ? (
          <ActivityIndicator color={colors.onBrand} style={{ alignSelf: "flex-start", marginVertical: 6 }} />
        ) : (
          <Text style={{ color: colors.onBrand, fontSize: 30, fontWeight: "800", fontFamily: FONT_BOLD }}>
            {naira(savings ?? 0)}
          </Text>
        )}
        <Text style={{ color: colors.onBrand, opacity: 0.75, fontSize: 12 }}>
          Savings &amp; shares across your accounts
        </Text>
        {loaded && outstanding > 0 ? (
          <View
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: "rgba(255,255,255,0.25)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Landmark color={colors.onBrand} size={16} />
              <Text style={{ color: colors.onBrand, opacity: 0.9, fontSize: 13, fontWeight: "600" }}>
                Outstanding loan
              </Text>
            </View>
            <Text style={{ color: colors.onBrand, fontSize: 17, fontWeight: "800", fontFamily: FONT_BOLD }}>
              {naira(outstanding)}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function RecentActivity({ profile }: { profile: MemberResponse | null }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [lines, setLines] = useState<TransactionLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, 0, 5));
        if (active) setLines(res.content);
      } catch {
        // A dashboard widget stays quiet on error.
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  if (!profile || !loaded || lines.length === 0) return null;

  return (
    <Card style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text, fontFamily: FONT_BOLD }}>
          Recent activity
        </Text>
        <Pressable onPress={() => router.push("/transactions")}>
          <Text style={{ color: colors.brandText, fontFamily: FONT_BOLD, fontWeight: "700" }}>View all</Text>
        </Pressable>
      </View>
      <TransactionList lines={lines} />
    </Card>
  );
}

function KycCallout({ profile }: { profile: MemberResponse | null }) {
  if (!profile) return <Alert tone="info">Set up your member profile to begin KYC verification.</Alert>;
  if (profile.kycStatus === "APPROVED") return <Alert tone="success">Your KYC is approved - your account is fully active.</Alert>;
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

          <BalanceCard profile={profile} />

          <StatTile icon={Hash} label="Member no.">
            <Text style={{ fontSize: 18, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD }}>
              {profile?.memberNo ?? "-"}
            </Text>
          </StatTile>
          <StatTile icon={ShieldCheck} label="Account">
            <Badge value={user?.status ?? "-"} />
          </StatTile>
          <StatTile icon={BadgeCheck} label="KYC status">
            {profile ? <Badge value={profile.kycStatus} /> : <Text style={{ color: colors.muted }}>Not started</Text>}
          </StatTile>

          <Card style={{ gap: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text, fontFamily: FONT_BOLD }}>Quick actions</Text>
            <Button title="Accounts & transfers" icon={Wallet} onPress={() => router.push("/accounts")} />
            <Button title="Add money" variant="secondary" icon={CreditCard} onPress={() => router.push("/funding")} />
            <Button title="Transactions" variant="secondary" icon={Receipt} onPress={() => router.push("/transactions")} />
            <Button title="Withdrawals" variant="secondary" icon={Banknote} onPress={() => router.push("/withdrawals")} />
            <Button title="Loans" variant="secondary" icon={Landmark} onPress={() => router.push("/loans")} />
            <Button title="Manage documents" variant="secondary" icon={FileText} onPress={() => router.push("/documents")} />
          </Card>

          <RecentActivity profile={profile} />
        </>
      )}
    </GuardedScreen>
  );
}
