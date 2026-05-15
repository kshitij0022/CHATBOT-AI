-- DocSense schema
-- Run this in the Supabase SQL editor before first use.

create extension if not exists "pgcrypto";

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  file_url text not null,
  extracted_text text not null,
  ai_explanation text not null,
  created_at timestamptz not null default now()
);

create index if not exists documents_user_id_created_at_idx
  on public.documents (user_id, created_at desc);

-- Storage bucket for uploaded files.
-- Create a *public* bucket named "documents" in the Supabase dashboard,
-- or run:
--   insert into storage.buckets (id, name, public) values ('documents', 'documents', true)
--   on conflict (id) do nothing;
