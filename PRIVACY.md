# Privacy Policy — TEA Time

**Last updated:** [DATE]
**Applies to:** TEA Time for iOS & Android

## The short version

TEA Time works **offline and local-only** by default — no account, no analytics, no advertising, no tracking SDKs. If you voluntarily enable **Encrypted Sync**, the app connects to your configured Supabase backend and **encrypts all conversation content, promise text, and relationship names on your device before upload**. Private solo prep notes never leave your phone.

## What is stored locally on your device

- Relationship names, type (partner, family, friend, co-parent), and cup choices
- Conversation topics, Thoughts, Emotions/feelings, Actions (asks & offers)
- Listener reflections ("Heard back as" and "On your side")
- Promises, appreciations, and kept/open status
- Conversation date and duration
- Private solo prep notes (strictly local — never synced, never counted in stats or cups)
- Unfinished session drafts (autosaved locally until finished or discarded)
- Optional App Lock preference (biometric/passcode prompt handled by iOS/Android OS; biometric data is never accessed by TEA Time)

## What is collected ONLY if you enable Encrypted Sync

If you create a sync account and pair two devices:
- **Email address** (used strictly for authentication via Supabase Auth)
- **End-to-end encrypted blobs** (XChaCha20-Poly1305 AEAD with per-record associated data): session bodies, promise text, and relationship names/metadata
- **Minimal plaintext sync metadata**: opaque random UUIDs, session timestamp, duration in minutes, promise speaker side (`'a'` or `'b'`), kept boolean (`done`), `updated_at`, deletion tombstone (`deleted_at`), and KDF parameters/salt/key-verifier blob

Your shared passphrase is **never** sent to the server. If both people lose the passphrase, neither you nor the developer can decrypt synced history.

**Solo prep notes are never encrypted for upload or transmitted.**

## Backups & sharing recaps

- **JSON Backup Export** creates an **unencrypted** plain-JSON file on your device so you can keep your own backup. Store it privately and delete copies you no longer need.
- **Send this recap / Send open promises** copies plain text into whichever app you choose (e.g., Messages, email, Notes). Those services store copies under their own privacy policies.

## Deleting your data (and account)

- In the app, go to **People → Delete all my data**.
- This immediately deletes all local data, drafts, solo notes, and encryption keys from your phone.
- If you are signed in to Encrypted Sync, it also permanently deletes your Supabase Auth account and removes your membership from all shared spaces:
  - Spaces where you were the **last remaining member** are permanently deleted (along with all encrypted sessions, vows, and pairing codes).
  - If the other person still has an active account in a shared space, their encrypted copy remains intact so deleting your account does not silently erase their history.
- Deleting the app removes local device storage (note that OS-level iCloud/device backups are controlled by your Apple/Google settings, not TEA Time).

## Children

TEA Time is intended for adults in relationships and is not directed at children.

## Third parties

- No analytics, advertising, or crash-reporting SDKs.
- Only when Encrypted Sync is explicitly configured and enabled: **Supabase** (hosted Postgres & Auth; see `supabase/SETUP-SYNC.md` for project region/hosting details configured by the operator).

## Not a medical or therapeutic service

TEA Time is a conversation structure, not therapy or medical advice. If you feel unsafe in a relationship, please contact a qualified professional or support service (US: National Domestic Violence Hotline `1-800-799-7233` or text `START` to `88788`; 988 Suicide & Crisis Lifeline `988`; International: `https://findahelpline.com/`).

## Changes to this policy

If this policy changes, the updated version will be posted at this URL with a new "last updated" date.

## Contact

Questions about this policy: **[YOUR EMAIL]**
