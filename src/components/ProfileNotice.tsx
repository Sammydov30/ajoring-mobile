import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { UserPlus } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { Button, Card, IconChip, FONT, FONT_BOLD } from "./ui";

/**
 * Shown on member screens (accounts, loans) when the signed-in user has no
 * member profile yet. The API returns 404 for that case; rather than a generic
 * error we invite the user to set a profile up first, and the screen skips its
 * data fetch until one exists. Mirrors the web ProfileNotice.
 */
export function ProfileNotice({ action }: { action: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <IconChip icon={UserPlus} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700", fontSize: 16 }}>
            Set up your profile first
          </Text>
          <Text style={{ color: colors.muted, fontFamily: FONT, marginTop: 4 }}>
            You need a member profile before you can {action}. It only takes a minute.
          </Text>
        </View>
      </View>
      <Button title="Set up profile" icon={UserPlus} onPress={() => router.push("/profile")} />
    </Card>
  );
}
