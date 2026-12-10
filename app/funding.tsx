import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import { CreditCard, RefreshCw } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, FONT, FONT_BOLD } from "@/components/ui";
import {
  accountsApi,
  fundingApi,
  type AccountResponse,
  type FundingResponse,
  type SettingFlags,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

const FUNDABLE = new Set(["SAVINGS", "SHARES"]);

function titled(t: string): string {
  return t.charAt(0) + t.slice(1).toLowerCase();
}

export default function FundingScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [flags, setFlags] = useState<SettingFlags | null>(null);
  const [history, setHistory] = useState<FundingResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [accts, f, h] = await Promise.all([
      authFetch((t) => accountsApi.list(t)),
      authFetch((t) => fundingApi.flags(t)),
      authFetch((t) => fundingApi.listMine(t)),
    ]);
    setAccounts(accts.content);
    setFlags(f);
    setHistory(h.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, f, h] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => fundingApi.flags(t)),
          authFetch((t) => fundingApi.listMine(t)),
        ]);
        if (active) {
          setAccounts(accts.content);
          setFlags(f);
          setHistory(h.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load funding.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const fundable = accounts.filter((a) => FUNDABLE.has(a.type) && a.status === "ACTIVE");

  return (
    <GuardedScreen title="Add money">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!profileLoaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : !profile ? (
        <ProfileNotice action="fund your account" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can fund your account.</Alert>
      ) : !loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          {!flags?.fundingEnabled ? (
            <Alert tone="info">Online funding is currently unavailable. Please check back later.</Alert>
          ) : fundable.length === 0 ? (
            <Alert tone="info">Open a savings account first, then fund it here.</Alert>
          ) : (
            <FundCard accounts={fundable} onStarted={load} />
          )}
          <HistoryCard history={history} onRefresh={load} />
        </>
      )}
    </GuardedScreen>
  );
}

function FundCard({ accounts, onStarted }: { accounts: AccountResponse[]; onStarted: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [accountId, setAccountId] = useState<string>(accounts[0].publicId);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const init = await authFetch((t) => fundingApi.initialize(t, accountId, Number(amount)));
      setAmount("");
      await Linking.openURL(init.authorizationUrl);
      await onStarted();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <IconChip icon={CreditCard} size={36} />
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>
          Fund your account
        </Text>
      </View>

      <Field label="To account">
        <View style={{ gap: 8 }}>
          {accounts.map((a) => {
            const sel = a.publicId === accountId;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAccountId(a.publicId)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderWidth: 1,
                  borderColor: sel ? colors.brand : colors.inputBorder,
                  backgroundColor: sel ? colors.surface2 : colors.card,
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                }}
              >
                <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "600" }}>
                  {titled(a.type)} · {fmtNo(a.accountNo)}
                </Text>
                <Text style={{ color: colors.muted, fontFamily: FONT }}>{naira(a.balance)}</Text>
              </Pressable>
            );
          })}
        </View>
      </Field>

      <Field label="Amount (₦)" hint="Minimum ₦100">
        <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
      </Field>
      <Button title="Continue to payment" icon={CreditCard} loading={busy} onPress={() => void submit()} />
      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
        You&apos;ll be taken to our secure payment partner. Your balance updates once the payment is confirmed.
      </Text>
      {error ? <Alert tone="error">{error}</Alert> : null}
    </Card>
  );
}

function HistoryCard({ history, onRefresh }: { history: FundingResponse[]; onRefresh: () => Promise<void> }) {
  const { colors } = useTheme();
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>
          Funding history
        </Text>
        <Pressable onPress={() => void onRefresh()} hitSlop={8} style={{ padding: 4 }}>
          <RefreshCw size={18} color={colors.brandText} />
        </Pressable>
      </View>
      {history.length === 0 ? (
        <Text style={{ color: colors.muted, fontFamily: FONT, paddingVertical: 12, textAlign: "center" }}>
          No funding yet.
        </Text>
      ) : (
        history.map((f, i) => (
          <View
            key={f.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingVertical: 10,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>{naira(f.amount)}</Text>
              <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
                {dateTime(f.createdAt)} · {titled(f.gateway)}
              </Text>
            </View>
            <Badge value={f.status} />
          </View>
        ))
      )}
    </Card>
  );
}
