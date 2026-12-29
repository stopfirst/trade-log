-- Trade Journal v144 (bybit1): 세 번째 일지 'Bybit 일지' + Bybit USDT 무기한 선물 체결 자동 수집 (Lightsail 수집기 → Supabase).
-- Supabase SQL Editor 에 통째로 붙여넣고 Run. cloud.sql · kiwoom-collector.sql 뒤에 실행. 다시 실행해도 안전(멱등).
-- security/harden-2026-11.sql 은 이 파일과 순서 상관없음(2026-12-29 harden 허용 목록에 bb_cursor·bb_push·bb_status 추가). 예전 harden 뒤라면 이 파일을 한 번 더 실행.
--
-- 하는 일
--  1. journal_cloud / journal_cloud_history 의 scope 에 'BYBIT' 추가(기존 행·값은 그대로, 제약 조건만 넓힘).
--     (2026-12-29) 공통 블록 = 다섯 범위 US·HL·BYBIT·LIGHTER·NAMUH 전부 — lighter1·namuh1 뒤에 이 파일을 다시 돌려도 Lighter·국내 주식 저장이 그대로 됨.
--     journal_cas / journal_restore 가 'BYBIT' 를 받음. Bybit 일지 저장본 = 앱 내부 형식(trade-journal-hyperliquid · USDC 단위 표기)
--     + 표식 payload.v144j = 'bybit'. HL·미국 주식 저장본에는 이 표식이 있으면 거부(일지가 섞이지 않게).
--  2. Bybit 수집 테이블(앱은 자기 행만 읽기 · RLS): bybit_fills(체결 + 거래 로그 size·cashFlow), bybit_funding(펀딩 정산),
--     bybit_days(UTC 하루 마감 계좌 가치, 손실 한도 분모). 서버 상태 bb_state 는 bb_status() 로만 보임.
--  3. 수집기 함수(anon 키 + 수집기 토큰): bb_cursor(토큰) · bb_push(토큰, 묶음).
--     토큰 = 키움 수집기와 같은 'kwc_…'(kw_collector 의 sha256 으로 사용자 확인). 쓰기 한도는 키움과 따로(분당 120).
--     Bybit API 키·비밀키는 Supabase 로 오지 않음(Lightsail .env 에만). UID 는 sha256('bybit:'+uid) 앞 16자만 저장.
--  4. 앱 함수(로그인): bb_status().
-- 지우는 것 없음: 기존 테이블·행·함수(키움·HL·알림)는 건드리지 않음(journal_cas/journal_restore 만 같은 동작 + 다섯 범위 공통 블록으로 교체).
begin;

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

-- 2. 수집 테이블 -------------------------------------------------------------------------
create table if not exists public.bb_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 uid_hash text check (uid_hash ~ '^[0-9a-f]{16}$'),
 exec_cursor bigint not null default 0 check (exec_cursor >= 0),
 log_cursor bigint not null default 0 check (log_cursor >= 0),
 backfill_from bigint check (backfill_from is null or backfill_from > 0),
 equity numeric, wallet numeric, upl numeric, total_equity numeric, equity_at bigint,
 positions jsonb,
 last_push_at timestamptz, last_seen_at timestamptz, last_info jsonb,
 push_count bigint not null default 0,
 window_start timestamptz not null default now(), window_count integer not null default 0,
 last_reject text, last_reject_at timestamptz,
 created_at timestamptz not null default now()
);

create sequence if not exists public.bybit_seq;

create table if not exists public.bybit_fills (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 exec_id text not null check (exec_id ~ '^[A-Za-z0-9_-]{1,64}$'),
 exec_time bigint not null check (exec_time > 0),
 symbol text not null check (symbol ~ '^[A-Z0-9]{1,30}USDT$'),
 raw jsonb not null,
 log jsonb,
 seq bigint not null default nextval('public.bybit_seq'),
 inserted_at timestamptz not null default now(),
 unique (user_id, exec_id)
);
create index if not exists bybit_fills_user_seq on public.bybit_fills(user_id, seq);

