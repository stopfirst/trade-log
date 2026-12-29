-- Trade Journal: compatible upgrade for the earlier journal_cloud schema.
-- Run the whole script in Supabase SQL Editor. Existing snapshots are preserved.
-- 2026-10-09 v2: save history. Every successful overwrite keeps the previous
-- version in journal_cloud_history (latest 5 per user/market) and journal_restore
-- can bring one back as a new revision. Revision conflict protection is unchanged.
-- 2026-12-29: journal_cas / journal_restore / scope 제약 = 공통 블록(다섯 범위 US·HL·BYBIT·LIGHTER·NAMUH).
-- 이 파일을 나중에 다시 실행해도 Bybit·Lighter·국내 주식 일지 저장이 그대로 됨(예전에는 US·HL 만 남았음).
-- 주의: 이 파일은 journal_archive_and_write 를 '최근 5개' 보관으로 되돌림 — sync-v110.sql 을 쓰고 있다면 이 파일 뒤에 sync-v110.sql 도 다시 실행.
begin;
create table if not exists public.journal_cloud (
 user_id uuid not null references auth.users(id) on delete cascade,
 scope text not null check(scope in ('US','HL')),
 revision bigint not null default 1 check(revision>0),
 payload jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(user_id,scope)
);
alter table public.journal_cloud enable row level security;
revoke all on public.journal_cloud from public,anon,authenticated;
grant select on public.journal_cloud to authenticated;
drop policy if exists journal_own_select on public.journal_cloud;
create policy journal_own_select on public.journal_cloud for select to authenticated
 using(user_id=(select auth.uid()));
-- Existing write policies do not grant table privileges. Remove them for clarity.
drop policy if exists journal_own_insert on public.journal_cloud;
drop policy if exists journal_own_update on public.journal_cloud;

-- Previous versions. Written only by the functions below.
create table if not exists public.journal_cloud_history (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 scope text not null check(scope in ('US','HL')),
 revision bigint not null check(revision>0),
 payload jsonb not null,
 trade_count integer not null default 0,
 saved_at timestamptz not null,
 archived_at timestamptz not null default now(),
 unique(user_id,scope,revision)
);
create index if not exists journal_cloud_history_recent on public.journal_cloud_history(user_id,scope,revision desc);
alter table public.journal_cloud_history enable row level security;
revoke all on public.journal_cloud_history from public,anon,authenticated;
grant select on public.journal_cloud_history to authenticated;
drop policy if exists journal_history_own_select on public.journal_cloud_history;
create policy journal_history_own_select on public.journal_cloud_history for select to authenticated
 using(user_id=(select auth.uid()));

