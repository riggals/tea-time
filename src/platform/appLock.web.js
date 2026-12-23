export async function getAppLockCapability() {
  return { supported: false, available: false };
}

export async function authenticateAppLock() {
  return { success: false, error: "App Lock requires the native iPhone app." };
}
