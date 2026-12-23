# Setup & SDK versions

## The rule

**Expo Go supports one SDK at a time.** This project is pinned to **SDK 54** (React Native 0.81.5, React 19.1.0). Never run `npx expo install expo@latest`.

## Install & Run

```bash
npm install
npx expo start --clear
```

## Verify health

```bash
npm test
npx expo install --check
```

## Key SDK 54 dependencies (all Expo Go compatible)

| package | version | purpose |
|---|---|---|
| expo | ~54.0.0 | Expo runtime |
| react | 19.1.0 | UI |
| react-native | 0.81.5 | Native runtime |
| @react-native-async-storage/async-storage | 2.2.0 | Local-first storage |
| react-native-safe-area-context | ~5.6.0 | Top/bottom safe areas |
| expo-status-bar | ~3.0.8 | Status bar styling |
| expo-crypto | ~15.0.9 | CSPRNG fallback |
| expo-secure-store | ~15.0.8 | Per-space E2EE key storage |
| expo-file-system | ~19.0.24 | JSON backup export/import |
| expo-sharing | ~14.0.8 | Share sheet for JSON backup |
| expo-document-picker | ~14.0.8 | Pick JSON backup file |
| expo-local-authentication | ~17.0.9 | Optional Face ID / passcode app lock |
| react-native-get-random-values | ~1.11.0 | Hermes `crypto.getRandomValues` polyfill |
| @supabase/supabase-js | ^2.121.0 | Optional Option C sync backend client |
| @noble/ciphers | ^2.5.0 | Pure-JS XChaCha20-Poly1305 AEAD |
| @noble/hashes | ^2.5.1 | Pure-JS PBKDF2-SHA256 & SHA-256 |

Note: `react-native-web` / `react-dom` are intentionally not installed since v1 targets native iPhone/Android via Expo Go.

## Windows gotchas

- Never write `package.json` with PowerShell `Set-Content -Encoding utf8` (adds BOM).
- Clean reset if `node_modules` breaks: remove `node_modules`, `package-lock.json`, `.expo`, then run `npm install`.
