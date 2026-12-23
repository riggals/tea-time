> **Implementation status (v1, 2026-12-23):** Option C end-to-end encrypted sync is now **implemented** in `src/sync/` with Postgres schema, strict RLS, and `SECURITY DEFINER` RPCs in `supabase/schema.sql`. Unlike the early draft diagram below, **vow text is also encrypted** (never stored in plaintext) and spaces support all four relationship types (`partner`, `family`, `friend`, `coparent`). See **supabase/SETUP-SYNC.md** to connect a free Supabase project. Solo prep notes are strictly excluded from sync.

---

# Multi-device sync — the decision, and how to build it

## What you're actually trading

Right now TEA Time's privacy story is one sentence: *nothing leaves your phone.* That is not a small thing for an app where people write down the hurt they haven't put down and the thing they've never asked for. It's also the reason the App Store privacy label reads **Data Not Collected**, the privacy policy fits on one page, and there's no login, no password reset, no support burden, and no monthly bill.

Sync costs all of that. Once conversations live on a server, you become the custodian of some of the most sensitive text people write about each other. That's a real responsibility, not a paperwork problem. But the need is legitimate — a promise you can't look up is a promise that quietly disappears.

The good news: you can have sync and keep most of the privacy claim, if you encrypt before the data leaves the device.

---

## One product decision to make first

Sync and the session ritual are different things.

