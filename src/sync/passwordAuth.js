/**
 * Pure helpers for account password confirmation and Supabase password recovery.
 * No network, no React, no secrets — safe to unit test in Node.
 *
 * NOTE: the account LOGIN password is separate from the end-to-end encryption
 * PASSPHRASE used for a shared space. Nothing here touches the passphrase.
 */

export const MIN_PASSWORD_LENGTH = 6; // matches existing sign-up validation
export const DEFAULT_AUTH_REDIRECT = "https://riggals.github.io/tea-time/";

export const MSG_TOO_SHORT = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
export const MSG_CONFIRM_EMPTY = "Please re-enter your password to confirm it.";
export const MSG_MISMATCH = "Passwords don't match.";
export const MSG_EMAIL_REQUIRED = "Enter the email address for your account.";
export const MSG_RESET_SENT =
  "If an account exists for that email, we sent a password reset link. Open it on this device to choose a new password.";
export const MSG_PASSWORD_UPDATED = "Your password has been updated.";
export const MSG_LINK_EXPIRED =
  "This password reset link is invalid or has expired. Reset links only work once and for a limited time. Request a new one below.";
export const MSG_LINK_OTHER_DEVICE =
  "This password reset link couldn't be opened on this device. Request a new reset link below and open it on the same device and browser where you asked for it.";
export const PASSPHRASE_NOTE =
  "This changes your account login password only. It does not change your separate encryption passphrase for synced sessions. If you forgot that passphrase, enter it from your partner's phone or another signed-in device.";

/**
 * Validate a password plus its confirmation (sign-up or new-password reset).
 * Returns { ok, field, error }.
 */
export function validateNewPassword(password, confirm, { minLength = MIN_PASSWORD_LENGTH } = {}) {
  const pw = typeof password === "string" ? password : "";
  const cf = typeof confirm === "string" ? confirm : "";
  if (pw.length < minLength) return { ok: false, field: "password", error: MSG_TOO_SHORT };
  if (!cf) return { ok: false, field: "confirm", error: MSG_CONFIRM_EMPTY };
  if (pw !== cf) return { ok: false, field: "confirm", error: MSG_MISMATCH };
  return { ok: true, field: null, error: null };
}

/**
 * Live (while typing) confirm feedback: only complains once the user has typed
 * something in the confirm box and it differs.
 */
export function liveConfirmError(password, confirm) {
  if (!confirm) return null;
  return password === confirm ? null : MSG_MISMATCH;
}

/** Validate the Create account form: email + password + confirm. */
export function validateSignUp({ email, password, confirm }) {
  if (!String(email || "").trim()) {
    return { ok: false, field: "email", error: "Enter a valid email and a password of at least 6 characters." };
  }
  const pw = typeof password === "string" ? password : "";
  if (pw.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, field: "password", error: "Enter a valid email and a password of at least 6 characters." };
  }
  return validateNewPassword(pw, confirm);
}

/** Validate the reset-request email (basic shape check only). */
export function validateResetEmail(email) {
  const e = String(email || "").trim();
  if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
    return { ok: false, email: e, error: MSG_EMAIL_REQUIRED };
  }
  return { ok: true, email: e, error: null };
}

/**
 * The redirect URL for reset emails. Must match the Supabase allowlisted
 * Site URL exactly: https://riggals.github.io/tea-time/
 * Uses origin + pathname (query/hash dropped), ensures a trailing slash, and
 * strips a trailing index.html. Falls back to the live URL on native.
 */
export function getAuthRedirectTo(loc) {
  const l = loc === undefined ? (typeof window !== "undefined" ? window.location : null) : loc;
  if (!l || !l.origin || !l.pathname || !/^https?:$/.test(String(l.protocol || "https:"))) {
    return DEFAULT_AUTH_REDIRECT;
  }
  let path = String(l.pathname).replace(/index\.html$/i, "");
  if (!path.endsWith("/")) path += "/";
  return `${l.origin}${path}`;
}

