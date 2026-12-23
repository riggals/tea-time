import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  MIN_PASSWORD_LENGTH,
  DEFAULT_AUTH_REDIRECT,
  MSG_MISMATCH,
  MSG_CONFIRM_EMPTY,
  MSG_TOO_SHORT,
  MSG_LINK_EXPIRED,
  MSG_LINK_OTHER_DEVICE,
  validateNewPassword,
  validateSignUp,
  liveConfirmError,
  validateResetEmail,
  getAuthRedirectTo,
  parseAuthCallbackUrl,
  stripAuthParamsFromUrl,
  resolveRecoveryCallback,
  describeResetRequestError,
  describeUpdatePasswordError,
} from "../src/sync/passwordAuth.js";

test("password rules keep the existing 6-character minimum", () => {
  assert.equal(MIN_PASSWORD_LENGTH, 6);
});

test("validateNewPassword: matching passwords pass", () => {
  assert.deepEqual(validateNewPassword("secret1", "secret1"), { ok: true, field: null, error: null });
});

test("validateNewPassword: mismatch is rejected", () => {
  const r = validateNewPassword("secret1", "secret2");
  assert.equal(r.ok, false);
  assert.equal(r.field, "confirm");
  assert.equal(r.error, MSG_MISMATCH);
  assert.equal(MSG_MISMATCH, "Passwords don't match.");
});

test("validateNewPassword: empty confirm is rejected", () => {
  const r = validateNewPassword("secret1", "");
  assert.equal(r.ok, false);
  assert.equal(r.error, MSG_CONFIRM_EMPTY);
  assert.equal(validateNewPassword("secret1", undefined).ok, false);
});

test("validateNewPassword: too short is rejected before confirm checks", () => {
  const r = validateNewPassword("abc", "abc");
  assert.equal(r.ok, false);
  assert.equal(r.field, "password");
  assert.equal(r.error, MSG_TOO_SHORT);
});

test("validateNewPassword: passwords are compared exactly (no trimming)", () => {
  assert.equal(validateNewPassword("secret1", "secret1 ").ok, false);
});

test("validateSignUp: requires email, length, and matching confirmation", () => {
  assert.equal(validateSignUp({ email: "", password: "secret1", confirm: "secret1" }).field, "email");
  assert.equal(validateSignUp({ email: "a@b.co", password: "123", confirm: "123" }).field, "password");
  assert.equal(validateSignUp({ email: "a@b.co", password: "secret1", confirm: "" }).error, MSG_CONFIRM_EMPTY);
  assert.equal(validateSignUp({ email: "a@b.co", password: "secret1", confirm: "secretX" }).error, MSG_MISMATCH);
  assert.equal(validateSignUp({ email: " a@b.co ", password: "secret1", confirm: "secret1" }).ok, true);
});

test("liveConfirmError only complains once confirm has content", () => {
  assert.equal(liveConfirmError("secret1", ""), null);
  assert.equal(liveConfirmError("secret1", "secret1"), null);
  assert.equal(liveConfirmError("secret1", "secre"), MSG_MISMATCH);
});

test("validateResetEmail", () => {
  assert.equal(validateResetEmail("  person@example.com ").email, "person@example.com");
  assert.equal(validateResetEmail("person@example.com").ok, true);
  assert.equal(validateResetEmail("").ok, false);
  assert.equal(validateResetEmail("not-an-email").ok, false);
});

test("getAuthRedirectTo matches the allowlisted live URL exactly", () => {
  assert.equal(
    getAuthRedirectTo({ origin: "https://riggals.github.io", pathname: "/tea-time/", protocol: "https:" }),
    "https://riggals.github.io/tea-time/"
  );
  assert.equal(
    getAuthRedirectTo({ origin: "https://riggals.github.io", pathname: "/tea-time", protocol: "https:" }),
    "https://riggals.github.io/tea-time/"
  );
  assert.equal(
    getAuthRedirectTo({ origin: "https://riggals.github.io", pathname: "/tea-time/index.html", protocol: "https:" }),
    "https://riggals.github.io/tea-time/"
  );
  assert.equal(getAuthRedirectTo(null), DEFAULT_AUTH_REDIRECT);
  assert.equal(getAuthRedirectTo({}), DEFAULT_AUTH_REDIRECT);
});

test("parseAuthCallbackUrl: implicit recovery hash", () => {
  const r = parseAuthCallbackUrl(
    "https://riggals.github.io/tea-time/#access_token=AAA&expires_in=3600&refresh_token=RRR&token_type=bearer&type=recovery"
  );
  assert.deepEqual(r, { kind: "recovery", accessToken: "AAA", refreshToken: "RRR" });
});

test("parseAuthCallbackUrl: PKCE code query", () => {
  assert.deepEqual(parseAuthCallbackUrl("https://riggals.github.io/tea-time/?code=abc-123"), {
    kind: "code",
    code: "abc-123",
  });
});

test("parseAuthCallbackUrl: expired / invalid link errors in hash or query", () => {
  const a = parseAuthCallbackUrl(
    "https://riggals.github.io/tea-time/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"
  );
  assert.equal(a.kind, "error");
  assert.equal(a.code, "otp_expired");
  assert.equal(a.description, "Email link is invalid or has expired");
  assert.equal(a.message, MSG_LINK_EXPIRED);
  const b = parseAuthCallbackUrl("https://riggals.github.io/tea-time/?error=server_error&error_code=otp_expired");
  assert.equal(b.kind, "error");
});

