# Setting Up Encrypted Sync (Supabase — Free Tier)

TEA Time works completely **offline and local-only** by default. You only need these steps when you want two phones (for example, yours and your partner's) to sync encrypted conversation records and promise check-offs.

---

## What the server can and cannot see

**Encrypted on your phone before upload (XChaCha20-Poly1305 AEAD):**
- Conversation topics, thoughts, emotions/feelings, asks, offers, reflections, "on your side" notes, appreciations
- Every promise's **text**
- Relationship display names, kind, and cup choices

**Plaintext metadata on the server:**
- Your email address (for sign-in)
- Opaque random UUIDs (`space_id`, `session_id`, `vow_id`)
- Session timestamp (`occurred_at`), duration in minutes, `updated_at`, `deleted_at` (tombstone)
- Promise speaker side (`'a'` or `'b'`) and kept boolean (`done`)
- KDF metadata (`pbkdf2-sha256`, iteration count, random salt, encrypted verifier blob)

**Never uploaded at all:**
- **Solo prep notes** stay strictly local on the phone where they were written.
- **Your shared passphrase** never leaves your phone.

> **Important:** If **both** people lose the shared passphrase, nobody — including you as the developer or Supabase — can decrypt your synced history.

---

## Step-by-step setup (~10 minutes)

1. **Create a free Supabase project**
   - Go to https://supabase.com and sign in with your personal account.
   - Click **New project**, pick a region close to you, and save the database password in your password manager.
   - Wait ~1 minute for the database to start.

2. **Run the schema SQL**
   - In the Supabase dashboard, open **SQL Editor → New query**.
   - Paste the full contents of `supabase/schema.sql` from this repo.
   - Click **Run**. Confirm all 5 tables (`spaces`, `space_members`, `space_join_codes`, `sessions`, `vows`) and 4 RPC functions were created with no errors.

3. **Check Auth settings**
   - Open **Authentication → Providers → Email**.
   - Keep Email/Password enabled.
   - For a small pilot, you can temporarily disable **Confirm email** if you don't want testers waiting for confirmation links — or keep it enabled for stricter security (and configure an email sender).
   - No third-party providers (Google/Apple) are used, so Sign in with Apple is not triggered.

4. **Grab your project URL & anon key**
   - Open **Project Settings → API**.
   - Copy **Project URL** and the **anon / public** key (never the `service_role` key!).

5. **Create your local `.env` file**
   ```bash
   cp .env.example .env
   ```
   Fill in:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   `.env` is gitignored so real keys won't be committed.

6. **Restart Expo**
   ```bash
   npx expo start --clear
   ```
   In the app, open **People → Encrypted sync**. The status changes from *Local only* to *Ready to sign in*.

7. **Pair two phones**
   - **Phone 1:** Sign up / sign in → tap **Create pairing code** → pick a strong shared passphrase (8+ characters; a 4-word diceware phrase is easy to remember) → share the 6-character code and passphrase **in person** (don't send them together in the same text if avoidable).
   - **Phone 2:** Sign up / sign in → tap **Join with code** → enter the 6-character code + the same shared passphrase.
   - Pairing codes expire after **24 hours**, are **single-use**, and lock out after 10 failed attempts. You can rotate a fresh code anytime from **People → Encrypted sync**.

---

## What happens when someone deletes their account

In the app, **People → Delete all my data** calls the `delete_my_account()` Postgres RPC when signed in:

1. Removes your membership from every shared space you belong to.
2. **If you were the only remaining member** of a space, that space and all of its encrypted sessions, vows, and join codes are **permanently deleted**.
3. **If the other person still has an active account** in that shared space, their encrypted space remains intact so deleting your account does not silently wipe their own copy.
4. Deletes your `auth.users` record from Supabase Auth.
5. Clears all local keys, outbox, drafts, and saved data from your phone.

*(Disclose this exact behavior in your hosted Privacy Policy before any public App Store submission.)*

---

## Web PWA (GitHub Pages)

To enable encrypted sync on the deployed web app:

1. In your GitHub repo, open **Settings → Secrets and variables → Actions → Variables** and add:
   - `EXPO_PUBLIC_SUPABASE_URL` = your Supabase Project URL
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` = your Supabase **anon / public** key (safe to expose client-side once `supabase/schema.sql` RLS policies are active — never add `service_role`!)
2. Under **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main` — `.github/workflows/deploy-pages.yml` runs `npm test`, builds the PWA with `EXPO_BASE_URL=/<repo-name>`, and deploys to GitHub Pages.
4. On iPhone Safari, open the Pages URL → **Share → Add to Home Screen**.

*(Note: on a free personal GitHub account, GitHub Pages requires a public repo. If you want a private repo, use Vercel, Netlify, or Cloudflare Pages free tier with the same two env vars and `npm run build:web`.)*
