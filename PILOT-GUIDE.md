# Piloting TEA Time

## First: what runs where

**The app runs on your iPhone.** Not on your computer, not in a simulator, not in a browser. Real app, real touch, real keyboard, real thumbs.

Your computer's only job is to *build* the app and hand it to your phone. Think of it as the kitchen, not the plate.

There are two ways to get it onto the phone, and the difference matters:

| | Expo Go | A real build |
|---|---|---|
| Runs on your actual iPhone | yes | yes |
| Needs your computer awake and on the same Wi-Fi | **yes, every time** | no |
| Your icon on the home screen | no (opens inside Expo Go) | yes |
| Still there tomorrow with the laptop closed | no | yes |
| Cost | free | $99/yr |

**Expo Go is tethered.** Close the Terminal or take the phone to another room's network and the app stops loading. That's fine for checking your work, but it is *not* fine for actually running TEA Time with your partner at 10pm with the laptop shut.

So: Expo Go tonight to see it and fix anything obviously broken. Then pay the $99 and make a real build within a day or two, because you can't pilot a nightly ritual on a tethered app.

**Do you need a computer at all?** To build, yes — any Windows, Mac or Linux machine. Not a Mac specifically. After the build exists, the app lives on the phone permanently and the computer is never needed again unless you change something.

---

**You do not need the App Store to test this on your phone.**

There are three separate stages, and people usually conflate them. They have very different costs.

| Stage | What it gets you | Cost | Time |
|---|---|---|---|
| **1. Expo Go** | The app running on your own phone, live | Free | ~15 minutes |
| **2. TestFlight** | Up to 10,000 invited testers, real installed app | $99/yr | ~1 day |
| **3. App Store** | Public listing anyone can download | same $99 | 1–3 days review |

You want stage 1 tonight. Stage 2 when you're ready to hand it to other couples. Stage 3 after the pilot tells you what to fix.

---

# Stage 1 — On your phone tonight (free, no Apple account)

## 1. Install Node.js

