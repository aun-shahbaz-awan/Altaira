-- Altaira: run this once in the Supabase SQL editor of your project.
-- Row level security is on with no policies, so only the server (using the service role key) can read or write.

create table if not exists unit_overrides (
  unit_id    text primary key,
  status     text check (status in ('available', 'reserved', 'sold')),
  price      integer check (price is null or price > 0),
  updated_at timestamptz not null default now()
);

create table if not exists leads (
  id         uuid primary key,
  created_at timestamptz not null default now(),
  unit_id    text not null,
  name       text not null,
  phone      text not null,
  email      text,
  note       text,
  summary    text,
  status     text not null default 'new' check (status in ('new', 'contacted', 'closed'))
);
create index if not exists leads_created_at_idx on leads (created_at desc);

alter table unit_overrides enable row level security;
alter table leads enable row level security;

-- New Supabase projects do not grant table access by default. Give it to the server role only.
grant select, insert, update, delete on unit_overrides, leads to service_role;
revoke all on unit_overrides, leads from anon, authenticated;