function parseParams(str) {
  const out = {};
  if (!str) return out;
  const s = str.replace(/^[?#]/, "");
  for (const part of s.split("&")) {
    if (!part) continue;
    const i = part.indexOf("=");
    const k = decodeURIComponent((i === -1 ? part : part.slice(0, i)).replace(/\+/g, " "));
    const v = i === -1 ? "" : decodeURIComponent(part.slice(i + 1).replace(/\+/g, " "));
    if (!(k in out)) out[k] = v;
  }
  return out;
}

/**
 * Inspect a URL (href string) for Supabase auth callback data.
 * Returns one of:
 *   { kind: "none" }
 *   { kind: "error", code, error, description, message }   (expired/invalid link)
 *   { kind: "recovery", accessToken, refreshToken }          (implicit #...type=recovery)
 *   { kind: "code", code }                                   (PKCE ?code=...)
 */
export function parseAuthCallbackUrl(href) {
  if (!href || typeof href !== "string") return { kind: "none" };
  let search = "";
  let hash = "";
  try {
    const u = new URL(href, DEFAULT_AUTH_REDIRECT);
    search = u.search || "";
    hash = u.hash || "";
  } catch {
    const h = href.indexOf("#");
    hash = h === -1 ? "" : href.slice(h);
    const q = href.indexOf("?");
    search = q === -1 ? "" : href.slice(q, h === -1 || h < q ? undefined : h);
  }
  const qp = parseParams(search);
  const hp = parseParams(hash);
  const get = (k) => (hp[k] !== undefined ? hp[k] : qp[k]);

  const error = get("error");
  const code = get("error_code");
  const description = get("error_description");
  if (error || code || description) {
    return {
      kind: "error",
      error: error || null,
      code: code || null,
      description: description || null,
      message: MSG_LINK_EXPIRED,
    };
  }

  if (get("type") === "recovery" && hp.access_token && hp.refresh_token) {
    return { kind: "recovery", accessToken: hp.access_token, refreshToken: hp.refresh_token };
  }

  if (qp.code) return { kind: "code", code: qp.code };

  return { kind: "none" };
}

const AUTH_QUERY_KEYS = ["code", "error", "error_code", "error_description", "type", "sb_flow_id"];
const AUTH_HASH_KEYS = [
  "access_token",
  "refresh_token",
  "expires_in",
  "expires_at",
  "token_type",
  "type",
  "provider_token",
  "provider_refresh_token",
  "error",
  "error_code",
  "error_description",
];

/**
 * Return the same URL with Supabase auth callback params removed, so a refresh
 * doesn't re-trigger recovery. Unrelated query/hash content is preserved.
 */
export function stripAuthParamsFromUrl(href) {
  try {
    const u = new URL(href, DEFAULT_AUTH_REDIRECT);
    for (const k of AUTH_QUERY_KEYS) u.searchParams.delete(k);
    if (u.hash && u.hash.length > 1) {
      const hp = parseParams(u.hash);
      if (AUTH_HASH_KEYS.some((k) => k in hp)) {
        const kept = new URLSearchParams();
        for (const [k, v] of Object.entries(hp)) if (!AUTH_HASH_KEYS.includes(k)) kept.set(k, v);
        const rest = kept.toString();
        u.hash = rest ? `#${rest}` : "";
      }
    }
    return u.pathname + u.search + u.hash;
  } catch {
    return href;
  }
}

/** Friendly message for reset-email request failures (never reveals account existence). */
export function describeResetRequestError(err) {
  const status = err?.status;
  const msg = String(err?.message || err || "");
  if (status === 429 || /rate limit|too many/i.test(msg)) {
    return "Too many reset emails were requested. Please wait a few minutes and try again.";
  }
  if (/network|fetch|offline|timeout/i.test(msg) || err?.name === "AuthRetryableFetchError") {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  return "We couldn't send a reset link right now. Please try again in a few minutes.";
}

/** Friendly message for failures while saving the new password. */
export function describeUpdatePasswordError(err) {
  const msg = String(err?.message || err || "");
  if (/different from the old|same.*password/i.test(msg)) {
    return "Your new password must be different from your current password.";
  }
  if (/session|jwt|token|expired|not authenticated/i.test(msg) || err?.status === 401 || err?.status === 403) {
    return MSG_LINK_EXPIRED;
  }
  if (/network|fetch|offline|timeout/i.test(msg)) {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  if (/at least|weak|characters/i.test(msg)) return msg;
  return "We couldn't update your password. Please try again.";
}

/**
 * Turn a parsed callback (parseAuthCallbackUrl) into a recovery UI state.
 * "auth" is the Supabase auth client (or a mock). Returns:
 *   { status: "ready" } | { status: "error", message } | { status: "signed_in" } | null
 * Never throws.
 */
export async function resolveRecoveryCallback(parsed, auth) {
  if (!parsed || parsed.kind === "none") return null;
  if (parsed.kind === "error") return { status: "error", message: parsed.message || MSG_LINK_EXPIRED };
  if (!auth) return null;
  try {
    if (parsed.kind === "recovery") {
      const { error } = await auth.setSession({
        access_token: parsed.accessToken,
        refresh_token: parsed.refreshToken,
      });
      if (error) return { status: "error", message: MSG_LINK_EXPIRED };
      return { status: "ready" };
    }
    if (parsed.kind === "code") {
      const { data, error } = await auth.exchangeCodeForSession(parsed.code);
      if (error) {
        const m = String(error.message || "");
        return {
          status: "error",
          message: /verifier|code challenge/i.test(m) ? MSG_LINK_OTHER_DEVICE : MSG_LINK_EXPIRED,
        };
      }
      // PKCE email-confirmation codes also arrive as ?code=; only recovery opens the reset card.
      if (data?.redirectType === "recovery") return { status: "ready" };
      return { status: "signed_in" };
    }
  } catch (e) {
    return { status: "error", message: MSG_LINK_EXPIRED };
  }
  return null;
}
