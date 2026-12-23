export async function shareText({ message, title }) {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text: message });
      return { ok: true, method: "web-share" };
    } catch (e) {
      if (e && e.name === "AbortError") {
        return { ok: true, method: "cancelled" };
      }
      // Fall through to clipboard copy
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(message);
      return { ok: true, method: "clipboard" };
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = message;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) return { ok: true, method: "clipboard" };
  } catch {
    // ignore
  }
  return { ok: false, method: "error", error: "Sharing and clipboard copy are unavailable in this browser." };
}
