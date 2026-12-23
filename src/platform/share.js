import { Share } from "react-native";

export async function shareText({ message, title }) {
  try {
    await Share.share({ message, title });
    return { ok: true, method: "native" };
  } catch (e) {
    return { ok: false, method: "error", error: e?.message || "Could not open share sheet." };
  }
}
