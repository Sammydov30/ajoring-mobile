import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  Wallet,
  PiggyBank,
  Landmark,
  Plus,
  Send,
  ReceiptText,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, StatTile, FONT, FONT_BOLD } from "@/components/ui";
import {
  accountsApi,
  OPENABLE_ACCOUNT_TYPES,
  type AccountResponse,
  type AccountType,
  type StatementLine,
  type TransactionReceipt,
} from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { accountNo as fmtNo, dateTime, naira } from "@/lib/format";

const TYPE_ICON: Record<AccountType, typeof Wallet> = {
  SAVINGS: PiggyBank,
  SHARES: Wallet,
  LOAN: Landmark,
};

function titled(t: string): string {
  return t.charAt(0) + t.slice(1).toLowerCase();
}

export default function AccountsScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const fetchList = useCallback(() => authFetch((t) => accountsApi.list(t)), [authFetch]);

  const load = useCallback(async () => {
    try {
      const page = await fetchList();
      setAccounts(page.content);
      setError(null);
    } catch {
      setError("Could not load your accounts.");
    } finally {
      setLoaded(true);
    }
  }, [fetchList]);

  // Skipped until the member has a profile, so a profile-less user never sees a
  // 404; the ProfileNotice is shown instead.
  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const page = await fetchList();
        if (active) {
          setAccounts(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your accounts.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchList, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const owned = new Set(accounts.map((a) => a.type));
  const openable = OPENABLE_ACCOUNT_TYPES.filter((t) => !owned.has(t));
  const total = accounts.reduce((s, a) => s + a.balance, 0);
  const selected = accounts.find((a) => a.id === selectedId) ?? null;

  return (
    <GuardedScreen title="Accounts">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!profileLoaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : !profile ? (
        <ProfileNotice action="open an account" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can open an account or transact.</Alert>
      ) : null}

      {profile && !loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : profile ? (
        <>
          <StatTile icon={Wallet} label="Total balance">
            <Text style={{ fontSize: 20, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD }}>
              {naira(total)}
            </Text>
          </StatTile>

          {kycApproved && openable.length > 0 ? (
            <Button
              title={opening ? "Cancel" : "Open account"}
              variant="secondary"
              icon={Plus}
              onPress={() => setOpening((v) => !v)}
            />
          ) : null}

          {opening && openable.length > 0 ? (
            <OpenAccountCard
              openable={openable}
              onDone={async () => {
                setOpening(false);
                await load();
              }}
            />
          ) : null}

          {accounts.length === 0 ? (
            <Card style={{ alignItems: "center", gap: 8, paddingVertical: 28 }}>
              <IconChip icon={Wallet} />
              <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>No accounts yet</Text>
              <Text style={{ color: colors.muted, fontFamily: FONT, textAlign: "center" }}>
                {kycApproved ? "Open a savings or shares account to get started." : "Complete KYC, then open an account."}
              </Text>
            </Card>
          ) : (
            accounts.map((a) => {
              const Icon = TYPE_ICON[a.type];
              const isSel = a.id === selectedId;
              return (
                <Card key={a.id} style={isSel ? { borderColor: colors.brand } : undefined}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <IconChip icon={Icon} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>{titled(a.type)}</Text>
                      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>{fmtNo(a.accountNo)}</Text>
                    </View>
                    <Badge value={a.status} />
                  </View>
                  <Text style={{ marginTop: 10, fontSize: 24, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD }}>
                    {naira(a.balance)}
                  </Text>
                  <View style={{ marginTop: 12 }}>
                    <Button
                      title={isSel ? "Hide" : "Statement & transfer"}
                      variant="secondary"
                      icon={ReceiptText}
                      onPress={() => setSelectedId(isSel ? null : a.id)}
                    />
                  </View>
                </Card>
              );
            })
          )}

          {selected ? (
            <>
              {selected.type !== "LOAN" && selected.status === "ACTIVE" ? (
                <TransferCard fromId={selected.publicId} onDone={load} />
              ) : null}
              <StatementCard accountId={selected.publicId} />
            </>
          ) : null}
        </>
      ) : null}
    </GuardedScreen>
  );
}

