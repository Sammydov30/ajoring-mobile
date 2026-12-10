import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Landmark, Plus, HandCoins, XCircle } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { ProfileNotice } from "@/components/ProfileNotice";
import { Alert, Badge, Button, Card, Field, IconChip, Input, Row, StatTile, FONT, FONT_BOLD } from "@/components/ui";
import { useRouter } from "expo-router";
import { accountsApi, loansApi, type LoanResponse } from "@/lib/api";
import { toFormError } from "@/lib/errors";
import { naira, shortDate } from "@/lib/format";

export default function LoansScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const fetchList = useCallback(() => authFetch((t) => loansApi.listMine(t)), [authFetch]);

  const load = useCallback(async () => {
    try {
      const page = await fetchList();
      setLoans(page.content);
      setError(null);
    } catch {
      setError("Could not load your loans.");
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
          setLoans(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your loans.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchList, profile]);

  const kycApproved = profile?.kycStatus === "APPROVED";
  const active = loans.filter((l) => l.status === "DISBURSED");
  const owed = active.reduce((s, l) => s + l.totalOutstanding, 0);

  return (
    <GuardedScreen title="Loans">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!profileLoaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : !profile ? (
        <ProfileNotice action="apply for a loan" />
      ) : !kycApproved ? (
        <Alert tone="info">Your KYC must be approved before you can apply for a loan.</Alert>
      ) : null}

      {profile && !loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : profile ? (
        <>
          <StatTile icon={HandCoins} label="Total outstanding">
            <Text style={{ fontSize: 20, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD }}>
              {naira(owed)}
            </Text>
          </StatTile>

          {kycApproved ? (
            <Button
              title={applying ? "Cancel" : "Apply for a loan"}
              variant="secondary"
              icon={Plus}
              onPress={() => setApplying((v) => !v)}
            />
          ) : null}

          {applying ? (
            <ApplyCard
              onDone={async () => {
                setApplying(false);
                await load();
              }}
            />
          ) : null}

          {loans.length === 0 ? (
            <Card style={{ alignItems: "center", gap: 8, paddingVertical: 28 }}>
              <IconChip icon={Landmark} />
              <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>No loans yet</Text>
              <Text style={{ color: colors.muted, fontFamily: FONT, textAlign: "center" }}>
                {kycApproved ? "Apply and a loan officer will review it." : "Complete KYC to apply for a loan."}
              </Text>
            </Card>
          ) : (
            loans.map((l) => {
              const isSel = l.id === selectedId;
              return (
                <Card key={l.id} style={isSel ? { borderColor: colors.brand } : undefined}>
                  <Pressable
                    onPress={() => setSelectedId(isSel ? null : l.id)}
                    style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
                  >
                    <IconChip icon={Landmark} size={40} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>{l.loanNo}</Text>
                        <Badge value={l.status} />
                      </View>
                      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12, marginTop: 2 }}>
                        {naira(l.principal)} · {l.termMonths} mo
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 11 }}>Outstanding</Text>
                      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>
                        {naira(l.totalOutstanding)}
                      </Text>
                    </View>
                  </Pressable>
                  {isSel ? <LoanDetail loanId={l.publicId} onChanged={load} /> : null}
                </Card>
              );
            })
          )}
        </>
      ) : null}
    </GuardedScreen>
  );
}

function ApplyCard({ onDone }: { onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [principal, setPrincipal] = useState("");
  const [termMonths, setTermMonths] = useState("6");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await authFetch((t) =>
        loansApi.apply(t, {
          principal: Number(principal),
          termMonths: Number(termMonths),
          purpose: purpose.trim() || null,
        }),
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
      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>Apply for a loan</Text>
      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 13 }}>
        Interest is charged at the cooperative&apos;s current rate and spread evenly over the term.
      </Text>
      <Field label="Amount (₦)">
        <Input value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad" placeholder="100000.00" />
      </Field>
      <Field label="Term (months)">
        <Input value={termMonths} onChangeText={setTermMonths} keyboardType="number-pad" />
      </Field>
      <Field label="Purpose (optional)">
        <Input value={purpose} onChangeText={setPurpose} placeholder="e.g. Business expansion" maxLength={255} />
      </Field>
      <Button title="Submit application" loading={busy} onPress={() => void submit()} />
      {error ? <Alert tone="error">{error}</Alert> : null}
    </Card>
  );
}

