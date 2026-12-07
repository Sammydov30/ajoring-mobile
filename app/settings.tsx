import { useState } from "react";
import { Text } from "react-native";
import { ApiError, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Button, Card, Field, Input, Row, FONT_BOLD } from "@/components/ui";

export default function Settings() {
  const { user, authFetch } = useAuth();
  const { colors } = useTheme();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError("");
    setOk("");
    setFields({});
    if (next !== confirm) {
      setFields({ confirm: "Passwords do not match" });
      return;
    }
    setSubmitting(true);
    try {
      await authFetch((t) => authApi.changePassword(t, current, next));
      setOk("Password changed. Other sessions have been signed out.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.detail);
        setFields(e.errors ?? {});
      } else {
        setError("Something went wrong");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <GuardedScreen title="Settings">
      <Card>
        <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 8, fontFamily: FONT_BOLD }}>Account</Text>
        <Row label="Email" value={user?.email ?? "—"} />
        <Row label="Phone" value={user?.phone ?? "—"} />
        <Row label="Roles" value={user?.roles.join(", ") ?? "—"} />
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text, fontFamily: FONT_BOLD }}>Change password</Text>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {ok ? <Alert tone="success">{ok}</Alert> : null}
        <Field label="Current password" error={fields.currentPassword}>
          <Input secureTextEntry value={current} onChangeText={setCurrent} invalid={!!fields.currentPassword} />
        </Field>
        <Field label="New password" hint="At least 8 characters" error={fields.newPassword}>
          <Input secureTextEntry value={next} onChangeText={setNext} invalid={!!fields.newPassword} />
        </Field>
        <Field label="Confirm new password" error={fields.confirm}>
          <Input secureTextEntry value={confirm} onChangeText={setConfirm} invalid={!!fields.confirm} />
        </Field>
        <Button title="Update password" onPress={onSubmit} loading={submitting} />
      </Card>
    </GuardedScreen>
  );
}
