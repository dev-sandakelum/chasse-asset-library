-- One private workspace for a Chassé deployment. Only the server may access these tables.
create table if not exists public.library_keys (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  digest text not null unique,
  role text not null check(role in ('owner','writer','reader')),
  created_at timestamptz not null default now(),
  revoked boolean not null default false
);
create table if not exists public.library_versions (
  id uuid not null,
  version integer not null check(version>0),
  title text not null,
  description text not null,
  category text not null,
  object_key text not null unique,
  digest text not null,
  author uuid not null references public.library_keys(id),
  created_at timestamptz not null default now(),
  primary key(id,version)
);
alter table public.library_keys enable row level security;
alter table public.library_versions enable row level security;
revoke all on public.library_keys, public.library_versions from public,anon,authenticated;
grant select,insert,update on public.library_keys to service_role;
grant select,insert on public.library_versions to service_role;
create or replace view public.library_latest with (security_invoker=true) as
  select distinct on(id) * from public.library_versions order by id,version desc;
revoke all on public.library_latest from public,anon,authenticated;
grant select on public.library_latest to service_role;
insert into storage.buckets(id,name,public,file_size_limit)
values ('library-files','library-files',false,1000000)
on conflict (id) do nothing;
