create type public.app_role as enum ('admin','user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.accounts (
  user_id uuid primary key,
  login text not null unique,
  plan text not null default 'normal',
  status text not null default 'active',
  groups_limit int not null default 1,
  channels_limit int not null default 1,
  vip_limit int not null default 0,
  groups_used int not null default 0,
  channels_used int not null default 0,
  vip_used int not null default 0,
  purchased_at timestamptz,
  expires_at timestamptz,
  contact text,
  ip text,
  device_id text,
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
grant all on public.accounts to service_role;
alter table public.accounts enable row level security;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  kind text not null default 'grupo',
  name text not null,
  category text not null default 'OUTROS',
  link text not null,
  photo_url text,
  is_vip boolean not null default false,
  views int not null default 0,
  joins int not null default 0,
  status text not null default 'active',
  report_count int not null default 0,
  created_at timestamptz not null default now()
);
create index listings_owner_idx on public.listings(owner_id);
create index listings_status_idx on public.listings(status, created_at desc);
grant all on public.listings to service_role;
alter table public.listings enable row level security;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reason text not null,
  details text,
  ip text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index reports_listing_idx on public.reports(listing_id);
grant all on public.reports to service_role;
alter table public.reports enable row level security;

create table public.bans (
  id uuid primary key default gen_random_uuid(),
  login text,
  user_id uuid,
  ip text,
  device_id text,
  reason text,
  created_at timestamptz not null default now()
);
grant all on public.bans to service_role;
alter table public.bans enable row level security;

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  login text not null,
  body text not null,
  image_url text,
  reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index support_user_idx on public.support_messages(user_id, created_at desc);
grant all on public.support_messages to service_role;
alter table public.support_messages enable row level security;

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  contact text not null,
  created_at timestamptz not null default now()
);
grant all on public.waitlist to service_role;
alter table public.waitlist enable row level security;

create table public.settings (
  key text primary key,
  value text not null
);
grant all on public.settings to service_role;
alter table public.settings enable row level security;
insert into public.settings(key, value) values ('verification', 'on');