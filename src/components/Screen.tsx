// Screen scaffolding. `Screen` is a scrollable, safe-area padded surface.
// `GuardedScreen` requires an authenticated user (redirecting to /login
// otherwise) and renders the app chrome: a header with the brand mark, a theme
// toggle and sign-out, plus a bottom navigation bar for the main sections.

import { useRouter, usePathname } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LayoutDashboard, Wallet, Landmark, UserRound, Settings, Moon, Sun, Bell, LogOut, type LucideIcon } from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { notificationsApi } from "@/lib/api";
import { BrandMark } from "@/components/BrandMark";
import { FONT, FONT_BOLD } from "@/components/ui";

export function Screen({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

interface NavItem {
  href: "/dashboard" | "/accounts" | "/loans" | "/profile" | "/settings";
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/loans", label: "Loans", icon: Landmark },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  return (
    <View style={[styles.tabbar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        const tint = active ? colors.brandText : colors.muted;
        return (
          <Pressable key={href} style={styles.tab} onPress={() => router.replace(href)}>
            <Icon size={22} color={tint} />
            <Text style={{ fontSize: 11, color: tint, fontFamily: active ? FONT_BOLD : FONT }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Header bell with a live unread badge. Refreshes on mount and whenever the
// route changes (so it updates after the feed is opened and read).
function NotificationBell() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  const { authFetch } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { unread } = await authFetch((t) => notificationsApi.unreadCount(t));
        if (active) setUnread(unread);
      } catch {
        /* silent - the badge is non-critical chrome */
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch, pathname]);

  return (
    <Pressable
      onPress={() => router.push("/notifications")}
      style={[styles.iconBtn, { borderColor: colors.border }]}
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <Bell size={18} color={colors.muted} />
      {unread > 0 ? (
        <View
          style={{
            position: "absolute",
            top: -5,
            right: -5,
            minWidth: 17,
            height: 17,
            borderRadius: 9,
            paddingHorizontal: 3,
            backgroundColor: colors.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: colors.onBrand, fontSize: 9, fontFamily: FONT_BOLD, fontWeight: "700" }}>
            {unread > 9 ? "9+" : unread}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function GuardedScreen({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { colors, scheme, toggle } = useTheme();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        <BrandMark />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <NotificationBell />
          <Pressable
            onPress={toggle}
            style={[styles.iconBtn, { borderColor: colors.border }]}
            accessibilityLabel="Toggle colour theme"
          >
            {scheme === "dark" ? <Sun size={18} color={colors.muted} /> : <Moon size={18} color={colors.muted} />}
          </Pressable>
          <Pressable
            onPress={() => void logout().then(() => router.replace("/login"))}
            style={[styles.iconBtn, { borderColor: colors.border }]}
            accessibilityLabel="Sign out"
          >
            <LogOut size={18} color={colors.muted} />
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text, fontFamily: FONT_BOLD, letterSpacing: -0.4 }}>
          {title}
        </Text>
        {children}
      </ScrollView>
      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  iconBtn: { borderWidth: 1, borderRadius: 12, padding: 9 },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  tabbar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tab: { flex: 1, alignItems: "center", gap: 3 },
});
