// Google sign-in for the mobile app via expo-auth-session. Renders nothing
// unless the backend reports Google sign-in enabled (so it's inert in the
// sandbox until a client id is configured). On success it exchanges the Google
// ID token for our session through the auth context.
//
// Note: the client id is fetched from the backend. For a real build the user
// supplies a Google OAuth client id (and, if they target native builds, the
// iOS/Android client ids); here a single id is wired for the AuthSession flow.

import { useEffect, useState } from "react";
import { View } from "react-native";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { ApiError, authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Alert, Button } from "@/components/ui";

WebBrowser.maybeCompleteAuthSession();

export function GoogleButton({ onSuccess }: { onSuccess: () => void }) {
  const { googleLogin } = useAuth();
  const [clientId, setClientId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: clientId ?? "",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const config = await authApi.googleConfig();
        if (active && config.enabled && config.clientId) setClientId(config.clientId);
      } catch {
        /* leave hidden if config can't be read */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (response?.type !== "success") return;
    const idToken = response.params?.id_token;
    if (!idToken) return;
    void (async () => {
      try {
        await googleLogin(idToken);
        onSuccess();
      } catch (e) {
        setError(e instanceof ApiError ? e.detail : "Google sign-in failed");
      }
    })();
  }, [response, googleLogin, onSuccess]);

  if (!clientId) return null;

  return (
    <View style={{ gap: 10 }}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button
        title="Continue with Google"
        variant="secondary"
        disabled={!request}
        onPress={() => void promptAsync()}
      />
    </View>
  );
}
