# Pilot run — Windows

Everything here happens in **PowerShell** on your PC. The app itself runs on your iPhone.

---

## 1. Install Node.js

[nodejs.org](https://nodejs.org) → download the **LTS** installer (`.msi`) → run it → accept every default.

**Close PowerShell if you had it open.** It won't see Node until you open a fresh window.

Check it worked:

```powershell
node --version
```

Any version number means you're good.

---

## 2. Unzip the project

Right-click `teatime-app.zip` → **Extract All** → put it on your Desktop.

You should end up with `C:\Users\<you>\Desktop\teatime-app` containing `App.js`, `package.json`, and a `src` folder.

Watch for double nesting — Windows sometimes creates `teatime-app\teatime-app`. If so, use the inner one.

---

## 3. Open PowerShell in that folder

Open the `teatime-app` folder in File Explorer, then **Shift + right-click** on empty space inside it → **Open PowerShell window here**.

If that option isn't there: open PowerShell from the Start menu and type `cd `, then drag the folder from Explorer into the window and press Enter.

Confirm you're in the right place:

```powershell
dir
```

You should see `App.js` and `package.json` listed.

---

## 4. Install the libraries

```powershell
npm install
```

### If Expo Go complains about the SDK version

The project is pinned to SDK 54. If your Expo Go reports a different number, all six
version pins in package.json have to change together — see SETUP.md.

**Never run `npx expo install expo@latest`.** It's usually ahead of your Expo Go and
will rewrite your pins.

### If node_modules gets corrupted ("Cannot find module ...")

Don't try to repair it with `npx expo install` — that swaps the Expo CLI out mid-run.
Clean reset instead:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
Remove-Item -Recurse -Force .expo
npm install
npx expo start --clear
```

### If you get "running scripts is disabled on this system"

Windows blocks PowerShell scripts by default, and npm ships as one. Run this once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Type `Y` and press Enter, then run `npm install` again. No admin rights needed — it applies to your user account only. `RemoteSigned` lets local scripts run while still requiring downloaded ones to be signed, which is Microsoft's recommended setting for workstations.

**Alternative, if you'd rather not change a setting:** use **Command Prompt** (Start menu → `cmd`) instead of PowerShell. It doesn't enforce execution policy. `cd` to your folder and run the same commands.


Takes 1–3 minutes and prints a lot of text. **Warnings are normal.** Only stop if it ends in a red error.

If it does error, run:

```powershell
npx expo install --fix
```

---

## 5. Install Expo Go on your iPhone

App Store → search **Expo Go** → install. Don't sign in; you don't need an account.

It looks empty when you open it. That's correct — it's a shell waiting for your app.

---

## 6. Start the server

```powershell
npx expo start
```

First run only, you may be asked to install a package — type `y`.

### Windows Firewall will interrupt you

A dialog appears: *"Windows Defender Firewall has blocked some features of Node.js."*

**Tick "Private networks" and click Allow access.** This is the single most common reason the pilot fails on Windows — if you dismiss it, your phone can never reach your PC.

When it's ready, a **QR code** appears in PowerShell. Leave this window open and running.

---

## 7. Open it on your iPhone

Both devices must be on the **same Wi-Fi network**.

Open the **Camera app** — not Expo Go — and point it at the QR code. A yellow banner appears at the top of the screen. Tap it.

Expo Go launches and TEA Time loads in a few seconds.

**If it hangs on "Downloading":** press `Ctrl+C` in PowerShell, then run `npx expo start --tunnel`. Slower to start, but it works through firewalls, guest networks, and mismatched Wi-Fi bands. This fixes almost every connection problem.

---

## 8. Run a real TEA time

Not a fake test. A real topic, with your wife, tonight.

**First, add your names** — tap "You" in the top nav, enter both, save. This makes the turn prompts read properly.

Then tap **Start a TEA time** and pass the phone back and forth as prompted.

### What to pay attention to

- Does the keyboard ever cover the box you're typing in?
- Does handing the phone over at the dark screen feel natural, or awkward?
- Is fifteen minutes right, or does it want to be shorter?
- Does any of the writing sound false when you're actually feeling something?
- At the mirroring step — does the "I'm with you" field earn its place, or is it one field too many?

### To see the cup unlock

Run three sessions. They can be short. After the third, the completion moment appears on the detail screen and Oat opens on the shelf.

---

## Live editing

Leave PowerShell running. Open any file in Notepad or [VS Code](https://code.visualstudio.com), change some text, save — your phone updates in about a second.

Try it: open `src\content.js` and reword a topic.

To stop: `Ctrl+C` in PowerShell. To resume: `npx expo start` again.

---

## What Expo Go won't show you

- Your app icon and splash screen (you'll see Expo's)
- The app surviving a phone restart
- Working without your PC on

All three arrive with a real build — `PILOT-GUIDE.md`, Stage 2.

---

## If something breaks

A red error screen means a code error. **The top line names the file and line number.** Screenshot it and send it over — that's a quick fix.

`'npm' is not recognized` — Node isn't installed, or PowerShell was open before you installed it. Open a fresh window.

Nothing happens when scanning — you scanned from inside Expo Go. Use the Camera app instead.
