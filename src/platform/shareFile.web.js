/**
 * Share or download a generated File (PDF / PNG) in the browser.
 *
 * iOS Safari only allows navigator.share() while the user activation from the
 * tap is still fresh, so callers must pre-build the File and call shareFile()
 * directly from the button handler without awaiting heavy work first.
 */

export function canShareFiles(file) {
  try {
    return (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      !!file &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

export function downloadFile(file) {
  try {
    if (!file || typeof document === "undefined") {
      return { ok: false, method: "error", error: "Nothing to download." };
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name || "tea-time";
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
    return { ok: true, method: "download" };
  } catch (e) {
    return { ok: false, method: "error", error: e?.message || "Download failed." };
  }
}

export function shareFile({ file, title } = {}) {
  if (!file) return Promise.resolve({ ok: false, method: "error", error: "Nothing to share yet." });
  if (canShareFiles(file)) {
    let p;
    try {
      p = navigator.share({ files: [file], title });
    } catch (e) {
      p = Promise.reject(e);
    }
    return Promise.resolve(p).then(
      () => ({ ok: true, method: "web-share" }),
      (e) => {
        if (e && e.name === "AbortError") return { ok: true, method: "cancelled" };
        // NotAllowedError or similar: fall back to a download.
        return downloadFile(file);
      }
    );
  }
  return Promise.resolve(downloadFile(file));
}
