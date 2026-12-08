// Expo push registration. Best-effort and keyless: it asks for permission,
// obtains the device's Expo push token and registers it with the API. Every
// step is guarded - on a simulator, without permission, or before an EAS
// project is configured there is simply no token and nothing is sent, so the
// app runs unchanged until push is wired up for real.

import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { notificationsApi } from "./api";

// Show a banner while the app is foregrounded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: true,
  }),
});

type AuthFetch = <T>(fn: (accessToken: string) => Promise<T>) => Promise<T>;

export async function registerForPush(authFetch: AuthFetch): Promise<void> {
  try {
    if (!Device.isDevice) return; // push tokens are only issued to real devices

    const existing = await Notifications.getPermissionsAsync();
    let granted = existing.granted;
    if (!granted && existing.canAskAgain) {
      granted = (await Notifications.requestPermissionsAsync()).granted;
    }
    if (!granted) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    if (token) await authFetch((t) => notificationsApi.registerPushToken(t, token));
  } catch {
    // best-effort: push is non-critical and often unconfigured in the sandbox
  }
}
