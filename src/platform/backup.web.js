export async function exportJsonBackup(fileName, jsonString) {
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 500);
  return { ok: true, method: "download" };
}

export function pickJsonBackup() {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json,text/plain";
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      window.removeEventListener("focus", onFocus);
      input.remove();
    };
    const onFocus = () => {
      // If user cancels file chooser, change event won't fire.
      setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          resolve({ canceled: true });
        }
      }, 400);
    };

    input.addEventListener("change", async () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      if (!file) {
        cleanup();
        resolve({ canceled: true });
        return;
      }
      try {
        const text = await file.text();
        cleanup();
        resolve({ canceled: false, text, name: file.name || "backup.json" });
      } catch (e) {
        cleanup();
        reject(e);
      }
    });

    window.addEventListener("focus", onFocus, { once: true });
    input.click();
  });
}
