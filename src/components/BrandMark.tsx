// Placeholder brand mark: a ring motif ("AjoRing") in the brand teal, matching
// the web/admin apps. Swap this SVG for the real logo when it arrives.

import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { Text, View } from "react-native";
import { useTheme } from "@/lib/theme";

export function Logo({ size = 32 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2dd4bf" />
          <Stop offset="1" stopColor="#0f766e" />
        </LinearGradient>
      </Defs>
      <Circle cx="20" cy="20" r="15" fill="none" stroke="url(#ring)" strokeWidth="4.5" />
      <Path
        d="M20 7 a13 13 0 0 1 11.3 6.5"
        fill="none"
        stroke={colors.card}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <Circle cx="20" cy="20" r="5" fill="url(#ring)" />
    </Svg>
  );
}

export function BrandMark({ subtitle = "Cooperative" }: { subtitle?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Logo size={32} />
      <View>
        <Text style={{ fontSize: 18, fontWeight: "800", color: colors.text, letterSpacing: -0.3 }}>
          AjoRing
        </Text>
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: colors.muted,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {subtitle}
        </Text>
      </View>
    </View>
  );
}