-- Internal: archive the locked current row, keep the newest 5, write the new payload.
create or replace function public.journal_archive_and_write(p_user uuid,p_scope text,p_old_revision bigint,p_old_payload jsonb,p_old_updated timestamptz,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_revision bigint;
begin
 insert into public.journal_cloud_history(user_id,scope,revision,payload,trade_count,saved_at)
 values(p_user,p_scope,p_old_revision,p_old_payload,
  case when jsonb_typeof(p_old_payload->'trades')='array' then jsonb_array_length(p_old_payload->'trades') else 0 end,
  p_old_updated)
 on conflict(user_id,scope,revision) do nothing;
 update public.journal_cloud set payload=p_payload,revision=revision+1,updated_at=now()
 where user_id=p_user and scope=p_scope and revision=p_old_revision
 returning revision into v_revision;
 delete from public.journal_cloud_history h
 where h.user_id=p_user and h.scope=p_scope and h.id not in(
  select k.id from public.journal_cloud_history k where k.user_id=p_user and k.scope=p_scope order by k.revision desc limit 5);
 return v_revision;
end $$;
revoke all on function public.journal_archive_and_write(uuid,text,bigint,jsonb,timestamptz,jsonb) from public,anon,authenticated;

-- >>> journal-scope 공통 블록 (2026-12-29 · 이 블록은 cloud.sql · bybit1.sql · lighter1.sql · namuh1.sql 에 글자 하나까지 같음)
-- 일지 클라우드 저장 범위(scope) = US · HL · BYBIT · LIGHTER · NAMUH 전부. 어느 파일을 어떤 순서로 다시 실행해도 이 상태로 끝남(멱등).
--  · scope 제약은 넓히기만: 이미 다섯 범위를 다 받는 scope 제약이 있으면 그대로 두고(앞으로 범위가 더 넓어진 제약도 보존),
--    아니면 좁은 scope 제약을 지우고 journal_cloud_scope_v173 / journal_cloud_history_scope_v173 (다섯 범위)을 만듦. 행은 지우지도 바꾸지도 않음.
--  · journal_cas / journal_restore = 다섯 범위 + 일지 표식 규칙(payload.v144j: BYBIT 'bybit' · LIGHTER 'lighter' · NAMUH 'namuh' · US·HL 은 표식 없음).
--  · 권한은 예전과 같음: anon·public 회수, authenticated 만 실행.
-- 새 범위를 더할 때는 네 파일의 이 블록을 똑같이 고치세요(namuh-collector/tests/journal-rerun.pglite.mjs 가 같은지 검사).
do $$
declare t text; c record; v_keep boolean;
begin
 foreach t in array array['journal_cloud', 'journal_cloud_history'] loop
  v_keep := false;
  for c in select k.conname, pg_get_constraintdef(k.oid) as def from pg_constraint k
           where k.conrelid = ('public.' || t)::regclass and k.contype = 'c' and pg_get_constraintdef(k.oid) ilike '%scope%' loop
   if c.def like '%''US''%' and c.def like '%''HL''%' and c.def like '%''BYBIT''%' and c.def like '%''LIGHTER''%' and c.def like '%''NAMUH''%' then
    v_keep := true;                                   -- 이미 다섯 범위를 다 받음 → 그대로
   else
    execute format('alter table public.%I drop constraint %I', t, c.conname);   -- 좁은 제약만 지움(행은 그대로)
   end if;
  end loop;
  if not v_keep then
   execute format('alter table public.%I add constraint %I check (scope in (''US'',''HL'',''BYBIT'',''LIGHTER'',''NAMUH''))', t, t || '_scope_v173');
  end if;
 end loop;
end $$;

create or replace function public.journal_cas(p_scope text,p_expected_revision bigint,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_revision bigint; v_cur record;
begin
 if v_user is null then raise exception 'login required' using errcode='28000'; end if;
 if p_scope is null or p_scope not in ('US','HL','BYBIT','LIGHTER','NAMUH') then raise exception 'invalid scope'; end if;
 if p_expected_revision is null or p_expected_revision<0 or p_expected_revision>=9007199254740991 then raise exception 'invalid revision'; end if;
 if jsonb_typeof(p_payload) is distinct from 'object' then raise exception 'invalid payload'; end if;
 if (p_payload->>'format') is distinct from (case when p_scope in ('HL','BYBIT','LIGHTER') then 'trade-journal-hyperliquid' else 'trade-journal-usd' end)
 or (p_payload->>'currency') is distinct from (case when p_scope in ('HL','BYBIT','LIGHTER') then 'USDC' else 'USD' end)
 or (p_payload->>'v144j') is distinct from (case when p_scope='BYBIT' then 'bybit' when p_scope='LIGHTER' then 'lighter' when p_scope='NAMUH' then 'namuh' else null end)
 or jsonb_typeof(p_payload->'trades') is distinct from 'array'
 or jsonb_typeof(p_payload->'settings') is distinct from 'object'
 then raise exception 'scope and payload mismatch'; end if;
 if octet_length(p_payload::text)>25*1024*1024 then raise exception 'snapshot exceeds 25 MiB'; end if;
 if p_expected_revision=0 then
  insert into public.journal_cloud(user_id,scope,revision,payload,updated_at)
  values(v_user,p_scope,1,p_payload,now()) on conflict(user_id,scope) do nothing
  returning revision into v_revision;
  return v_revision; -- null means a snapshot already exists; nothing was overwritten.
 end if;
 select revision,payload,updated_at into v_cur from public.journal_cloud
  where user_id=v_user and scope=p_scope for update;
 if not found or v_cur.revision<>p_expected_revision then return null; end if; -- conflict; no row was overwritten.
 return public.journal_archive_and_write(v_user,p_scope,v_cur.revision,v_cur.payload,v_cur.updated_at,p_payload);
end $$;
revoke all on function public.journal_cas(text,bigint,jsonb) from public,anon;
grant execute on function public.journal_cas(text,bigint,jsonb) to authenticated;

create or replace function public.journal_restore(p_scope text,p_history_id bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_old record; v_cur record;
begin
 if v_user is null then raise exception 'login required' using errcode='28000'; end if;
 if p_scope is null or p_scope not in ('US','HL','BYBIT','LIGHTER','NAMUH') then raise exception 'invalid scope'; end if;
 select payload into v_old from public.journal_cloud_history
  where id=p_history_id and user_id=v_user and scope=p_scope;
 if not found then raise exception 'history version not found'; end if;
 select revision,payload,updated_at into v_cur from public.journal_cloud
  where user_id=v_user and scope=p_scope for update;
 if not found then raise exception 'no current snapshot'; end if;
 return public.journal_archive_and_write(v_user,p_scope,v_cur.revision,v_cur.payload,v_cur.updated_at,v_old.payload);
end $$;
revoke all on function public.journal_restore(text,bigint) from public,anon;
grant execute on function public.journal_restore(text,bigint) to authenticated;
-- <<< journal-scope 공통 블록 끝
commit;
