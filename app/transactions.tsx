import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Receipt, ChevronLeft, ChevronRight } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { ProfileNotice } from "@/components/ProfileNotice";
import { TransactionList } from "@/components/TransactionList";
import { Alert, Button, Card, IconChip, FONT, FONT_BOLD } from "@/components/ui";
import { accountsApi, type TransactionLine } from "@/lib/api";

const PAGE_SIZE = 20;

export default function TransactionsScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const [lines, setLines] = useState<TransactionLine[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(
    async (p: number) => {
      setLoaded(false);
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, p, PAGE_SIZE));
        setLines(res.content);
        setTotalPages(Math.max(1, res.totalPages));
        setPage(p);
        setError(null);
      } catch {
        setError("Could not load your transactions.");
      } finally {
        setLoaded(true);
      }
    },
    [authFetch],
  );

  useEffect(() => {
    if (!profile) return;
    let active = true;
    (async () => {
      try {
        const res = await authFetch((t) => accountsApi.transactions(t, 0, PAGE_SIZE));
        if (active) {
          setLines(res.content);
          setTotalPages(Math.max(1, res.totalPages));
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your transactions.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, profile]);

  return (
    <GuardedScreen title="Transactions">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!profileLoaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : !profile ? (
        <ProfileNotice action="see your transactions" />
      ) : !loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : lines.length === 0 ? (
        <Card style={{ alignItems: "center", gap: 8, paddingVertical: 28 }}>
          <IconChip icon={Receipt} />
          <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>No transactions yet</Text>
          <Text style={{ color: colors.muted, fontFamily: FONT, textAlign: "center" }}>
            Your deposits, transfers and repayments will appear here.
          </Text>
        </Card>
      ) : (
        <Card>
          <TransactionList lines={lines} />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingTop: 12,
            }}
          >
            <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>
              Page {page + 1} of {totalPages}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button title="Prev" variant="secondary" icon={ChevronLeft} disabled={page <= 0} onPress={() => void go(page - 1)} />
              <Button
                title="Next"
                variant="secondary"
                icon={ChevronRight}
                disabled={page + 1 >= totalPages}
                onPress={() => void go(page + 1)}
              />
            </View>
          </View>
        </Card>
      )}
    </GuardedScreen>
  );
}
