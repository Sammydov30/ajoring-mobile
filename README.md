# AjoRing Mobile

The member mobile app for AjoRing. Expo (React Native) · Expo Router · TypeScript.
Its own git repository, deployed independently; it talks to the AjoRing API.
Feature parity with the web app is the goal.

> **Requires Node 20+ on your machine.** Unlike the backend/web/admin, the Expo dev
> workflow cannot run in Docker (it drives a simulator/device and serves the Metro
> bundler to it). This project was hand-scaffolded; the one remaining step needs Node 20.

## First-time setup (on Node 20)

```bash
cd mobile
npm install
npx expo install   # reconciles native dependency versions to the Expo SDK
cp .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` in `.env` to reach the backend from your target
(see the comments in `.env.example` - simulator vs emulator vs physical device).

## Run it

Start the backend first (`../backend`: `docker compose up --build`), then:

```bash
npx expo start      # press i (iOS sim), a (Android emul), or scan the QR in Expo Go
```

## Coming from Flutter?

| Flutter | React Native / Expo |
|---|---|
| Dart | TypeScript |
| Widgets | Components |
| `pubspec.yaml` / pub.dev | `package.json` / npm |
| Flutter SDK | Node + Expo |
| Hot reload | Fast Refresh |
| Navigator / go_router | Expo Router (file-based: `app/` folder) |
| secure storage | expo-secure-store (used here for tokens) |

## What's here

- `app/` - Expo Router screens: `index` (auth gate), `login`, `dashboard`
- `src/lib/api.ts` - typed API client (same contract as web/admin)
- `src/lib/auth.tsx` - auth state; tokens in the device secure store (Keychain/Keystore)

## Notes

- A UI kit (e.g. NativeWind = Tailwind for RN) can be added later; screens use plain
  `StyleSheet` for now to keep the first scaffold dependency-light.
- The typed client is duplicated across clients for now; it will be replaced by a generated
  client from the API's `openapi.json`.
- Commits and PRs carry no co-author / generated-by trailers.
