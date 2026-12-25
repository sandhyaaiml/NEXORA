-- BriefReady — Supabase PostgreSQL Schema
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).
-- Non-destructive: uses CREATE TABLE IF NOT EXISTS and never drops existing data.
-- Auth note: MVP skips login (owner_id is nullable for future Supabase Auth).

create extension if not exists pgcrypto;

create table if not exists public.briefs (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid,
    title text not null default 'Untitled Project Brief'
        check (char_length(trim(title)) between 1 and 250),
    project_hint text
        check (project_hint is null or char_length(project_hint) <= 200),
    raw_request text not null
        check (char_length(trim(raw_request)) >= 20 and char_length(raw_request) <= 50000),
    -- Immutable original Gemini extraction snapshot (used for Scope Comparison after refresh)
    original_brief jsonb not null default '{
        "title": "",
        "summary": "",
        "confirmed_requirements": [],
        "unclear_requirements": [],
        "missing_requirements": [],
        "deliverables": [],
        "clarification_questions": []
    }'::jsonb,
    -- Editable working copy updated via PATCH /api/briefs/{id}
    brief_data jsonb not null default '{
        "title": "",
        "summary": "",
        "confirmed_requirements": [],
        "unclear_requirements": [],
        "missing_requirements": [],
        "deliverables": [],
        "clarification_questions": []
    }'::jsonb,
    verification_summary jsonb not null default '{
        "total_quotes": 0,
        "verified_quotes": 0,
        "unverified_quotes": 0,
        "demoted_to_unclear": 0
    }'::jsonb,
    model_used text not null,
    status text not null default 'draft'
        check (status in ('draft', 'reviewed')),
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

-- Indexes for fast Dashboard sorting and filtering
create index if not exists idx_briefs_created_at
    on public.briefs (created_at desc);

create index if not exists idx_briefs_updated_at
    on public.briefs (updated_at desc);

create index if not exists idx_briefs_status
    on public.briefs (status);

-- Keep updated_at current on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = timezone('utc', now());
    return new;
end;
$$;

drop trigger if exists trg_briefs_updated_at on public.briefs;
create trigger trg_briefs_updated_at
before update on public.briefs
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Security: Default-Deny Row Level Security (RLS)
-- ---------------------------------------------------------------------------
-- FastAPI accesses public.briefs strictly server-side using
-- SUPABASE_SERVICE_ROLE_KEY (never exposed to the React frontend).
-- Direct browser/public access via the anon or authenticated role is blocked
-- until Supabase Auth and user-scoped policies are intentionally added.

alter table public.briefs enable row level security;
revoke all on table public.briefs from anon, authenticated;

-- Future Auth policies (uncomment only after enabling Supabase Auth + owner_id):
-- grant select, insert, update, delete on table public.briefs to authenticated;
-- create policy "briefs_select_own" on public.briefs
--     for select using (auth.uid() = owner_id);
-- create policy "briefs_insert_own" on public.briefs
--     for insert with check (auth.uid() = owner_id);
-- create policy "briefs_update_own" on public.briefs
--     for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
-- create policy "briefs_delete_own" on public.briefs
--     for delete using (auth.uid() = owner_id);
