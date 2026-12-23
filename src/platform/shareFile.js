/**
 * Native (iOS/Android) file sharing via expo-file-system + expo-sharing.
 * Loaded lazily so the web bundle never depends on these paths.
 */

async function writeToCache(file) {
  const { File, Paths } = await import("expo-file-system");
  const name = (file && file.name) || "tea-time";
  const target = new File(Paths.cache, name);
  try {
    target.create({ overwrite: true });
  } catch {
    /* may already exist */
  }
  if (file instanceof Uint8Array) {
    target.write(file);
  } else if (file && typeof file.arrayBuffer === "function") {
    target.write(new Uint8Array(await file.arrayBuffer()));
  } else if (file && file.bytes instanceof Uint8Array) {
    target.write(file.bytes);
  } else if (typeof file === "string") {
    target.write(file);
  } else {
    throw new Error("Unsupported file type.");
  }
  return target.uri;
}

function mimeFor(file) {
  if (file && file.type) return file.type;
  const n = String((file && file.name) || "");
  if (n.endsWith(".pdf")) return "application/pdf";
  if (n.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

export function canShareFiles() {
  return true;
}

export async function downloadFile(file) {
  return shareFile({ file });
}

export async function shareFile({ file, title } = {}) {
  try {
    const Sharing = await import("expo-sharing");
    const uri = await writeToCache(file);
    if (await Sharing.isAvailableAsync()) {
      const mimeType = mimeFor(file);
      await Sharing.shareAsync(uri, {
        mimeType,
        dialogTitle: title || "Share",
        UTI: mimeType === "application/pdf" ? "com.adobe.pdf" : mimeType === "image/png" ? "public.png" : undefined,
      });
      return { ok: true, method: "native" };
    }
    return { ok: true, method: "saved", uri };
  } catch (e) {
    return { ok: false, method: "error", error: e?.message || "Sharing files isn't available on this device." };
  }
}
