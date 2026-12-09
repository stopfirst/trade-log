-- Trade Journal v151 (lighter1): 일지 'Lighter' 클라우드 저장(scope LIGHTER). Supabase SQL Editor 에 통째로 붙여넣고 Run.
-- cloud.sql · bybit1.sql 뒤에 실행. 다시 실행해도 안전(멱등). security/harden-2026-11.sql 을 이 파일 뒤에 다시 돌렸다면 이 파일을 한 번 더 실행.
--
-- 하는 일(지우는 것 없음, 기존 행·값 그대로)
--  1. journal_cloud / journal_cloud_history 의 scope 에 'LIGHTER' 추가(제약 조건만 넓힘: US·HL·BYBIT·LIGHTER).
--  2. journal_cas / journal_restore 가 'LIGHTER' 를 받음(같은 동작). Lighter 일지 저장본 = 앱 내부 형식(trade-journal-hyperliquid · USDC)
--     + 표식 payload.v144j = 'lighter'. 다른 범위에 이 표식이 있으면 거부(일지가 섞이지 않게).
-- 수집 테이블·서버 없음: Lighter 체결은 앱이 Lighter 공개 API 에서 직접 읽음.
-- 이 SQL 을 실행하기 전에는 Lighter 일지가 이 기기에만 저장되고 클라우드 저장은 'invalid scope' 로 실패해요.
begin;

-- 1. journal_cloud scope 에 LIGHTER ------------------------------------------------------
do $$
declare r record;
begin
 for r in select c.conname, c.conrelid::regclass::text as tbl from pg_constraint c
          where c.conrelid in ('public.journal_cloud'::regclass, 'public.journal_cloud_history'::regclass)
            and c.contype = 'c' and pg_get_constraintdef(c.oid) ilike '%scope%'
            and c.conname not in ('journal_cloud_scope_v151', 'journal_cloud_history_scope_v151') loop
  execute format('alter table %s drop constraint %I', r.tbl, r.conname);
 end loop;
 if not exists (select 1 from pg_constraint where conname = 'journal_cloud_scope_v151' and conrelid = 'public.journal_cloud'::regclass) then
  alter table public.journal_cloud add constraint journal_cloud_scope_v151 check (scope in ('US','HL','BYBIT','LIGHTER'));
 end if;
 if not exists (select 1 from pg_constraint where conname = 'journal_cloud_history_scope_v151' and conrelid = 'public.journal_cloud_history'::regclass) then
  alter table public.journal_cloud_history add constraint journal_cloud_history_scope_v151 check (scope in ('US','HL','BYBIT','LIGHTER'));
 end if;
end $$;

create or replace function public.journal_cas(p_scope text,p_expected_revision bigint,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_revision bigint; v_cur record;
begin
 if v_user is null then raise exception 'login required' using errcode='28000'; end if;
 if p_scope is null or p_scope not in ('US','HL','BYBIT','LIGHTER') then raise exception 'invalid scope'; end if;
 if p_expected_revision is null or p_expected_revision<0 or p_expected_revision>=9007199254740991 then raise exception 'invalid revision'; end if;
 if jsonb_typeof(p_payload) is distinct from 'object' then raise exception 'invalid payload'; end if;
 if (p_payload->>'format') is distinct from (case when p_scope in ('HL','BYBIT','LIGHTER') then 'trade-journal-hyperliquid' else 'trade-journal-usd' end)
 or (p_payload->>'currency') is distinct from (case when p_scope in ('HL','BYBIT','LIGHTER') then 'USDC' else 'USD' end)
 or (p_payload->>'v144j') is distinct from (case when p_scope='BYBIT' then 'bybit' when p_scope='LIGHTER' then 'lighter' else null end)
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
 if p_scope is null or p_scope not in ('US','HL','BYBIT','LIGHTER') then raise exception 'invalid scope'; end if;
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

commit;