Go to [nodejs.org](https://nodejs.org) and install the **LTS** version. Accept every default. This gives you the `npm` command your computer needs.

Verify it worked — open Terminal (Mac) or PowerShell (Windows) and run:

```bash
node --version
```

Any number is fine.

## 2. Get the project ready

Unzip `teatime-app.zip` somewhere you can find it — your Desktop is fine. Then in Terminal:

```bash
cd Desktop/teatime-app
npm install
```

`cd` means "go to this folder." If your Terminal doesn't find it, type `cd ` (with a space), then drag the folder from Finder into the Terminal window and press Enter.

`npm install` downloads the libraries the app needs. It takes 1–3 minutes and prints a lot of text. Warnings are normal. Errors that stop it are not — if that happens, run:

```bash
npx expo install --fix
```

## 3. Install Expo Go on your iPhone

Search the App Store for **Expo Go** and install it. It's free and made by Expo. It's a container that runs your app without you having to build anything.

## 4. Start it

```bash
npx expo start
```

A QR code appears in your Terminal.

- **iPhone:** open the Camera app, point it at the QR code, tap the banner that appears
- **Android:** open Expo Go and scan from inside the app

TEA Time loads on your phone in a few seconds.

**Your phone and computer must be on the same Wi-Fi.** If it hangs on "Downloading," that's usually why. Corporate or guest networks often block it — try a phone hotspot, or run `npx expo start --tunnel` (slower but works almost anywhere).

## 5. Now actually use it

Edit any file, save, and the phone updates instantly. That's the loop.

**Run a real TEA time with your partner tonight.** Not a fake test — a real one, on a real topic. You'll learn more in fifteen minutes than from any amount of tapping through screens alone.

Things to watch for specifically:
- Does the keyboard cover the text box anywhere?
- Does handing the phone over at the mirroring screen feel natural or awkward?
- Is fifteen minutes right, or does it want to be shorter?
- Does anything in the writing sound false when you're actually feeling something?

### What Expo Go can't tell you
Fonts and performance are very close to the real thing, but not identical. The app icon and splash screen won't appear — you'll see Expo's. That's expected and gets fixed at stage 2.

---

# Stage 2 — A real, untethered app on your phone

This is the one you actually want. Your icon on the home screen, works anywhere, survives restarts, no computer involved ever again.

Both routes below need the $99 Apple Developer Program. There is no free way to get a standalone app onto an iPhone that lasts.

**Two routes, and you probably want the first one first:**

- **Direct install (fastest).** Register your iPhone, build, scan a link, done. About 30 minutes, no Apple review, no App Store Connect setup. Best for you and your partner.
- **TestFlight.** Needed once you're handing it to other couples. More setup, plus a light one-time review.

## Route A — Direct install on your own phones

After joining the developer program and doing steps 2 and 3 below:

```bash
eas device:create
```

This gives you a QR code. Open it on the iPhone you want to install to, and follow the prompts — it registers that phone with your developer account. Do this once per phone, so yours and your partner's.

```bash
eas build --platform ios --profile preview
```

When it finishes, EAS gives you a link. Open that link on the registered iPhone and tap install. TEA Time appears on your home screen with your icon, and it stays there.

That's a genuinely standalone app. Take it anywhere, no Wi-Fi dependency, pass it back and forth on the couch.

Limit: it only installs on phones you've registered (up to 100). To go wider, use TestFlight.

## Route B — TestFlight, for other couples

They install a real app with your icon, it survives phone restarts, and it works with no computer involved.

## 1. Join the Apple Developer Program

[developer.apple.com/programs](https://developer.apple.com/programs) — **$99/year.** Approval takes a few hours to two days, so start this before you need it.

Enroll as an **individual** unless you have a registered company. Individual is much faster, but your legal name shows publicly as the seller. Organization enrollment requires a D-U-N-S number and can add a week or more.

## 2. Set your bundle identifier

Open `app.json`. Replace **both** instances of `com.CHANGEME.teatime` with your own, e.g. `com.stevesmith.teatime`. It's permanent, so pick something you can live with.

## 3. Connect the project to Expo

```bash
npm install -g eas-cli
eas login
eas init
```

`eas init` fills in the `projectId` in `app.json` automatically. Sign up free at [expo.dev](https://expo.dev) first if you haven't.

## 4. Build it

```bash
eas build --platform ios --profile production
```

It will ask for your Apple credentials and offer to manage certificates. **Say yes.** Certificate management is the single most painful part of iOS if you do it by hand, and EAS handles it correctly.

Builds run in the cloud for 10–25 minutes. Free-tier builds queue behind paid ones, so it can be longer at busy times. You can close the Terminal — progress is at expo.dev.

## 5. Create the App Store Connect record

While it builds, go to [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps** → **+** → **New App**.

- Platform: iOS
- Name: `TEA Time` — if taken, try `TEA Time: Couples Talk`
- Bundle ID: pick the one you just registered
- SKU: `teatime-001` (internal only, never shown)

## 6. Upload

Fill in the three values in `eas.json` under `submit.production.ios`:

- `appleId` — your Apple ID email
- `ascAppId` — the 10-digit **Apple ID** number on your app's *App Information* page (not your email address)
- `appleTeamId` — from [developer.apple.com/account](https://developer.apple.com/account) → Membership

Then:

```bash
eas submit --platform ios --profile production
```

Apple processes the build for 5–30 minutes before it appears in TestFlight.

## 7. Invite your testers

In App Store Connect → **TestFlight**:

- **Internal testing** — up to 100 people, available immediately, no review. Requires adding them to your team. Use this for you and your partner.
- **External testing** — up to 10,000 people, invited by email or a public link. Needs a one-time Beta App Review, usually under 24 hours and much lighter than full App Store review.

For piloting with other couples, use **external testing with a public link**. You paste the link into a text message; they install TestFlight and then your app. Two taps.

Give testers something to react to. Suggested ask:

> Run one real TEA time this week — a real topic, not a test one. Then tell me three things: what felt awkward, what you'd skip, and whether you'd do it again.

---

# Stage 3 — Public release

Covered in **LAUNCH-GUIDE.md**: screenshots, privacy policy hosting, App Privacy labels, age rating, and the specific rejections this app is most likely to hit.

Don't go here until the pilot has told you something. The whole point of stage 2 is to change the app before strangers rate it.

---

# Preflight checklist

Before stage 2:

- [ ] `com.CHANGEME.teatime` replaced in `app.json` (**two** places)
- [ ] `eas init` run, `projectId` filled in
- [ ] `eas.json` submit values filled in
- [ ] `PRIVACY.md` hosted at a public URL, and that URL pasted into `PRIVACY_URL` at the top of `src/screens/People.js`
- [ ] Your email added to `PRIVACY.md`
- [x] Support resources added next to "Where this stops" in `src/screens/Why.js` (DV Hotline, 988, findahelpline.com)

Before stage 3, add everything in LAUNCH-GUIDE.md Phase 4.

---

# When something goes wrong

**`command not found: npm`** — Node didn't install, or the Terminal was open before you installed it. Close it and open a new one.

**`npm install` fails with version errors** — run `npx expo install --fix`.

**QR code scans but hangs** — phone and computer on different networks. Try `npx expo start --tunnel`.

**App loads then shows a red error screen** — read the top line; it names the file and line. Send it to me and I'll fix it.

**Build fails on EAS** — the log link in your Terminal is the real answer. The most common cause is a bundle identifier that's already taken, which means picking a new one.

---

# An honest note on this build

The project was written but never compiled — I had no network access to run `npm install`, so the dependency tree is unverified. The app code itself uses only React Native core components plus AsyncStorage, so there's little surface area for trouble, and I've checked every file for the errors that don't show until runtime.

Stage 1 costs you nothing and fifteen minutes. Do that before anything else — it's how you find any breakage cheaply. If something breaks, the error message will name the file and the line, and it'll be a quick fix.

Then move to Stage 2 quickly. A tethered app can't be piloted, and the real test of TEA Time is whether you reach for it on an ordinary Tuesday.


## Install as an iPhone Home Screen Web App (PWA)

TEA Time builds as a standalone offline-capable PWA ready for **GitHub Pages** (while remaining fully compatible with Expo Go SDK 54 on iOS & Android):

```bash
# Root path build
npm run build:web

# Subpath build (e.g., https://<user>.github.io/tea-time/)
EXPO_BASE_URL=/tea-time npm run build:web
```

**On iPhone:** Open the deployed HTTPS URL in **Safari** → tap **Share** → **Add to Home Screen**.

**GitHub Pages note:**
- GitHub Pages on a free personal account requires a **public** repository (the app code itself is public; all user data and encrypted records live in local browser storage or your Supabase project). For a private repo on a free tier, deploy the `dist/` output with **Vercel**, **Netlify**, or **Cloudflare Pages** instead.
- Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` under **GitHub repo → Settings → Secrets and variables → Actions → Variables** before running `.github/workflows/deploy-pages.yml` (only the public `anon` key — never `service_role`).
