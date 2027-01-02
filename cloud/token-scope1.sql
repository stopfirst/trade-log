-- token-scope1.sql — 수집 토큰을 용도별로 나누기 (보안 점검 M2, 2027-01-02)
--
-- 지금까지: kw_collector 토큰 하나(kwc_…)로 trade-alert·키움 수집기·Bybit 수집기·키움 차트·서버 백업(backup_dump)을 모두 인증.
-- 이 파일을 실행하면:
--  * 앱 설정에서 용도별 토큰을 따로 만들 수 있음(kw_token 표, sha256만 저장):
--      alert  = trade-alert 판정·복기·탄창 등(risk_*, review_gaps, revenge_*, flip_push, quick_review_push, mag/fresh/newloss/r1_status, alert_status)
--      backup = 서버 일일 백업(backup_dump, 일지 전체 읽기)
--      kiwoom = 키움 수집기(kw_push, kw_heartbeat, kw_push_balance) + 같은 프로세스의 미국 차트(kw_chart_pull/push)
--      chart  = 키움 차트만(kw_chart_pull/push)
--      bybit  = Bybit 수집기(bb_cursor, bb_push)
--    각 함수는 허용된 용도의 토큰만 받음(다른 용도 토큰 = 'collector token not allowed here').
--  * 하위 호환: 예전 토큰(kw_collector, '레거시')은 지금처럼 모든 함수에서 계속 동작. 다 바꾼 뒤 앱에서 [레거시 폐기].
--  * 여러 번 실행해도 됨(멱등). 필요: kiwoom-collector.sql. bybit1.sql·kiwoom-chart1.sql을 쓰면 그 함수도 같이 바뀜(없으면 건너뜀).
--  * 주의: 나중에 kiwoom-collector.sql·bybit1.sql·kiwoom-chart1.sql을 다시 실행하면 인증 함수가 예전(레거시 전용)으로 돌아가
--    용도별 토큰이 거절됨 → 그 뒤 이 파일을 다시 실행. 앱 토큰 화면이 'SQL 다시 실행 필요'로 알려 줌.
-- 나무(nh_collector) 토큰은 이미 따로라 그대로.
begin;

do $$ begin
 if to_regclass('public.kw_collector') is null then
  raise exception 'kiwoom-collector.sql을 먼저 실행하세요 (public.kw_collector 없음)';
 end if;
end $$;

-- 1. 용도별 토큰 ---------------------------------------------------------------
create table if not exists public.kw_token (
 token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 purpose text not null check (purpose in ('alert','backup','kiwoom','chart','bybit')),
 scopes text[] not null,
 created_at timestamptz not null default now(),
 last_used_at timestamptz,
 unique (user_id, purpose)
);
alter table public.kw_token enable row level security;
revoke all on public.kw_token from public, anon, authenticated;
-- 레거시 폐기 표시: token_hash 를 아무도 모르는 난수 해시로 바꾸고 그 값을 기억(같으면 '폐기됨'). 예전 [수집기 토큰 만들기]로 다시 만들면 자동으로 다시 레거시.
alter table public.kw_collector add column if not exists legacy_off_hash text;

create or replace function public.kw_token_scopes(p_purpose text)
returns text[] language sql immutable set search_path='' as $$
 select case p_purpose when 'alert' then array['alert'] when 'backup' then array['backup'] when 'kiwoom' then array['collector','chart']
  when 'chart' then array['chart'] when 'bybit' then array['bybit'] end::text[]
$$;
revoke all on function public.kw_token_scopes(text) from public, anon, authenticated;

-- 토큰을 받는 함수 → 필요한 용도. 목록에 없는 함수는 용도별 토큰을 거절(레거시만 통과).
create or replace function public.kw_token_scope_of(p_fn text)
returns text language sql immutable set search_path='' as $$
 select case
  when p_fn in ('kw_push','kw_heartbeat','kw_push_balance') then 'collector'
  when p_fn in ('kw_chart_pull','kw_chart_push') then 'chart'
  when p_fn in ('bb_cursor','bb_push') then 'bybit'
  when p_fn = 'backup_dump' then 'backup'
  when p_fn in ('alert_status','risk_status','risk_push','risk_day_data','review_gaps','revenge_push','revenge_data','flip_push',
                'quick_review_push','mag_status','fresh_status','newloss_status','r1_status') then 'alert'
 end
$$;
revoke all on function public.kw_token_scope_of(text) from public, anon, authenticated;

