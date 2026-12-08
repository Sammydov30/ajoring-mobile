import { Text, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react-native";
import { useTheme } from "@/lib/theme";
import { FONT, FONT_BOLD } from "./ui";
import { naira, dateTime, accountNo as fmtNo } from "@/lib/format";
import type { TransactionLine, TransferType } from "@/lib/api";

const TYPE_LABEL: Record<TransferType, string> = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  TRANSFER: "Transfer",
  LOAN_DISBURSEMENT: "Loan disbursement",
  REPAYMENT: "Loan repayment",
  REVERSAL: "Reversal",
};

function titled(t: string): string {
  return t.charAt(0) + t.slice(1).toLowerCase();
}

export function TransactionRow({ line }: { line: TransactionLine }) {
  const { colors } = useTheme();
  const credit = line.direction === "CREDIT";
  const green = colors.scheme === "dark" ? "#34d399" : "#059669";
  const color = credit ? green : colors.danger;
  const Icon = credit ? ArrowDownLeft : ArrowUpRight;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: color + "22",
        }}
      >
        <Icon size={16} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }} numberOfLines={1}>
          {TYPE_LABEL[line.type] ?? line.type}
        </Text>
        <Text style={{ color: colors.muted, fontFamily: FONT, fontSize: 12 }} numberOfLines={1}>
          {titled(line.accountType)} - {fmtNo(line.accountNo)} - {dateTime(line.postedAt)}
        </Text>
      </View>
      <Text style={{ color, fontFamily: FONT_BOLD, fontWeight: "800" }}>
        {credit ? "+" : "-"}
        {naira(line.amount)}
      </Text>
    </View>
  );
}

export function TransactionList({ lines }: { lines: TransactionLine[] }) {
  const { colors } = useTheme();
  return (
    <View>
      {lines.map((l, i) => (
        <View
          key={l.reference + l.accountNo + l.postedAt}
          style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
        >
          <TransactionRow line={l} />
        </View>
      ))}
    </View>
  );
}
