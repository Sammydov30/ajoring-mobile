import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Banknote, X } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, FONT, FONT_BOLD } from "@/components/ui";
import {
  accountsApi,
  withdrawalsApi,
  type AccountResponse,
  type WithdrawalResponse,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

const WITHDRAWABLE = new Set(["SAVINGS", "SHARES"]);

function titled(t: string): string {
  return t.charAt(0) + t.slice(1).toLowerCase();
}

export default function WithdrawalsScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [requests, setRequests] = useState<WithdrawalResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [accts, reqs] = await Promise.all([
      authFetch((t) => accountsApi.list(t)),
      authFetch((t) => withdrawalsApi.listMine(t)),
    ]);
    setAccounts(accts.content);
    setRequests(reqs.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const [accts, reqs] = await Promise.all([
          authFetch((t) => accountsApi.list(t)),
          authFetch((t) => withdrawalsApi.listMine(t)),
        ]);
        if (active) {
          setAccounts(accts.content);
          setRequests(reqs.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your withdrawals.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const withdrawable = accounts.filter((a) => WITHDRAWABLE.has(a.type) && a.status === "ACTIVE");

  return (
    <GuardedScreen title="Withdrawals">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!profileLoaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : !profile ? (
        <ProfileNotice action="request a withdrawal" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can transact.</Alert>
      ) : !loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          {withdrawable.length === 0 ? (
            <Alert tone="info">You have no account to withdraw from yet. Open a savings account first.</Alert>
          ) : (
            <RequestCard accounts={withdrawable} onDone={load} />
          )}
          <RequestList requests={requests} onCancel={load} />
        </>
      )}
    </GuardedScreen>
  );
}

function RequestCard({ accounts, onDone }: { accounts: AccountResponse[]; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [accountId, setAccountId] = useState<string>(accounts[0].publicId);
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const idemRef = useRef<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    setOk(null);
    if (!idemRef.current) idemRef.current = String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    try {
      const r = await authFetch((t) =>
        withdrawalsApi.request(
          t,
          { accountPublicId: accountId, amount: Number(amount), narration: narration.trim() || null },
          idemRef.current as string,
        ),
      );
      idemRef.current = null;
      setAmount("");
      setNarration("");
      setOk(
        r.status === "APPROVED"
          ? `Paid ${naira(r.amount)} · ref ${r.transferReference}.`
          : `Request ${r.requestNo} submitted and awaiting approval.`,
      );
      await onDone();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <IconChip icon={Banknote} size={36} />
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>
          Request a withdrawal
        </Text>
      </View>

      <Field label="From account">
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

      <Field label="Amount (₦)">
        <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
      </Field>
      <Field label="Narration (optional)">
        <Input value={narration} onChangeText={setNarration} placeholder="What's it for?" maxLength={255} />
      </Field>
      <Button title="Request withdrawal" icon={Banknote} loading={busy} onPress={() => void submit()} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {ok ? <Alert tone="success">{ok}</Alert> : null}
    </Card>
  );
}

function RequestList({
  requests,
  onCancel,
}: {
  requests: WithdrawalResponse[];
  onCancel: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancel = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      await authFetch((t) => withdrawalsApi.cancel(t, id));
      await onCancel();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card style={{ gap: 8 }}>
      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>Your requests</Text>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {requests.length === 0 ? (
        <Text style={{ color: colors.muted, fontFamily: FONT, paddingVertical: 12, textAlign: "center" }}>
          No withdrawal requests yet.
        </Text>
      ) : (
        requests.map((w, i) => (
          <View
            key={w.id}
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
              <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>
                {naira(w.amount)}
              </Text>
              <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
                {dateTime(w.createdAt)} · {w.requestNo}
                {w.status === "REJECTED" && w.rejectionReason ? ` · ${w.rejectionReason}` : ""}
              </Text>
            </View>
            <Badge value={w.status} />
            {w.status === "PENDING" ? (
              <Pressable onPress={() => void cancel(w.id)} disabled={busyId === w.id} hitSlop={8} style={{ padding: 4 }}>
                <X size={18} color={colors.danger} />
              </Pressable>
            ) : null}
          </View>
        ))
      )}
    </Card>
  );
}
