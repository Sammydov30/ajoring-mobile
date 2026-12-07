import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError, authApi } from "@/lib/api";
import { type ThemeColors } from "@/lib/theme";
import { Alert, Button, Field, Input, useThemedStyles } from "@/components/ui";

export default function ForgotPassword() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await authApi.requestPasswordReset(email.trim());
      setSent(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Text style={styles.title}>Reset password</Text>
        <Text style={styles.subtitle}>We&apos;ll email you a reset code/link</Text>

        {sent ? (
          <>
            <Alert tone="success">
              If an account exists for {email.trim()}, a reset link is on its way. Open it, then enter the
              token on the next screen.
            </Alert>
            <Button title="I have a reset token" onPress={() => router.replace("/reset-password")} />
          </>
        ) : (
          <>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Field label="Email">
              <Input
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </Field>
            <Button title="Send reset link" onPress={onSubmit} loading={submitting} />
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
