import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, authApi } from "@/lib/api";
import { type ThemeColors } from "@/lib/theme";
import { Alert, Button, Field, Input, useThemedStyles } from "@/components/ui";

export default function ResetPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const styles = useThemedStyles(makeStyles);

  const [token, setToken] = useState(params.token ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    setFields({});
    if (password !== confirm) {
      setFields({ confirm: "Passwords do not match" });
      return;
    }
    setSubmitting(true);
    try {
      await authApi.confirmPasswordReset(token.trim(), password);
      setDone(true);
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
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Text style={styles.title}>New password</Text>

        {done ? (
          <>
            <Alert tone="success">
              Your password has been changed and all sessions were signed out. Sign in with your new
              password.
            </Alert>
            <Button title="Go to sign in" onPress={() => router.replace("/login")} />
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>Enter the token from your email and a new password</Text>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Field label="Reset token" error={fields.token}>
              <Input placeholder="Paste the token from your email" autoCapitalize="none" value={token} onChangeText={setToken} invalid={!!fields.token} />
            </Field>
            <Field label="New password" hint="At least 8 characters" error={fields.newPassword}>
              <Input placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} invalid={!!fields.newPassword} />
            </Field>
            <Field label="Confirm new password" error={fields.confirm}>
              <Input placeholder="••••••••" secureTextEntry value={confirm} onChangeText={setConfirm} invalid={!!fields.confirm} />
            </Field>
            <Button title="Update password" onPress={onSubmit} loading={submitting} />
          </>
        )}

        <Link href="/login" style={styles.link}>
          Back to sign in
        </Link>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    container: { flex: 1, justifyContent: "center", padding: 24, gap: 14 },
    title: { fontSize: 28, fontWeight: "800", textAlign: "center", color: c.brandText, fontFamily: "PlusJakartaBold" },
    subtitle: { textAlign: "center", color: c.muted, marginBottom: 4, fontFamily: "PlusJakarta" },
    link: { color: c.brandText, fontWeight: "600", textAlign: "center", marginTop: 4, fontFamily: "PlusJakartaBold" },
  });
