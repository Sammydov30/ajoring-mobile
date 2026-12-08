import { Link, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { type ThemeColors } from "@/lib/theme";
import { Alert, Button, Field, Input, PasswordInput, useThemedStyles } from "@/components/ui";
import { BrandMark } from "@/components/BrandMark";
import { GoogleButton } from "@/components/GoogleButton";

export default function Login() {
  const router = useRouter();
  const { login, register } = useAuth();
  const styles = useThemedStyles(makeStyles);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    setFields({});
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, phone.trim());
      }
      router.replace("/dashboard");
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
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={{ alignItems: "center", marginBottom: 8 }}>
          <BrandMark />
        </View>
        <Text style={styles.subtitle}>
          {mode === "login" ? "Sign in to your account" : "Create a member account"}
        </Text>

        {error ? <Alert tone="error">{error}</Alert> : null}

        <Field label="Email" error={fields.email}>
          <Input
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            invalid={!!fields.email}
          />
        </Field>

        {mode === "register" ? (
          <Field label="Phone" hint="Optional - used for SMS alerts" error={fields.phone}>
            <Input
              placeholder="+2348012345678"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              invalid={!!fields.phone}
            />
          </Field>
        ) : null}

        <Field label="Password" error={fields.password}>
          <PasswordInput placeholder="••••••••" value={password} onChangeText={setPassword} invalid={!!fields.password} />
        </Field>

        {mode === "login" ? (
          <Link href="/forgot-password" style={styles.forgot}>
            Forgot password?
          </Link>
        ) : null}

        <Button title={mode === "login" ? "Sign in" : "Create account"} onPress={onSubmit} loading={submitting} />

        <GoogleButton onSuccess={() => router.replace("/dashboard")} />

        <Pressable onPress={() => { setMode(mode === "login" ? "register" : "login"); setError(null); setFields({}); }}>
          <Text style={styles.toggle}>
            {mode === "login" ? "New to AjoRing? Create an account" : "Already have an account? Sign in"}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    container: { flex: 1, justifyContent: "center", padding: 24, gap: 14 },
    subtitle: { textAlign: "center", color: c.muted, marginBottom: 4, fontFamily: "PlusJakarta" },
    forgot: { color: c.brandText, fontWeight: "600", textAlign: "right", fontFamily: "PlusJakartaBold" },
    toggle: { textAlign: "center", color: c.brandText, marginTop: 4, fontWeight: "600", fontFamily: "PlusJakartaBold" },
  });