function LoanDetail({ loanId, onChanged }: { loanId: string; onChanged: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLoan = useCallback(() => authFetch((t) => loansApi.get(t, loanId)), [authFetch, loanId]);

  const reload = useCallback(async () => {
    try {
      setLoan(await fetchLoan());
      setError(null);
    } catch {
      setError("Could not load the loan.");
    }
  }, [fetchLoan]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const l = await fetchLoan();
        if (active) {
          setLoan(l);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load the loan.");
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchLoan]);

  if (error) {
    return (
      <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
        <Alert tone="error">{error}</Alert>
      </View>
    );
  }
  if (!loan) {
    return (
      <View style={{ paddingVertical: 16, alignItems: "center" }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  const afterChange = async () => {
    await reload();
    await onChanged();
  };

  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, gap: 10 }}>
      <Row label="Principal" value={naira(loan.principal)} />
      <Row label="Interest" value={`${naira(loan.totalInterest)} @ ${loan.annualRatePercent}%`} />
      <Row label="Outstanding" value={naira(loan.totalOutstanding)} />

      {loan.status === "REJECTED" && loan.rejectionReason ? (
        <Alert tone="error">Rejected: {loan.rejectionReason}</Alert>
      ) : null}
      {loan.status === "APPLIED" ? <Alert tone="info">Awaiting review by a loan officer.</Alert> : null}
      {loan.status === "APPROVED" ? <Alert tone="success">Approved - awaiting disbursement.</Alert> : null}
      {loan.status === "CLOSED" ? <Alert tone="success">This loan is fully repaid.</Alert> : null}

      {loan.schedule.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: colors.muted, fontFamily: FONT_BOLD, fontSize: 12, textTransform: "uppercase" }}>
            Repayment schedule
          </Text>
          {loan.schedule.map((i) => (
            <View
              key={i.installmentNo}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}
            >
              <Text style={{ width: 22, color: colors.muted, fontFamily: FONT }}>{i.installmentNo}</Text>
              <Text style={{ flex: 1, color: colors.text, fontFamily: FONT, fontSize: 13 }}>{shortDate(i.dueDate)}</Text>
              <Text style={{ color: colors.text, fontFamily: FONT, fontSize: 13 }}>
                {naira(i.principalDue + i.interestDue)}
              </Text>
              <Badge value={i.status} />
            </View>
          ))}
        </View>
      ) : null}

      {loan.status === "DISBURSED" ? (
        <RepayCard loanId={loan.publicId} max={loan.totalOutstanding} onDone={afterChange} />
      ) : null}

      {loan.status === "APPLIED" ? (
        <Button
          title="Withdraw application"
          variant="danger"
          icon={XCircle}
          onPress={async () => {
            await authFetch((t) => loansApi.cancel(t, loan.publicId));
            await afterChange();
          }}
        />
      ) : null}
    </View>
  );
}

function RepayCard({ loanId, max, onDone }: { loanId: string; max: number; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savings, setSavings] = useState<number | null>(null);
  const idemRef = useRef<string | null>(null);

  const fetchSavings = useCallback(async () => {
    const accts = await authFetch((t) => accountsApi.list(t));
    return accts.content
      .filter((a) => a.type === "SAVINGS")
      .reduce((sum, a) => sum + a.balance, 0);
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bal = await fetchSavings();
        if (active) setSavings(bal);
      } catch {
        // Non-blocking.
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchSavings]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    if (!idemRef.current) idemRef.current = String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    try {
      await authFetch((t) => loansApi.repay(t, loanId, Number(amount), idemRef.current as string));
      idemRef.current = null;
      setAmount("");
      const [, bal] = await Promise.all([onDone(), fetchSavings().catch(() => null)]);
      if (bal != null) setSavings(bal);
    } catch (err) {
      setError(toFormError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const entered = Number(amount);
  const shortfall = savings != null && entered > 0 && entered > savings;

  return (
    <Card style={{ gap: 10, backgroundColor: colors.surface2 }}>
      <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>Make a repayment</Text>
      <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
        Paid from your savings account. Interest is cleared first, then principal.
      </Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          backgroundColor: colors.card,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 8,
        }}
      >
        <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 13 }}>Savings balance</Text>
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 13 }}>
          {savings == null ? "—" : naira(savings)}
        </Text>
      </View>
      {savings === 0 ? (
        <Alert tone="info">Your savings balance is ₦0. Add money to your savings first, then repay.</Alert>
      ) : null}
      <Field label="Amount (₦)" hint={`Outstanding ${naira(max)}`}>
        <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
      </Field>
      {shortfall ? (
        <Text style={{ color: "#d97706", fontFamily: FONT, fontSize: 12 }}>
          That is more than your savings balance. Add money, or enter a smaller amount.
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button title="Repay" loading={busy} disabled={shortfall} onPress={() => void submit()} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Pay full" variant="secondary" onPress={() => setAmount(String(max))} />
        </View>
      </View>
      {savings === 0 ? (
        <Button title="Add money" variant="secondary" onPress={() => router.push("/funding")} />
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </Card>
  );
}