-- 호출 스택(PG_CONTEXT)에서 kw_auth 를 부른 함수 이름
create or replace function public.kw_token_caller(p_ctx text, p_self text)
returns text language plpgsql immutable set search_path='' as $$
declare m text[];
begin
 for m in select regexp_matches(coalesce(p_ctx,''), 'function (?:public\.)?([a-z0-9_]+)\(', 'g') loop
  if m[1] <> p_self and m[1] not in ('kw_token_user','kw_token_caller') then return m[1]; end if;
 end loop;
 return null;
end $$;
revoke all on function public.kw_token_caller(text, text) from public, anon, authenticated;

-- 토큰 → 사용자. 용도별 토큰은 p_scope 가 허용 용도일 때만, 레거시(kw_collector)는 모두 허용(예전과 같음).
create or replace function public.kw_token_user(p_token text, p_scope text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_hash text; t public.kw_token; v_user uuid;
begin
 if p_token is null or p_token !~ '^kwc_[A-Za-z0-9_-]{43}$' then
  raise exception 'invalid collector token' using errcode = '28000';
 end if;
 v_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
 select * into t from public.kw_token where token_hash = v_hash;
 if found then
  if p_scope is null or not (p_scope = any(t.scopes)) then
   raise exception 'collector token not allowed here' using errcode = '28000', hint = 'token purpose ' || t.purpose;
  end if;
  update public.kw_token set last_used_at = now() where token_hash = v_hash and (last_used_at is null or last_used_at < now() - interval '1 minute');
  return t.user_id;
 end if;
 select c.user_id into v_user from public.kw_collector c where c.token_hash = v_hash;
 if v_user is null then raise exception 'invalid collector token' using errcode = '28000'; end if;
 return v_user;
end $$;
revoke all on function public.kw_token_user(text, text) from public, anon, authenticated;

create or replace function public.kw_token_placeholder()
returns text language sql volatile set search_path='' as $$
 select encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text || clock_timestamp()::text, 'UTF8')), 'hex')
$$;
revoke all on function public.kw_token_placeholder() from public, anon, authenticated;

-- 2. 인증 함수 바꾸기 (반환 형식·분당 제한·오류 문구는 예전과 같음) ----------------
create or replace function public.kw_auth(p_token text)
returns public.kw_collector language plpgsql security definer set search_path='' as $$
declare c public.kw_collector; v_ctx text; v_user uuid; v_ph text;
begin
 if p_token is null or p_token !~ '^kwc_[A-Za-z0-9_-]{43}$' then
  raise exception 'invalid collector token' using errcode = '28000';
 end if;
 get diagnostics v_ctx = pg_context;
 v_user := public.kw_token_user(p_token, public.kw_token_scope_of(public.kw_token_caller(v_ctx, 'kw_auth'))); -- kw-token-scope1
 if not exists (select 1 from public.kw_collector where user_id = v_user) then
  -- 용도별 토큰만 쓰는 사용자: 상태·분당 제한·계좌 묶음을 담을 행(레거시 토큰 없음 = 폐기 상태)
  v_ph := public.kw_token_placeholder();
  insert into public.kw_collector(user_id, token_hash, legacy_off_hash) values (v_user, v_ph, v_ph) on conflict (user_id) do nothing;
 end if;
 select * into c from public.kw_collector where user_id = v_user for update;
 if c.window_start < now() - interval '1 minute' then
  update public.kw_collector set window_start = now(), window_count = 1 where user_id = c.user_id returning * into c;
 else
  update public.kw_collector set window_count = window_count + 1 where user_id = c.user_id returning * into c;
 end if;
 return c;
end $$;
revoke all on function public.kw_auth(text) from public, anon, authenticated;

do $do$ begin
 if to_regclass('public.bb_state') is not null then
  execute $f$
create or replace function public.bb_auth(p_token text)
returns public.bb_state language plpgsql security definer set search_path='' as $$
declare v_user uuid; s public.bb_state;
begin
 v_user := public.kw_token_user(p_token, 'bybit'); -- kw-token-scope1
 insert into public.bb_state(user_id) values (v_user) on conflict (user_id) do nothing;
 select * into s from public.bb_state where user_id = v_user for update;
 if s.window_start < now() - interval '1 minute' then
  update public.bb_state set window_start = now(), window_count = 1 where user_id = v_user returning * into s;
 else
  update public.bb_state set window_count = window_count + 1 where user_id = v_user returning * into s;
 end if;
 return s;
end $$;
$f$;
  execute 'revoke all on function public.bb_auth(text) from public, anon, authenticated';
 end if;
 if to_regclass('public.kw_chart_state') is not null then
  execute $f$