The app is designed around **one phone passed back and forth** — that's what makes the mirroring screen work, because handing over the device *is* the handoff. Sync shouldn't try to turn a session into two people typing on two phones at once. That would break the ritual and open a pile of edge cases (who's speaking? what if both type?).

**Recommendation: sessions stay single-device. The record syncs.**

So: you run TEA Time together on one phone, and afterwards either of you can open your own phone to reread what was said, check off a promise, or look at patterns. That's exactly the need you described — checking in on what was discussed — and it's a fraction of the complexity of real-time collaboration.

---

## The three ways to build it

### Option A — iCloud (CloudKit)
Apple hosts it, inside the user's own iCloud account. No login screen, no password, no bill.

- **Good:** strongest privacy posture; no accounts to manage; free
- **Bad:** iOS/macOS only, which kills the Android plan; sharing between two different Apple IDs requires CKShare, which is fiddly; Expo needs a config plugin or a dev build to reach CloudKit at all
- **Verdict:** attractive if you're certain you'll stay iOS-only. You said you'd like Google Play eventually, so this likely rules itself out.

### Option B — Supabase (or Firebase) with accounts
A hosted Postgres with authentication and row-level security.

- **Good:** cross-platform, well-trodden, generous free tier that covers thousands of couples, good Expo support
- **Bad:** you now hold the data; privacy label changes; Apple requires in-app account deletion; you own breach risk
- **Verdict:** the practical choice.

### Option C — Supabase, with the conversation text encrypted on-device
Same as B, but the app encrypts the session body before upload. The server stores ciphertext plus a date and a couple ID.

- **Good:** sync that works everywhere, and you can still honestly say you cannot read anyone's conversations
- **Bad:** if both partners lose the pairing key, that data is unrecoverable — by anyone, including you. This must be stated plainly at setup.
- **Verdict:** **this is what I'd build.** It's maybe three extra days over Option B and it keeps the thing that makes this app trustworthy.

---

## Recommended architecture (Option C)

### Data model

```
couples      id, join_code, created_at
members      user_id -> couples.id, display_name
sessions     id, couple_id, occurred_at, minutes, payload (encrypted blob)
vows         id, couple_id, session_id, who, text, done, updated_at
```

Only `vows.done` and the timestamps stay in plaintext — enough to drive the promises list and the streak without exposing content. Everything a person actually wrote lives inside `payload`.

Row-level security: a row is readable only if `couple_id` matches a couple the requesting user belongs to. Enforce this in Postgres policies, not in app code.

### Pairing

1. Partner one signs up (email + password) and gets a six-character join code.
2. Partner two signs up and enters the code.
3. The app derives an encryption key from a passphrase the couple chooses together, stored in `expo-secure-store` on each device (iOS Keychain / Android Keystore).
4. Both devices now hold the same key. The server never sees it.

A six-character code is short enough to read aloud across a kitchen table, which is where this will actually happen.

### Local-first, always

Keep AsyncStorage as the source of truth for the running session. Write locally first, sync in the background, reconcile on open. **A conversation ritual must never fail because the wifi is down** — that's the one bug that would make someone stop using this.

Conflicts are rare here (two people rarely edit the same past session), so last-write-wins on `updated_at` is sufficient. Don't build CRDTs for this.

### Stack additions

```
@supabase/supabase-js     auth + database
expo-secure-store         the encryption key
expo-crypto               key derivation
react-native-get-random-values   crypto polyfill
```

---

## What this changes about your App Store submission

These are the parts people miss until a rejection arrives:

- **In-app account deletion becomes mandatory.** Apple requires apps that let people create an account to let them delete it from inside the app — not via email, not via a website form. Your existing "Delete all my data" button needs to also delete the server-side account.
- **The privacy label changes.** You'd declare email address linked to identity, and likely "Other User Content." You can no longer claim Data Not Collected.
- **The privacy policy needs a rewrite.** Who hosts the data, in what country, how long it's kept, how to delete it, and what happens to shared data when one partner deletes their account. That last one is genuinely tricky — decide it deliberately.
- **Sign in with Apple** is required if you offer third-party logins like Google. Email and password alone doesn't trigger it, so email-only keeps this simple.
- **Add a demo account** to App Store Connect. Reviewers must be able to get past the login screen, and "no sign-in required" no longer applies.

Verify the current wording of these against Apple's App Review Guidelines before you submit — they do get revised.

---

## The v1 gap, and how it's covered

The honest problem with a local-only v1: the record lives on whichever phone you used, so only one of you can reread it the next day. That asymmetry is worse than it sounds, because the partner who doesn't own the phone is also the one who can't check what they promised.

**What's now built in:** every saved session has a **Send this recap** button, and the open-promises list on the home screen has a **SEND** action. Both open the system share sheet, so the recap can go to a message thread, an email, or a notes app. Plain text, no app needed on the other end.

This isn't a lesser version of sync — for the specific job of *rereading it tomorrow*, it may be better. The message thread you already check twenty times a day beats an app you'd have to remember to open. It also means the recap lands somewhere you can both search months later.

What it does **not** do: check-offs stay on the host phone. If your partner marks a promise kept in their copy of the text, nothing updates. That's the honest limit, and it's the thing real sync fixes.

**One caution worth putting in your onboarding:** a recap sent through Messages or email leaves the device and lives in that service's storage. That's the user's choice to make, but the app shouldn't be quiet about it, given everything else it promises.

### If you want more than that without a backend

**Session handoff by file.** Export a session as a small `.json`, AirDrop it, and the partner's app imports it into their own local store. Both phones end up with a full copy, still no server. Roughly two to three days with `expo-sharing` and a document picker, plus a deep-link handler. Worth it if you expect people to want the sessions inside the app rather than in a text thread.

Mark imported sessions read-only. Two independently editable copies that silently disagree is worse than no sync at all.

---

## My actual recommendation on timing

**Ship v1 without sync.** Then build Option C as v1.1.

Reasons:

1. You're close to submitting. Sync is roughly two to three weeks of work plus a materially harder review, and it pushes launch out by a month or more.
2. A local-only v1 gets you real feedback on whether the ritual works. That's the risky part of this product — not the storage layer.
3. Migration later is easy. Local sessions upload on first pairing. Nobody loses anything.
4. It's a clean paid upgrade path if you ever want one. Sync is the most natural thing to charge for in an app like this.

The recap share described above is already in the build, so the v1 gap is covered well enough to launch on.

If you'd rather have sync at launch, that's a defensible call too — it's a genuine feature, and building it now avoids asking early users to migrate. Just go in knowing it's a month, not a weekend.
