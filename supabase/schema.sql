-- TEA Time — Option C End-to-End Encrypted Sync Schema (Supabase / Postgres)
--
-- Security posture:
--   * Zero plaintext conversation bodies, topics, feelings, names, or promise text
--     are stored on the server. All user-written content is encrypted client-side
--     with XChaCha20-Poly1305 (AEAD with per-row associated data) before upload.
--   * Server plaintext is strictly limited to: opaque UUIDs, timestamps, minutes,
--     who_side ('a'|'b'), done boolean, tombstone deleted_at, and KDF/verifier metadata.
--   * Supports all four relationship types (partner, family, friend, coparent) via
--     generic "spaces" and "space_members" tables.
--   * Solo prep entries are NEVER uploaded by the client.
--
-- Run this entire script once in your Supabase project's SQL Editor.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.spaces (
  id uuid primary key,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Client-side KDF + verifier metadata (no passphrase ever sent)
  kdf text not null default 'pbkdf2-sha256' check (kdf = 'pbkdf2-sha256'),
  kdf_iterations integer not null default 100000 check (kdf_iterations >= 100000),
  salt text not null,
  verifier jsonb not null,
  -- Encrypted relationship metadata (kind, names, cup glazes)
  meta_ciphertext jsonb,
  meta_updated_at timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

-- Stores ONLY SHA-256 hashes of 6-character join codes (never plaintext codes).
-- Direct client access is blocked by RLS; accessed exclusively via RPCs below.
create table if not exists public.space_join_codes (
  code_hash text primary key,
  space_id uuid not null references public.spaces (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  used_at timestamptz,
  attempts integer not null default 0,
  max_attempts integer not null default 10 check (max_attempts > 0 and max_attempts <= 20),
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key,
  space_id uuid not null references public.spaces (id) on delete cascade,
  occurred_at timestamptz not null,
  minutes integer not null default 1 check (minutes >= 0 and minutes <= 1440),
  -- Encrypted session body: topic, names snapshot, turns, close/thanks
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.vows (
  id uuid primary key,
  space_id uuid not null references public.spaces (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  who_side text not null check (who_side in ('a', 'b')),
  done boolean not null default false,
  -- Encrypted promise text: { "text": "..." }
  text_payload jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Indexes for incremental sync pulls
create index if not exists idx_space_members_user on public.space_members (user_id);
create index if not exists idx_sessions_space_updated on public.sessions (space_id, updated_at);
create index if not exists idx_vows_space_updated on public.vows (space_id, updated_at);
create index if not exists idx_vows_session on public.vows (session_id);
create index if not exists idx_join_codes_space on public.space_join_codes (space_id);
create index if not exists idx_spaces_created_by on public.spaces (created_by);
create index if not exists idx_join_codes_created_by on public.space_join_codes (created_by);

-- ---------------------------------------------------------------------------
-- 2. Helper function for RLS membership checks
-- ---------------------------------------------------------------------------

create or replace function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members m
    where m.space_id = p_space_id
      and m.user_id = auth.uid()
  );
$$;

revoke execute on function public.is_space_member(uuid) from anon, public;
grant execute on function public.is_space_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security (strict membership isolation on every table)
-- ---------------------------------------------------------------------------

alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.space_join_codes enable row level security;
alter table public.sessions enable row level security;
alter table public.vows enable row level security;

-- spaces: members can read & update encrypted metadata; creation happens via RPC
drop policy if exists spaces_select_member on public.spaces;
create policy spaces_select_member on public.spaces
  for select to authenticated
  using (public.is_space_member(id));

drop policy if exists spaces_update_member on public.spaces;
create policy spaces_update_member on public.spaces
  for update to authenticated
  using (public.is_space_member(id))
  with check (public.is_space_member(id));

-- space_members: members can see membership rows in their own spaces
drop policy if exists space_members_select_member on public.space_members;
create policy space_members_select_member on public.space_members
  for select to authenticated
  using (public.is_space_member(space_id));

-- space_join_codes: NO direct policies (all access goes through SECURITY DEFINER RPCs)

-- sessions: members can read/insert/update only in spaces they belong to (soft-delete via deleted_at)
drop policy if exists sessions_select_member on public.sessions;
create policy sessions_select_member on public.sessions
  for select to authenticated
  using (public.is_space_member(space_id));

drop policy if exists sessions_insert_member on public.sessions;
create policy sessions_insert_member on public.sessions
  for insert to authenticated
  with check (public.is_space_member(space_id));

drop policy if exists sessions_update_member on public.sessions;
create policy sessions_update_member on public.sessions
  for update to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));

-- vows: members can read/insert/update only in spaces they belong to
drop policy if exists vows_select_member on public.vows;
create policy vows_select_member on public.vows
  for select to authenticated
  using (public.is_space_member(space_id));

drop policy if exists vows_insert_member on public.vows;
create policy vows_insert_member on public.vows
  for insert to authenticated
  with check (public.is_space_member(space_id));

drop policy if exists vows_update_member on public.vows;
create policy vows_update_member on public.vows
  for update to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));

-- ---------------------------------------------------------------------------
-- 4. SECURITY DEFINER RPCs (careful search_path = '' + auth.uid() checks)
-- ---------------------------------------------------------------------------

