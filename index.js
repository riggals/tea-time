import "react-native-get-random-values";
import * as Crypto from "expo-crypto";
import { registerRootComponent } from "expo";
import { configureRandomBytes } from "./src/ids";
import App from "./App";

// Ensure CSPRNG is always available for IDs, nonces, salts, and join codes.
configureRandomBytes((n) => Crypto.getRandomBytes(n));

registerRootComponent(App);
