import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Bell, BellOff, CheckCheck } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Badge, Button, Card, IconChip, FONT, FONT_BOLD } from "@/components/ui";
import { notificationsApi, type NotificationResponse } from "@/lib/api";
import { dateTime } from "@/lib/format";

export default function NotificationsScreen() {
  const { authFetch } = useAuth();
  const { colors } = useTheme();
  const [items, setItems] = useState<NotificationResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const page = await authFetch((t) => notificationsApi.list(t));
    setItems(page.content);
    setError(null);
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const page = await authFetch((t) => notificationsApi.list(t));
        if (active) {
          setItems(page.content);
          setError(null);
        }
      } catch {
        if (active) setError("Could not load your notifications.");
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch]);

  const unread = items.filter((n) => !n.read).length;

  const markRead = async (n: NotificationResponse) => {
    if (n.read) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    try {
      await authFetch((t) => notificationsApi.markRead(t, n.id));
    } catch {
      void load();
    }
  };

  const markAll = async () => {
    setBusy(true);
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    try {
      await authFetch((t) => notificationsApi.markAllRead(t));
    } catch {
      void load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <GuardedScreen title="Notifications">
      {error ? <Alert tone="error">{error}</Alert> : null}

      {!loaded ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : items.length === 0 ? (
        <Card style={{ alignItems: "center", gap: 8, paddingVertical: 28 }}>
          <IconChip icon={BellOff} />
          <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>No notifications yet</Text>
          <Text style={{ color: colors.muted, fontFamily: FONT, textAlign: "center" }}>
            Announcements and account alerts will show up here.
          </Text>
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.muted, fontFamily: FONT }}>
              {unread > 0 ? `${unread} unread` : "You're all caught up."}
            </Text>
            {unread > 0 ? (
              <Button title="Mark all read" variant="secondary" icon={CheckCheck} disabled={busy} onPress={() => void markAll()} />
            ) : null}
          </View>

          <Card>
            {items.map((n, i) => (
              <Pressable
                key={n.id}
                onPress={() => void markRead(n)}
                style={{
                  flexDirection: "row",
                  gap: 12,
                  paddingVertical: 12,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: colors.border,
                }}
              >
                <IconChip icon={Bell} size={38} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text
                      style={{ flexShrink: 1, color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}
                      numberOfLines={1}
                    >
                      {n.title}
                    </Text>
                    {!n.read ? (
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand }} />
                    ) : null}
                  </View>
                  <Text style={{ color: colors.muted, fontFamily: FONT }}>{n.body}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
                    <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }}>{dateTime(n.createdAt)}</Text>
                    <Badge value={n.category} />
                  </View>
                </View>
              </Pressable>
            ))}
          </Card>
        </>
      )}
    </GuardedScreen>
  );
}
