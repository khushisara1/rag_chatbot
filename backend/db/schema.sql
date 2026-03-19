-- Run these in your Supabase SQL editor (Dashboard → SQL Editor)

-- ── Documents table ────────────────────────────────────────────────────────
create table if not exists documents (
    id           text primary key,
    filename     text not null,
    user_id      text not null,
    chunk_count  int  not null default 0,
    file_size    int  not null default 0,
    status       text not null default 'ready',
    created_at   timestamptz default now()
);

-- Index for fast per-user queries
create index if not exists documents_user_id_idx on documents(user_id);

-- ── Chat messages table ─────────────────────────────────────────────────────
create table if not exists chat_messages (
    id           uuid primary key default gen_random_uuid(),
    session_id   text not null,
    user_id      text not null,
    document_id  text,
    question     text not null,
    answer       text not null,
    sources      jsonb,
    created_at   timestamptz default now()
);

create index if not exists chat_messages_session_idx on chat_messages(session_id);
create index if not exists chat_messages_user_idx    on chat_messages(user_id);

-- ── Row-level security (optional but recommended) ────────────────────────────
-- alter table documents      enable row level security;
-- alter table chat_messages  enable row level security;