create table if not exists public.bybit_funding (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 fkey text not null check (fkey ~ '^[A-Z0-9]{1,30}USDT:[0-9]{1,16}$'),
 tx_time bigint not null check (tx_time > 0),
 symbol text not null check (symbol ~ '^[A-Z0-9]{1,30}USDT$'),
 raw jsonb not null,
 seq bigint not null default nextval('public.bybit_seq'),
 inserted_at timestamptz not null default now(),
 unique (user_id, fkey)
);
create index if not exists bybit_funding_user_seq on public.bybit_funding(user_id, seq);

-- UTC 하루 마감 계좌 가치(USDT equity). day D = D+1 00:00 UTC 뒤 처음 받은 값(30분 안이면 close, 늦으면 approx).
create table if not exists public.bybit_days (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 value numeric not null check (value >= 0),
 source text not null check (source in ('close','approx')),
 captured_at timestamptz not null default now(),
 detail jsonb not null default '{}'::jsonb,
 primary key (user_id, day)
);

alter table public.bb_state enable row level security;
alter table public.bybit_fills enable row level security;
alter table public.bybit_funding enable row level security;
alter table public.bybit_days enable row level security;
revoke all on public.bb_state, public.bybit_fills, public.bybit_funding, public.bybit_days from public, anon, authenticated;
revoke all on sequence public.bybit_seq from public, anon, authenticated;
grant select on public.bybit_fills, public.bybit_funding, public.bybit_days to authenticated;
drop policy if exists bybit_fills_own_select on public.bybit_fills;
create policy bybit_fills_own_select on public.bybit_fills for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists bybit_funding_own_select on public.bybit_funding;
create policy bybit_funding_own_select on public.bybit_funding for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists bybit_days_own_select on public.bybit_days;
create policy bybit_days_own_select on public.bybit_days for select to authenticated using (user_id = (select auth.uid()));
-- bb_state: grant·정책 없음. 앱은 bb_status() 로만.

