import * as LocalAuthentication from "expo-local-authentication";

export async function getAppLockCapability() {
  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync().catch(() => false),
    LocalAuthentication.isEnrolledAsync().catch(() => false),
  ]);
  return { supported: true, available: !!(hasHardware && isEnrolled) };
}

export async function authenticateAppLock(promptMessage = "Unlock TEA Time") {
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: "Cancel",
    });
    return { success: !!res.success };
  } catch (e) {
    return { success: false, error: e?.message || "Could not verify identity." };
  }
}