function OpenAccountCard({
  openable,
  onDone,
}: {
  openable: readonly AccountType[];
  onDone: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [busy, setBusy] = useState<AccountType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = async (type: AccountType) => {
    setBusy(type);
    setError(null);
    try {
      await authFetch((t) => accountsApi.open(t, type as (typeof OPENABLE_ACCOUNT_TYPES)[number]));
      await onDone();
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card style={{ gap: 10 }}>
      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>Open a new account</Text>
      {openable.map((t) => (
        <Button key={t} title={`Open ${titled(t)} account`} loading={busy === t} onPress={() => void open(t)} />
      ))}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </Card>
  );
}

function TransferCard({ fromId, onDone }: { fromId: string; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [toAccountNo, setToAccountNo] = useState("");
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TransactionReceipt | null>(null);
  const idemRef = useRef<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    setReceipt(null);
    if (!idemRef.current) idemRef.current = String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    try {
      const r = await authFetch((t) =>
        accountsApi.transfer(
          t,
          fromId,
          { toAccountNo: toAccountNo.trim(), amount: Number(amount), narration: narration.trim() || null },
          idemRef.current as string,
        ),
      );
      setReceipt(r);
      idemRef.current = null;
      setToAccountNo("");
      setAmount("");
      setNarration("");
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
        <IconChip icon={Send} size={36} />
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>Send money</Text>
      </View>
      <Field label="Recipient account number" hint="10-digit NUBAN">
        <Input
          value={toAccountNo}
          onChangeText={(v) => setToAccountNo(v.replace(/\D/g, "").slice(0, 10))}
          keyboardType="number-pad"
          placeholder="0123456789"
        />
      </Field>
      <Field label="Amount (₦)">
        <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
      </Field>
      <Field label="Narration (optional)">
        <Input value={narration} onChangeText={setNarration} placeholder="What's it for?" maxLength={255} />
      </Field>
      <Button title="Send" icon={Send} loading={busy} onPress={() => void submit()} />
      {error ? <Alert tone="error">{error}</Alert> : null}
      {receipt ? (
        <Alert tone="success">
          Sent {naira(receipt.amount)} · ref {receipt.reference}. New balance {naira(receipt.balance)}.
        </Alert>
      ) : null}
    </Card>
  );
}

const PAGE_SIZE = 10;

function StatementCard({ accountId }: { accountId: string }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [lines, setLines] = useState<StatementLine[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    (p: number) => authFetch((t) => accountsApi.statement(t, accountId, p, PAGE_SIZE)),
    [authFetch, accountId],
  );

  const go = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const res = await fetchPage(p);
        setLines(res.content);
        setTotalPages(Math.max(1, res.totalPages));
        setPage(p);
        setError(null);
      } catch {
        setError("Could not load the statement.");
      } finally {
        setLoading(false);
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchPage(0);
        if (active) {
          setLines(res.content);
          setTotalPages(Math.max(1, res.totalPages));
          setPage(0);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load the statement.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchPage]);

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <IconChip icon={ReceiptText} size={36} />
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>Statement</Text>
      </View>
      {loading ? (
        <View style={{ paddingVertical: 20, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : error ? (
        <Alert tone="error">{error}</Alert>
      ) : lines.length === 0 ? (
        <Text style={{ color: colors.muted, fontFamily: FONT, paddingVertical: 12, textAlign: "center" }}>
          No transactions yet.
        </Text>
      ) : (
        lines.map((l, i) => {
          const credit = l.direction === "CREDIT";
          return (
            <View
              key={l.reference}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                paddingVertical: 8,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.border,
              }}
            >
              <IconChip icon={credit ? ArrowDownLeft : ArrowUpRight} size={34} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "600" }}>
                  {l.narration || titled(l.type)}
                </Text>
                <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>{dateTime(l.postedAt)}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text
                  style={{
                    color: credit ? (colors.scheme === "dark" ? "#6ee7b7" : "#065f46") : colors.text,
                    fontFamily: FONT_BOLD,
                    fontWeight: "700",
                  }}
                >
                  {credit ? "+" : "-"}
                  {naira(l.amount)}
                </Text>
                <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 11 }}>{naira(l.balanceAfter)}</Text>
              </View>
            </View>
          );
        })
      )}
      {totalPages > 1 ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
          <Pressable disabled={page === 0 || loading} onPress={() => void go(page - 1)}>
            <Text style={{ color: page === 0 ? colors.muted : colors.brandText, fontFamily: FONT_BOLD }}>Prev</Text>
          </Pressable>
          <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
            Page {page + 1} of {totalPages}
          </Text>
          <Pressable disabled={page >= totalPages - 1 || loading} onPress={() => void go(page + 1)}>
            <Text style={{ color: page >= totalPages - 1 ? colors.muted : colors.brandText, fontFamily: FONT_BOLD }}>
              Next
            </Text>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}