test("parseAuthCallbackUrl: ordinary URLs and non-recovery hashes are ignored", () => {
  assert.deepEqual(parseAuthCallbackUrl("https://riggals.github.io/tea-time/"), { kind: "none" });
  assert.deepEqual(parseAuthCallbackUrl("https://riggals.github.io/tea-time/#section"), { kind: "none" });
  assert.deepEqual(
    parseAuthCallbackUrl("https://riggals.github.io/tea-time/#access_token=AAA&refresh_token=RRR&type=signup"),
    { kind: "none" }
  );
  assert.deepEqual(parseAuthCallbackUrl(""), { kind: "none" });
  assert.deepEqual(parseAuthCallbackUrl(null), { kind: "none" });
});

test("stripAuthParamsFromUrl removes recovery params and keeps the rest", () => {
  assert.equal(
    stripAuthParamsFromUrl("https://riggals.github.io/tea-time/?code=abc"),
    "/tea-time/"
  );
  assert.equal(
    stripAuthParamsFromUrl(
      "https://riggals.github.io/tea-time/#access_token=AAA&expires_in=3600&refresh_token=RRR&token_type=bearer&type=recovery"
    ),
    "/tea-time/"
  );
  assert.equal(
    stripAuthParamsFromUrl("https://riggals.github.io/tea-time/?error=access_denied&error_code=otp_expired"),
    "/tea-time/"
  );
  assert.equal(stripAuthParamsFromUrl("https://riggals.github.io/tea-time/?utm=1&code=abc#keep"), "/tea-time/?utm=1#keep");
  assert.equal(stripAuthParamsFromUrl("https://riggals.github.io/tea-time/#section"), "/tea-time/#section");
});

test("resolveRecoveryCallback: implicit recovery sets the session", async () => {
  const calls = [];
  const auth = {
    setSession: async (s) => {
      calls.push(s);
      return { data: {}, error: null };
    },
  };
  const res = await resolveRecoveryCallback({ kind: "recovery", accessToken: "A", refreshToken: "R" }, auth);
  assert.deepEqual(res, { status: "ready" });
  assert.deepEqual(calls, [{ access_token: "A", refresh_token: "R" }]);
});

test("resolveRecoveryCallback: invalid implicit tokens show the expired message", async () => {
  const auth = { setSession: async () => ({ data: {}, error: { message: "invalid" } }) };
  const res = await resolveRecoveryCallback({ kind: "recovery", accessToken: "A", refreshToken: "R" }, auth);
  assert.deepEqual(res, { status: "error", message: MSG_LINK_EXPIRED });
});

test("resolveRecoveryCallback: PKCE recovery code opens reset; confirmation code does not", async () => {
  const rec = { exchangeCodeForSession: async () => ({ data: { redirectType: "recovery" }, error: null }) };
  assert.deepEqual(await resolveRecoveryCallback({ kind: "code", code: "c" }, rec), { status: "ready" });
  const signup = { exchangeCodeForSession: async () => ({ data: { redirectType: "signup" }, error: null }) };
  assert.deepEqual(await resolveRecoveryCallback({ kind: "code", code: "c" }, signup), { status: "signed_in" });
});

test("resolveRecoveryCallback: PKCE failures distinguish missing verifier (other device)", async () => {
  const other = {
    exchangeCodeForSession: async () => ({ data: {}, error: { message: "PKCE code verifier not found in storage." } }),
  };
  assert.deepEqual(await resolveRecoveryCallback({ kind: "code", code: "c" }, other), {
    status: "error",
    message: MSG_LINK_OTHER_DEVICE,
  });
  const expired = { exchangeCodeForSession: async () => ({ data: {}, error: { message: "invalid flow state" } }) };
  assert.deepEqual(await resolveRecoveryCallback({ kind: "code", code: "c" }, expired), {
    status: "error",
    message: MSG_LINK_EXPIRED,
  });
  const throws = {
    exchangeCodeForSession: async () => {
      throw new Error("boom");
    },
  };
  assert.equal((await resolveRecoveryCallback({ kind: "code", code: "c" }, throws)).status, "error");
});

test("resolveRecoveryCallback: error links and no-ops", async () => {
  assert.deepEqual(await resolveRecoveryCallback({ kind: "error", message: MSG_LINK_EXPIRED }, null), {
    status: "error",
    message: MSG_LINK_EXPIRED,
  });
  assert.equal(await resolveRecoveryCallback({ kind: "none" }, {}), null);
  assert.equal(await resolveRecoveryCallback({ kind: "recovery", accessToken: "a", refreshToken: "b" }, null), null);
});

test("friendly error descriptions never reveal whether an account exists", () => {
  assert.match(describeResetRequestError({ status: 429, message: "rate limit" }), /Too many/);
  assert.match(describeResetRequestError({ message: "Failed to fetch" }), /connection/);
  assert.match(describeResetRequestError({ message: "User not found" }), /couldn't send a reset link/);
  assert.match(describeUpdatePasswordError({ message: "Auth session missing!" }), /expired/);
  assert.match(
    describeUpdatePasswordError({ message: "New password should be different from the old password." }),
    /different/
  );
});

test("service worker serves navigations without dropping ?code= and never sees #hash", () => {
  const sw = fs.readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  // Navigations are fetched as-is and fall back to the cached shell; no redirect/rewrite of the URL.
  assert.ok(!/Response\.redirect|location\.replace|searchParams/.test(sw));
  assert.match(sw, /fetch\(req\)/);
});

test("primary start button reads exactly \"Start TEA Time\"", () => {
  const home = fs.readFileSync(new URL("../src/screens/Home.js", import.meta.url), "utf8");
  const why = fs.readFileSync(new URL("../src/screens/Why.js", import.meta.url), "utf8");
  assert.ok(home.includes(">Start TEA Time</Btn>"));
  assert.ok(why.includes(">Start TEA Time</Btn>"));
  assert.ok(!home.includes("Start a TEA time"));
  assert.ok(!why.includes("Start a TEA time"));
});
