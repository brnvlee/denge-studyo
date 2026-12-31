-- Yeni, tek bir stüdyoya ayrılmış Supabase projesinde bir kez çalıştırın.
begin;
create schema denge_private;
revoke all on schema denge_private from public, anon, authenticated;
create table denge_private.members (
  uid uuid primary key references auth.users(id) on delete cascade,
  access_role text not null check(access_role in ('admin','viewer'))
);
create table denge_private.vault (
  singleton boolean primary key default true check(singleton),
  rev bigint not null default 0,
  box jsonb
);
insert into denge_private.vault default values;
create table denge_private.daily (day_key date primary key, box jsonb not null);
create table denge_private.events (
  rev bigint primary key, actor uuid not null, action_name text not null,
  created_at timestamptz not null default now()
);
alter table denge_private.members enable row level security;
alter table denge_private.vault enable row level security;
alter table denge_private.daily enable row level security;
alter table denge_private.events enable row level security;
create function denge_private.who() returns text language plpgsql security definer set search_path='' as $$
declare r text;
begin
 select access_role into r from denge_private.members where uid=auth.uid();
 if r is null then raise exception 'access denied'; end if;
 return r;
end $$;
create function public.denge_load() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('role',denge_private.who(),'rev',rev,'box',box) from denge_private.vault
$$;
create function public.denge_save(expected bigint,payload jsonb,action_name text) returns bigint
 language plpgsql security definer set search_path='' as $$
declare n bigint; stamp date := (now() at time zone 'Europe/Istanbul')::date;
begin
 if denge_private.who()<>'admin' then raise exception 'write denied'; end if;
 if payload is null or not (payload ?& array['salt','iv','body']) or octet_length(payload::text)>15000000 then raise exception 'invalid payload'; end if;
 update denge_private.vault set box=payload,rev=rev+1 where rev=expected returning rev into n;
 if n is null then raise exception 'revision conflict'; end if;
 insert into denge_private.events(rev,actor,action_name) values(n,auth.uid(),left($3,80));
 insert into denge_private.daily values(stamp,payload) on conflict(day_key) do update set box=excluded.box;
 delete from denge_private.daily where day_key<stamp-29;
 return n;
end $$;
create function public.denge_dates() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if denge_private.who()<>'admin' then raise exception 'admin only'; end if;
 return (select coalesce(jsonb_agg(day_key order by day_key desc),'[]'::jsonb) from denge_private.daily);
end $$;
create function public.denge_backup(day_key date) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if denge_private.who()<>'admin' then raise exception 'admin only'; end if;
 return (select box from denge_private.daily d where d.day_key=$1);
end $$;
revoke execute on function public.denge_load(), public.denge_save(bigint,jsonb,text), public.denge_dates(), public.denge_backup(date) from public,anon;
grant execute on function public.denge_load(), public.denge_save(bigint,jsonb,text), public.denge_dates(), public.denge_backup(date) to authenticated;
commit;
-- Supabase Auth üzerinden kullanıcı oluşturduktan sonra ayrı çalıştırın.
-- insert into denge_private.members(uid,access_role) select id,'admin' from auth.users where email='YONETICI_EPOSTA';
-- Salt okunur personel için 'admin' yerine 'viewer' kullanın.