-- 3. 내부 도우미 ---------------------------------------------------------------------------
create or replace function public.bb_dec(v jsonb, p_signed boolean default true)
returns boolean language sql immutable set search_path='' as $$
 select jsonb_typeof(v) = 'string' and (v #>> '{}') ~ (case when p_signed then '^-?[0-9]{1,15}(\.[0-9]{1,18})?$' else '^[0-9]{1,15}(\.[0-9]{1,18})?$' end)
$$;
revoke all on function public.bb_dec(jsonb, boolean) from public, anon, authenticated;

create or replace function public.bb_ms(v jsonb)
returns boolean language sql stable set search_path='' as $$
 select jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^[0-9]{12,14}$'
   and (v #>> '{}')::bigint > 1262304000000 and (v #>> '{}')::bigint < (extract(epoch from now()) * 1000)::bigint + 600000
$$;
revoke all on function public.bb_ms(jsonb) from public, anon, authenticated;

-- 토큰 → bb_state 행(없으면 만듦) + 분당 한도(키움 kw_collector 창과 별개). 토큰이 없거나 틀리면 예외.
create or replace function public.bb_auth(p_token text)
returns public.bb_state language plpgsql security definer set search_path='' as $$
declare v_user uuid; s public.bb_state;
begin
 if p_token is null or p_token !~ '^kwc_[A-Za-z0-9_-]{43}$' then
  raise exception 'invalid collector token' using errcode = '28000';
 end if;
 select c.user_id into v_user from public.kw_collector c where c.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
 if v_user is null then raise exception 'invalid collector token' using errcode = '28000'; end if;
 insert into public.bb_state(user_id) values (v_user) on conflict (user_id) do nothing;
 select * into s from public.bb_state where user_id = v_user for update;
 if s.window_start < now() - interval '1 minute' then
  update public.bb_state set window_start = now(), window_count = 1 where user_id = v_user returning * into s;
 else
  update public.bb_state set window_count = window_count + 1 where user_id = v_user returning * into s;
 end if;
 return s;
end $$;
revoke all on function public.bb_auth(text) from public, anon, authenticated;

create or replace function public.bb_reject(p_user uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 update public.bb_state set last_reject = left(p_reason, 120), last_reject_at = now(), last_seen_at = now() where user_id = p_user;
 return jsonb_build_object('ok', false, 'error', left(p_reason, 120));
end $$;
revoke all on function public.bb_reject(uuid, text) from public, anon, authenticated;

-- 체결 1건 검사: 이유(문자열) 또는 null
create or replace function public.bb_check_fill(f jsonb)
returns text language plpgsql stable set search_path='' as $$
declare e jsonb := f->'exec'; l jsonb := f->'log'; k text;
begin
 if jsonb_typeof(f) is distinct from 'object' or jsonb_typeof(e) is distinct from 'object' then return 'fill_not_object'; end if;
 for k in select jsonb_object_keys(f) loop if k not in ('exec','log') then return 'fill_unknown_key'; end if; end loop;
 for k in select jsonb_object_keys(e) loop
  if k not in ('execId','orderId','orderLinkId','symbol','side','execPrice','execQty','execFee','feeRate','execType','execTime','isMaker','closedSize','orderType','stopOrderType','createType','markPrice','seq','feeCurrency') then return 'exec_unknown_key'; end if;
 end loop;
 if jsonb_typeof(e->'execId') is distinct from 'string' or (e->>'execId') !~ '^[A-Za-z0-9_-]{1,64}$' then return 'bad_exec_id'; end if;
 if jsonb_typeof(e->'symbol') is distinct from 'string' or (e->>'symbol') !~ '^[A-Z0-9]{1,30}USDT$' then return 'bad_symbol'; end if;
 if (e->>'side') is null or (e->>'side') not in ('Buy','Sell') then return 'bad_side'; end if;
 if (e->>'execType') is null or (e->>'execType') not in ('Trade','BustTrade','AdlTrade') then return 'bad_exec_type'; end if;
 if not public.bb_ms(e->'execTime') then return 'bad_exec_time'; end if;
 if not public.bb_dec(e->'execPrice', false) or not public.bb_dec(e->'execQty', false) or not public.bb_dec(e->'execFee', true) then return 'bad_exec_number'; end if;
 if (e->>'execPrice')::numeric <= 0 or (e->>'execQty')::numeric <= 0 then return 'bad_exec_number'; end if;
 if e ? 'orderId' and (jsonb_typeof(e->'orderId') is distinct from 'string' or length(e->>'orderId') > 64) then return 'bad_order_id'; end if;
 if l is not null and jsonb_typeof(l) <> 'null' then
  if jsonb_typeof(l) <> 'object' then return 'log_not_object'; end if;
  for k in select jsonb_object_keys(l) loop
   if k not in ('size','cashFlow','fee','change','qty','tradePrice','transactionTime','side') then return 'log_unknown_key'; end if;
  end loop;
  if not public.bb_dec(l->'size', true) or not public.bb_dec(l->'cashFlow', true) then return 'bad_log_number'; end if;
  if l ? 'fee' and not public.bb_dec(l->'fee', true) then return 'bad_log_number'; end if;
 end if;
 return null;
end $$;
revoke all on function public.bb_check_fill(jsonb) from public, anon, authenticated;

create or replace function public.bb_check_funding(f jsonb)
returns text language plpgsql stable set search_path='' as $$
declare k text;
begin
 if jsonb_typeof(f) is distinct from 'object' then return 'funding_not_object'; end if;
 for k in select jsonb_object_keys(f) loop
  if k not in ('symbol','transactionTime','funding','size','feeRate','tradePrice','side','cashBalance') then return 'funding_unknown_key'; end if;
 end loop;
 if jsonb_typeof(f->'symbol') is distinct from 'string' or (f->>'symbol') !~ '^[A-Z0-9]{1,30}USDT$' then return 'bad_symbol'; end if;
 if not public.bb_ms(f->'transactionTime') then return 'bad_funding_time'; end if;
 if not public.bb_dec(f->'funding', true) or not public.bb_dec(f->'size', true) then return 'bad_funding_number'; end if;
 return null;
end $$;
revoke all on function public.bb_check_funding(jsonb) from public, anon, authenticated;

-- 4. 수집기 함수 -------------------------------------------------------------------------------
create or replace function public.bb_cursor(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.bb_state;
begin
 s := public.bb_auth(p_token);
 if s.window_count > 120 then return public.bb_reject(s.user_id, 'rate_limited'); end if;
 update public.bb_state set last_seen_at = now() where user_id = s.user_id;
 return jsonb_build_object('ok', true, 'version', 1, 'uid_hash', s.uid_hash, 'exec_cursor', s.exec_cursor, 'log_cursor', s.log_cursor,
  'backfill_from', s.backfill_from, 'equity_at', s.equity_at);
end $$;
revoke all on function public.bb_cursor(text) from public;
grant execute on function public.bb_cursor(text) to anon, authenticated;

-- p_payload = {v:1, uid_hash, fills:[{exec,log}], funding:[…], exec_cursor, log_cursor, backfill_from?, equity?:{equity,wallet,upl,total,asOf}, positions?:[…], info?:{…}}
create or replace function public.bb_push(p_token text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.bb_state; f jsonb; v_reason text; n_f int := 0; n_u int := 0; n_g int := 0; v_rows int;
 v_eq jsonb; v_asof bigint; v_new_day date; v_old_day date; v_mid bigint; k text;
begin
 s := public.bb_auth(p_token);
 if s.window_count > 120 then return public.bb_reject(s.user_id, 'rate_limited'); end if;
 if jsonb_typeof(p_payload) is distinct from 'object' then return public.bb_reject(s.user_id, 'payload_not_object'); end if;
 if octet_length(p_payload::text) > 2000000 then return public.bb_reject(s.user_id, 'payload_too_large'); end if;
 for k in select jsonb_object_keys(p_payload) loop
  if k not in ('v','uid_hash','fills','funding','exec_cursor','log_cursor','backfill_from','equity','positions','info') then return public.bb_reject(s.user_id, 'unknown_key'); end if;
 end loop;
 if p_payload->'v' is distinct from '1'::jsonb then return public.bb_reject(s.user_id, 'bad_version'); end if;
 if jsonb_typeof(p_payload->'uid_hash') is distinct from 'string' or (p_payload->>'uid_hash') !~ '^[0-9a-f]{16}$' then return public.bb_reject(s.user_id, 'bad_uid_hash'); end if;
 if s.uid_hash is not null and s.uid_hash <> p_payload->>'uid_hash' then return public.bb_reject(s.user_id, 'account_mismatch'); end if;
 if jsonb_typeof(coalesce(p_payload->'fills','[]'::jsonb)) <> 'array' or jsonb_typeof(coalesce(p_payload->'funding','[]'::jsonb)) <> 'array' then return public.bb_reject(s.user_id, 'bad_lists'); end if;
 if jsonb_array_length(coalesce(p_payload->'fills','[]'::jsonb)) > 1000 or jsonb_array_length(coalesce(p_payload->'funding','[]'::jsonb)) > 1000 then return public.bb_reject(s.user_id, 'too_many_rows'); end if;
 for k in select x from unnest(array['exec_cursor','log_cursor','backfill_from']) x loop
  if p_payload ? k and jsonb_typeof(p_payload->k) <> 'null' and (jsonb_typeof(p_payload->k) <> 'number' or (p_payload->>k) !~ '^[0-9]{1,14}$'
     or (p_payload->>k)::bigint > (extract(epoch from now()) * 1000)::bigint + 600000) then return public.bb_reject(s.user_id, 'bad_cursor'); end if;
 end loop;
 for f in select value from jsonb_array_elements(coalesce(p_payload->'fills','[]'::jsonb)) loop
  v_reason := public.bb_check_fill(f); if v_reason is not null then return public.bb_reject(s.user_id, v_reason); end if;
 end loop;
 for f in select value from jsonb_array_elements(coalesce(p_payload->'funding','[]'::jsonb)) loop
  v_reason := public.bb_check_funding(f); if v_reason is not null then return public.bb_reject(s.user_id, v_reason); end if;
 end loop;
 v_eq := p_payload->'equity';
 if v_eq is not null and jsonb_typeof(v_eq) <> 'null' then
  if jsonb_typeof(v_eq) <> 'object' or not public.bb_dec(v_eq->'equity', true) or not public.bb_dec(v_eq->'wallet', true)
     or not public.bb_dec(v_eq->'upl', true) or (v_eq ? 'total' and not public.bb_dec(v_eq->'total', true))
     or jsonb_typeof(v_eq->'asOf') <> 'number' or (v_eq->>'asOf') !~ '^[0-9]{12,14}$' then return public.bb_reject(s.user_id, 'bad_equity'); end if;
  v_asof := (v_eq->>'asOf')::bigint;
  if v_asof > (extract(epoch from now()) * 1000)::bigint + 600000 or v_asof < (extract(epoch from now()) * 1000)::bigint - 3600000 then return public.bb_reject(s.user_id, 'equity_as_of_out_of_range'); end if;
 end if;
 if p_payload ? 'positions' and jsonb_typeof(p_payload->'positions') not in ('array','null') then return public.bb_reject(s.user_id, 'bad_positions'); end if;
 if jsonb_typeof(p_payload->'positions') = 'array' and (jsonb_array_length(p_payload->'positions') > 200 or octet_length((p_payload->'positions')::text) > 100000) then return public.bb_reject(s.user_id, 'bad_positions'); end if;
 if p_payload ? 'info' and (jsonb_typeof(p_payload->'info') <> 'object' or octet_length((p_payload->'info')::text) > 2000) then return public.bb_reject(s.user_id, 'bad_info'); end if;

 -- 체결: 새 것은 넣고, 거래 로그(log)가 늦게 온 것만 채움(그때 seq 새로 → 앱이 다시 읽음)
 for f in select value from jsonb_array_elements(coalesce(p_payload->'fills','[]'::jsonb)) loop
  insert into public.bybit_fills as t (user_id, exec_id, exec_time, symbol, raw, log)
  values (s.user_id, f->'exec'->>'execId', (f->'exec'->>'execTime')::bigint, f->'exec'->>'symbol', f->'exec',
          case when jsonb_typeof(f->'log') = 'object' then f->'log' else null end)
  on conflict (user_id, exec_id) do update set log = excluded.log, seq = nextval('public.bybit_seq')
   where t.log is null and excluded.log is not null;
  get diagnostics v_rows = row_count;
  if v_rows > 0 then
   if exists (select 1 from public.bybit_fills x where x.user_id = s.user_id and x.exec_id = f->'exec'->>'execId' and x.inserted_at < now()) then n_u := n_u + 1; else n_f := n_f + 1; end if;
  end if;
 end loop;
 for f in select value from jsonb_array_elements(coalesce(p_payload->'funding','[]'::jsonb)) loop
  insert into public.bybit_funding (user_id, fkey, tx_time, symbol, raw)
  values (s.user_id, (f->>'symbol') || ':' || (f->>'transactionTime'), (f->>'transactionTime')::bigint, f->>'symbol', f)
  on conflict (user_id, fkey) do nothing;
  get diagnostics v_rows = row_count; n_g := n_g + v_rows;
 end loop;

 -- 계좌 가치 + UTC 하루 마감(첫 표본이 새 UTC 날짜면 지난 날 마감)
 if v_eq is not null and jsonb_typeof(v_eq) = 'object' then
  if s.equity_at is not null and v_asof > s.equity_at then
   v_old_day := (to_timestamp(s.equity_at / 1000.0) at time zone 'UTC')::date;
   v_new_day := (to_timestamp(v_asof / 1000.0) at time zone 'UTC')::date;
   if v_new_day > v_old_day then
    v_mid := (extract(epoch from (v_new_day::timestamp at time zone 'UTC')) * 1000)::bigint;
    insert into public.bybit_days (user_id, day, value, source, captured_at, detail)
    values (s.user_id, v_new_day - 1, (v_eq->>'equity')::numeric, case when v_asof - v_mid <= 1800000 then 'close' else 'approx' end,
            to_timestamp(v_asof / 1000.0), jsonb_build_object('wallet', v_eq->'wallet', 'upl', v_eq->'upl', 'total', v_eq->'total', 'asOf', v_asof, 'prevAt', s.equity_at))
    on conflict (user_id, day) do nothing;
   end if;
  end if;
  if s.equity_at is null or v_asof >= s.equity_at then
   update public.bb_state set equity = (v_eq->>'equity')::numeric, wallet = (v_eq->>'wallet')::numeric, upl = (v_eq->>'upl')::numeric,
    total_equity = case when v_eq ? 'total' then (v_eq->>'total')::numeric else null end, equity_at = v_asof where user_id = s.user_id;
  end if;
 end if;

 update public.bb_state set
  uid_hash = p_payload->>'uid_hash',
  exec_cursor = greatest(exec_cursor, coalesce((p_payload->>'exec_cursor')::bigint, 0)),
  log_cursor = greatest(log_cursor, coalesce((p_payload->>'log_cursor')::bigint, 0)),
  backfill_from = coalesce(backfill_from, (p_payload->>'backfill_from')::bigint),
  positions = case when jsonb_typeof(p_payload->'positions') = 'array' then p_payload->'positions' else positions end,
  last_info = case when p_payload ? 'info' then p_payload->'info' else last_info end,
  last_seen_at = now(), last_push_at = case when n_f + n_u + n_g > 0 then now() else last_push_at end,
  push_count = push_count + n_f + n_u + n_g, last_reject = null, last_reject_at = null
 where user_id = s.user_id;
 return jsonb_build_object('ok', true, 'fills', n_f, 'logs', n_u, 'funding', n_g);
end $$;
revoke all on function public.bb_push(text, jsonb) from public;
grant execute on function public.bb_push(text, jsonb) to anon, authenticated;

-- 5. 앱 함수 --------------------------------------------------------------------------------------
create or replace function public.bb_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid := auth.uid(); s record;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 select * into s from public.bb_state where user_id = v_user;
 if not found then
  return jsonb_build_object('version', 1, 'registered', exists (select 1 from public.kw_collector c where c.user_id = v_user), 'collector', false);
 end if;
 return jsonb_build_object('version', 1,
  'registered', exists (select 1 from public.kw_collector c where c.user_id = v_user), 'collector', true,
  'uid_hash', s.uid_hash, 'exec_cursor', s.exec_cursor, 'log_cursor', s.log_cursor, 'backfill_from', s.backfill_from,
  'equity', s.equity::text, 'wallet', s.wallet::text, 'upl', s.upl::text, 'total_equity', s.total_equity::text, 'equity_at', s.equity_at,
  'positions', s.positions, 'last_push_at', s.last_push_at, 'last_seen_at', s.last_seen_at, 'last_info', s.last_info,
  'last_reject', s.last_reject, 'last_reject_at', s.last_reject_at,
  'fills_count', (select count(*) from public.bybit_fills f where f.user_id = v_user),
  'funding_count', (select count(*) from public.bybit_funding f where f.user_id = v_user),
  'max_fill_seq', (select coalesce(max(f.seq), 0) from public.bybit_fills f where f.user_id = v_user),
  'max_funding_seq', (select coalesce(max(f.seq), 0) from public.bybit_funding f where f.user_id = v_user),
  'days_count', (select count(*) from public.bybit_days d where d.user_id = v_user));
end $$;
revoke all on function public.bb_status() from public, anon;
grant execute on function public.bb_status() to authenticated;
commit;

-- 확인(선택, SQL Editor):
--   select user_id, uid_hash, exec_cursor, log_cursor, equity, equity_at, last_seen_at, last_reject from public.bb_state;
--   select count(*) from public.bybit_fills;  select * from public.bybit_days order by day desc limit 5;