-- Create a new encrypted space, enroll caller as owner, and store a hashed join code.
create or replace function public.create_space_with_code(
  p_space_id uuid,
  p_code_hash text,
  p_expires_at timestamptz,
  p_kdf text,
  p_kdf_iterations integer,
  p_salt text,
  p_verifier jsonb,
  p_meta_ciphertext jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_kdf <> 'pbkdf2-sha256' or p_kdf_iterations < 100000 then
    raise exception 'Unsupported KDF parameters';
  end if;
  if length(coalesce(p_code_hash, '')) < 64 then
    raise exception 'Invalid join code hash';
  end if;
  if p_expires_at <= now() then
    raise exception 'Join code expiration must be in the future';
  end if;

  insert into public.spaces (
    id, created_by, kdf, kdf_iterations, salt, verifier, meta_ciphertext, meta_updated_at
  ) values (
    p_space_id, v_uid, p_kdf, p_kdf_iterations, p_salt, p_verifier, p_meta_ciphertext, now()
  );

  insert into public.space_members (space_id, user_id, role)
  values (p_space_id, v_uid, 'owner');

  insert into public.space_join_codes (code_hash, space_id, created_by, expires_at)
  values (p_code_hash, p_space_id, v_uid, p_expires_at);

  return jsonb_build_object('space_id', p_space_id);
end;
$$;

revoke execute on function public.create_space_with_code(uuid, text, timestamptz, text, integer, text, jsonb, jsonb) from anon, public;
grant execute on function public.create_space_with_code(uuid, text, timestamptz, text, integer, text, jsonb, jsonb) to authenticated;

-- Rotate / issue a fresh single-use pairing code for an existing space (members only).
create or replace function public.rotate_join_code(
  p_space_id uuid,
  p_code_hash text,
  p_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_space_member(p_space_id) then
    raise exception 'Not a member of this space';
  end if;
  if length(coalesce(p_code_hash, '')) < 64 then
    raise exception 'Invalid join code hash';
  end if;
  if p_expires_at <= now() then
    raise exception 'Join code expiration must be in the future';
  end if;

  -- Invalidate prior unused codes for this space
  delete from public.space_join_codes
  where space_id = p_space_id and used_at is null;

  insert into public.space_join_codes (code_hash, space_id, created_by, expires_at)
  values (p_code_hash, p_space_id, v_uid, p_expires_at);
end;
$$;

revoke execute on function public.rotate_join_code(uuid, text, timestamptz) from anon, public;
grant execute on function public.rotate_join_code(uuid, text, timestamptz) to authenticated;

-- Join an existing space by hashed 6-character code.
-- Enforces expiry, single-use, and max attempt lockout; returns KDF/verifier metadata.
create or replace function public.join_space_by_code(
  p_code_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code public.space_join_codes%rowtype;
  v_space public.spaces%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_code
  from public.space_join_codes
  where code_hash = p_code_hash
  for update;

  if not found then
    raise exception 'Invalid or expired pairing code';
  end if;

  if v_code.used_at is not null then
    raise exception 'This pairing code has already been used';
  end if;

  if v_code.expires_at <= now() then
    raise exception 'This pairing code has expired';
  end if;

  if v_code.attempts >= v_code.max_attempts then
    raise exception 'Too many attempts for this pairing code';
  end if;

  update public.space_join_codes
  set attempts = attempts + 1
  where code_hash = p_code_hash;

  -- Enroll caller if not already a member
  insert into public.space_members (space_id, user_id, role)
  values (v_code.space_id, v_uid, 'member')
  on conflict (space_id, user_id) do nothing;

  -- Mark code single-use
  update public.space_join_codes
  set used_at = now()
  where code_hash = p_code_hash;

  select * into v_space
  from public.spaces
  where id = v_code.space_id;

  return jsonb_build_object(
    'id', v_space.id,
    'kdf', v_space.kdf,
    'kdf_iterations', v_space.kdf_iterations,
    'salt', v_space.salt,
    'verifier', v_space.verifier,
    'meta_ciphertext', v_space.meta_ciphertext,
    'meta_updated_at', v_space.meta_updated_at
  );
end;
$$;

revoke execute on function public.join_space_by_code(text) from anon, public;
grant execute on function public.join_space_by_code(text) to authenticated;

-- Mandatory in-app account deletion (Apple App Review Guideline 5.1.1(v)).
-- Behavior for shared spaces:
--   * Removes the caller's membership from every space they belong to.
--   * Any space that now has ZERO remaining members is permanently deleted
--     (cascading to sessions, vows, and join codes).
--   * If the other person still has an active membership in a shared space,
--     their encrypted space stays intact so one person deleting their account
--     does not silently wipe the other person's history.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_space_ids uuid[];
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(array_agg(space_id), '{}') into v_space_ids
  from public.space_members
  where user_id = v_uid;

  -- Remove caller's memberships
  delete from public.space_members
  where user_id = v_uid;

  -- Delete spaces that now have no remaining members (cascades sessions/vows/codes)
  if array_length(v_space_ids, 1) > 0 then
    delete from public.spaces s
    where s.id = any(v_space_ids)
      and not exists (
        select 1 from public.space_members m where m.space_id = s.id
      );
  end if;

  -- Delete the caller's Supabase Auth user record
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from anon, public;
grant execute on function public.delete_my_account() to authenticated;