create or replace function public.kw_chart_auth(p_token text)
returns public.kw_chart_state language plpgsql security definer set search_path='' as $$
declare v_user uuid; s public.kw_chart_state;
begin
 v_user := public.kw_token_user(p_token, 'chart'); -- kw-token-scope1
 insert into public.kw_chart_state(user_id) values (v_user) on conflict (user_id) do nothing;
 select * into s from public.kw_chart_state where user_id = v_user for update;
 if s.window_start < now() - interval '1 minute' then
  update public.kw_chart_state set window_start = now(), window_count = 1 where user_id = v_user returning * into s;
 else
  update public.kw_chart_state set window_count = window_count + 1 where user_id = v_user returning * into s;
 end if;
 return s;
end $$;
$f$;
  execute 'revoke all on function public.kw_chart_auth(text) from public, anon, authenticated';
 end if;
end $do$;

-- 3. 앱(로그인)용 --------------------------------------------------------------
create or replace function public.kw_token_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_th text; v_off text; v_ok boolean;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 select token_hash, legacy_off_hash into v_th, v_off from public.kw_collector where user_id = v_user;
 -- 인증 함수가 이 파일 버전인지(다른 SQL 재실행으로 예전으로 돌아갔는지)
 select bool_and(p.prosrc like '%kw-token-scope1%') into v_ok from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('kw_auth','bb_auth','kw_chart_auth');
 return jsonb_build_object(
  'legacy', v_th is not null and v_th is distinct from v_off,
  'auth_ok', coalesce(v_ok, false),
  'tokens', coalesce((select jsonb_agg(jsonb_build_object('purpose', t.purpose, 'scopes', to_jsonb(t.scopes), 'created_at', t.created_at, 'last_used_at', t.last_used_at) order by t.purpose)
    from public.kw_token t where t.user_id = v_user), '[]'::jsonb));
end $$;
revoke all on function public.kw_token_status() from public, anon;
grant execute on function public.kw_token_status() to authenticated;

-- 같은 용도로 다시 만들면 예전 그 용도 토큰은 즉시 폐기(교체). 앱은 sha256(토큰) 64자만 보냄.
create or replace function public.kw_token_register(p_purpose text, p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_hash text := lower(btrim(coalesce(p_hash, ''))); v_sc text[] := public.kw_token_scopes(p_purpose); v_ph text;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 if v_sc is null then raise exception 'invalid token purpose' using errcode = '22023'; end if;
 if v_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid token hash' using errcode = '22023'; end if;
 if exists (select 1 from public.kw_collector where token_hash = v_hash)
  or exists (select 1 from public.kw_token where token_hash = v_hash and not (user_id = v_user and purpose = p_purpose)) then
  raise exception 'token hash already in use' using errcode = '22023';
 end if;
 insert into public.kw_token(token_hash, user_id, purpose, scopes) values (v_hash, v_user, p_purpose, v_sc)
 on conflict (user_id, purpose) do update set token_hash = excluded.token_hash, scopes = excluded.scopes, created_at = now(), last_used_at = null;
 if not exists (select 1 from public.kw_collector where user_id = v_user) then
  v_ph := public.kw_token_placeholder();
  insert into public.kw_collector(user_id, token_hash, legacy_off_hash) values (v_user, v_ph, v_ph) on conflict (user_id) do nothing;
 end if;
 return public.kw_token_status();
end $$;
revoke all on function public.kw_token_register(text, text) from public, anon;
grant execute on function public.kw_token_register(text, text) to authenticated;

create or replace function public.kw_token_revoke(p_purpose text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid();
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 delete from public.kw_token where user_id = v_user and purpose = p_purpose;
 return public.kw_token_status();
end $$;
revoke all on function public.kw_token_revoke(text) from public, anon;
grant execute on function public.kw_token_revoke(text) to authenticated;

-- 레거시 폐기: 수집 상태(계좌 묶음·마지막 전송 등)는 그대로 두고 예전 토큰만 못 쓰게.
create or replace function public.kw_token_retire_legacy()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_ph text := public.kw_token_placeholder();
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 update public.kw_collector set token_hash = v_ph, legacy_off_hash = v_ph where user_id = v_user;
 return public.kw_token_status();
end $$;
revoke all on function public.kw_token_retire_legacy() from public, anon;
grant execute on function public.kw_token_retire_legacy() to authenticated;

commit;

-- 확인(선택, SQL Editor):
--   select purpose, scopes, created_at, last_used_at from public.kw_token;
--   select proname, prosrc like '%kw-token-scope1%' as scoped from pg_proc where proname in ('kw_auth','bb_auth','kw_chart_auth');
