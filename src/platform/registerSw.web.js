export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  const isSecure = window.location.protocol === "https:" || isLocal;
  if (!isSecure) return;

  const register = () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./" })
      .catch(() => {
        // Silent — app works normally even if SW cannot register (e.g., dev server without sw.js).
      });
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
