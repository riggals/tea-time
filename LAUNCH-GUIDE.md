# Getting TEA Time onto the App Store

Written for someone who has never shipped an iOS app. You do **not** need a Mac — Expo's build service (EAS) compiles on their machines in the cloud.

Budget: **$99/year** (Apple Developer Program). Everything else here has a free tier that's enough for one app.
Realistic timeline: **2–4 hours of work**, then **1–3 days** waiting on Apple's review.

---

## Phase 0 — Accounts (do this first, one has a delay)

| What | Where | Notes |
|---|---|---|
| Apple ID with 2FA | appleid.apple.com | Use one you'll keep forever |
| Apple Developer Program | developer.apple.com/programs | **$99/yr. Approval takes a few hours to 2 days** — start it now |
| Expo account | expo.dev | Free |

If you're enrolling as a company rather than an individual, Apple needs a D-U-N-S number and that can add a week or two. As an individual it's fast, but your **legal name becomes the public seller name** on the store listing. Most solo developers accept this; if you want a company name shown, enroll as an organization.

---

## Phase 1 — Run it on your own phone (30 min)

Install [Node.js LTS](https://nodejs.org), then:

```bash
cd teatime
npm install
npx expo start
```

Install **Expo Go** from the App Store on your iPhone, and scan the QR code in your terminal. The app loads on your phone in a few seconds. Edit a file, save, watch it change live.

This is the loop you'll use for all the fine-tuning we do next.

If `npm install` complains about version mismatches, run `npx expo install --fix`.

---

## Phase 2 — Claim your identity (20 min)

**1. Pick a bundle identifier.** This is permanent and must be globally unique. Reverse-domain style:

```
com.yourlastname.teatime
```

Open `app.json` and replace **both** instances of `com.CHANGEME.teatime` (under `ios` and `android`).

**2. Register the app with Expo:**

```bash
npm install -g eas-cli
eas login
eas init
```

This fills in the `projectId` in `app.json` automatically.

**3. Create the App Store Connect record.** Go to [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps** → **+** → **New App**:

- Platform: iOS
- Name: `TEA Time` — *if that exact name is taken, you'll be told here. Have a backup ready, e.g. "TEA Time: Couples Talk"*
- Primary language: English (U.S.)
- Bundle ID: select the one you just created (if it isn't listed, EAS will register it for you during the first build — come back after Phase 3)
- SKU: `teatime-001` (internal only, never shown)

---

## Phase 3 — Build the binary (45 min, mostly waiting)

```bash
eas build --platform ios --profile production
```

EAS will ask to log into your Apple account and will generate your distribution certificate and provisioning profile for you. **Say yes to letting EAS manage credentials** — this is the single biggest source of pain when done manually.

The build runs in the cloud for 10–25 minutes. Free-tier builds queue behind paid ones, so it can be longer at peak times.

When it finishes, submit it:

```bash
eas submit --platform ios --profile production
```

Before running this, open `eas.json` and fill in:
- `appleId` — your Apple ID email
- `ascAppId` — the **Apple ID** number shown on your app's *App Information* page in App Store Connect (a 10-digit number, not your email)
- `appleTeamId` — from [developer.apple.com/account](https://developer.apple.com/account) under Membership

The upload lands in App Store Connect, then Apple runs an automated processing pass for 5–30 minutes before the build becomes selectable.

---

## Phase 4 — The listing (60–90 min — this is where most first submissions stall)

In App Store Connect, on your app's version page:

### Required text
Copy is in `STORE-LISTING.md` — paste and adjust.

### Screenshots
Apple requires at least one set. The current requirement is **6.7" display** (1290 × 2796 px). Easiest way to get them:

1. Run the app in the iOS Simulator (`npx expo start` then press `i` — requires a Mac), **or**
2. Take screenshots on any iPhone 15 Pro Max / 16 Pro Max, **or**
3. Take them on your own iPhone and resize to 1290 × 2796 in any image editor — Apple accepts them as long as the pixel dimensions are exact.

Shoot these five screens, in this order:
1. Home — "One of you speaks. The other listens."
2. The Thoughts screen with the T·E·A rail visible
3. The feelings picker with several selected
4. **The dark mirroring screen** — this is the one that sells the app
5. Patterns, showing the promises-kept percentage

Populate the app with a realistic (fictional) conversation first. Empty screens sell nothing.

### Privacy — two separate things, both mandatory

**a) Privacy policy URL.** Apple will not approve without a live, publicly reachable URL. `PRIVACY.md` in this folder is a complete policy for this app. Host it free on GitHub Pages, Notion (published page), or Carrd. Then paste that URL into App Store Connect **and** into `PRIVACY_URL` at the top of `src/screens/People.js`.

**b) App Privacy "nutrition label."** If you ship with Option C encrypted sync enabled (Supabase env vars set), you **cannot** claim *Data Not Collected* — declare Email Address (linked to identity) and Other User Content (end-to-end encrypted), plus in-app account deletion (already wired into **People → Delete all my data**). Only claim *Data Not Collected* if you ship strictly local-only with sync disabled.

### Add a support resource before you submit

The app now takes an explicit position on staying and doing the work, which makes the "Where this stops" section load-bearing. Add a region-appropriate support line or directory next to it — in the app and on your site — before launch. A statement arguing for effort needs a real door out, and reviewers respond well to seeing one.

### Age rating
Answer the questionnaire honestly. The topic library includes intimacy prompts. Expect **12+**, possibly **17+** if you answer "Frequent/Intense" to sexual content — you shouldn't need to, since the app contains prompts about intimacy, not sexual material. If you're unsure, answer conservatively; a higher rating is easier than an appeal.

### Encryption
`usesNonExemptEncryption: false` is currently set in `app.json`. Before submitting a build with Option C E2EE sync enabled (XChaCha20-Poly1305 / PBKDF2), double-check Apple's current export compliance rules for apps using standard encryption solely for user-data protection.

---

## Phase 5 — Submit, and survive review

Click **Add for Review** → **Submit**. Typical wait is 24–48 hours.

### The three rejections this app is most likely to get

**Guideline 4.2 — Minimum Functionality.** Apple rejects apps that feel like a wrapped website or a single-screen utility. TEA Time is defensible — it has a real multi-step flow, local persistence, and analytics over time — but strengthen your case by writing this in the **App Review Notes** field:

> TEA Time is a structured conversation protocol for couples, used by two people passing one phone back and forth. It guides a timed turn through Thoughts, Emotions and Actions, then requires the listener to reflect back what they heard before responding. Sessions, commitments and emotional patterns are stored on-device and tracked over time. No account or network connection is required — please test by tapping "Start a TEA time."

That last sentence matters. Reviewers reject apps they can't figure out how to use.

**Guideline 5.1.1 — Data collection.** Only bites if your nutrition label and your privacy policy disagree. Keep both saying "nothing leaves the device."

**Guideline 1.4.1 — Physical harm / medical claims.** Do not describe the app as therapy, treatment, counseling, or as something that will "fix" or "heal" a relationship. The listing copy provided avoids this, and the disclaimer already in the Settings screen helps.

### If rejected
You'll get a message in App Store Connect's Resolution Center with the specific guideline. Most rejections are one small fix plus a reply — not a restart. Reply in the same thread; you usually don't need a new build unless code changed.

---

## Phase 6 — After it's live

**Small changes** (text, colors, prompts) can ship instantly without review using over-the-air updates:

```bash
npx expo install expo-updates
eas update --branch production --message "Reworded the Repair topics"
```

**Anything that changes native code or app metadata** needs a new build, a bumped `version` in `app.json`, and another review pass.

---

## Quick command reference

```bash
npm install                                    # once
npx expo start                                 # develop on your phone
eas build --platform ios --profile production  # make the .ipa
eas submit --platform ios --profile production # upload to Apple
eas update --branch production -m "message"    # push a JS-only fix
```

---

## One honest caveat

This project was written but not compiled — I had no network access to run `npm install`, so the dependency tree is unverified. Run Phase 1 before anything else. If a package version conflicts, `npx expo install --fix` resolves it, and the app code itself uses only React Native core components plus AsyncStorage, so there's little surface area for breakage.
