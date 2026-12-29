-- Trade Journal v173 (namuh1): 일지 '국내 주식'(나무증권·NH투자증권) — 클라우드 저장(scope NAMUH) + 나무 수집기 테이블.
-- Supabase SQL Editor 에 통째로 붙여넣고 Run. cloud.sql 뒤에 실행(다른 파일과는 순서 상관없음).
-- 다시 실행해도 안전(멱등). 지우는 것 없음(기존 행·값 그대로).
-- security/harden-2026-11.sql 과 순서 상관없음(2026-12-29 harden 허용 목록에 nh_* 추가). 예전 harden(2026-12-29 전 파일)을 이 파일 뒤에 돌렸다면 이 파일을 한 번 더 실행.
-- (2026-12-29) journal 부분은 cloud.sql·bybit1.sql·lighter1.sql 과 같은 공통 블록 — 그 파일들을 뒤에 다시 돌려도 NAMUH 가 빠지지 않음.
--
-- 하는 일
--  1. journal_cloud / journal_cloud_history 의 scope 에 'NAMUH' 추가(제약만 넓힘: US·HL·BYBIT·LIGHTER·NAMUH).
--     journal_cas / journal_restore 가 'NAMUH' 를 받음. 국내 주식 일지 저장본 = 앱 내부 형식(trade-journal-usd · 내부 통화 표기 USD, 실제 금액은 원)
--     + 표식 payload.v144j = 'namuh'. 다른 범위에 이 표식이 있으면 거부(일지가 섞이지 않게). 기존 범위 동작은 그대로.
--  2. 나무 수집기(Lightsail, cloud/namuh-collector)용:
--     nh_collector(토큰 해시·상태, 사용자당 1행) · nh_snapshots(사용자·주문일당 1행, 수집기 스냅샷 jsonb) · nh_days(장 마감 잔액, 한국 날짜).
--     수집기는 publishable 키 + 자기 토큰(kwc_… 형식, 앱이 만들고 sha256 만 저장)으로 nh_push / nh_heartbeat / nh_push_balance 만 부름.
--     앱(로그인)은 nh_snapshots·nh_days 를 자기 행만 읽고(RLS), 토큰은 nh_register_token / nh_revoke_token 으로 관리. 나무 앱키·계좌번호는 여기 안 옴(계좌는 16자리 해시만).
-- 이 SQL 을 실행하기 전에는 국내 주식 일지가 이 기기에만 저장되고(클라우드 저장 'invalid scope'), 수집 패널은 '함수 없음'으로 보여요.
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

-- 2. 나무 수집기 ---------------------------------------------------------------------------
create table if not exists public.nh_collector (
 user_id uuid primary key references auth.users(id) on delete cascade,
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
 account text check (account ~ '^[0-9a-f]{16}$'),
 created_at timestamptz not null default now(),
 last_push_at timestamptz,
 last_seen_at timestamptz,
 last_info jsonb,
 push_count bigint not null default 0,
 window_start timestamptz not null default now(),
 window_count integer not null default 0,
 last_reject text,
 last_reject_at timestamptz
);
create sequence if not exists public.nh_snapshot_seq;
create table if not exists public.nh_snapshots (
 user_id uuid not null references auth.users(id) on delete cascade,
 order_date date not null,
 account text not null check (account ~ '^[0-9a-f]{16}$'),
 as_of bigint not null check (as_of > 0),
 snapshot jsonb not null,
 seq bigint not null default nextval('public.nh_snapshot_seq'),
 updated_at timestamptz not null default now(),
 primary key (user_id, order_date)
);
create index if not exists nh_snapshots_user_seq on public.nh_snapshots(user_id, seq);
create table if not exists public.nh_days (
 user_id uuid not null references auth.users(id) on delete cascade,
 day date not null,
 value numeric not null check (abs(value) < 1000000000000000),
 source text not null check (source in ('close','approx')),
 captured_at timestamptz not null default now(),
 detail jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object'),
 primary key (user_id, day)
);

alter table public.nh_collector enable row level security;
alter table public.nh_snapshots enable row level security;
alter table public.nh_days enable row level security;
revoke all on public.nh_collector, public.nh_snapshots, public.nh_days from public, anon, authenticated;
revoke all on sequence public.nh_snapshot_seq from public, anon, authenticated;
grant select on public.nh_snapshots, public.nh_days to authenticated;
drop policy if exists nh_snapshots_own_select on public.nh_snapshots;
create policy nh_snapshots_own_select on public.nh_snapshots for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists nh_days_own_select on public.nh_days;
create policy nh_days_own_select on public.nh_days for select to authenticated using (user_id = (select auth.uid()));

-- 스냅샷 모양 검사(수집기 namuh.mjs 가 만드는 모양). 앱이 내용을 다시 검사함.
create or replace function public.nh_check_snapshot(s jsonb)
returns text language plpgsql stable set search_path='' as $$
declare v_date date; v_asof numeric; k text;
begin
 if s is null or jsonb_typeof(s) <> 'object' then return 'snapshot_not_object'; end if;
 for k in select jsonb_object_keys(s) loop
  if k not in ('version','journalVersion','realized','source','account','orderDate','asOf','executionImport','orders','positions','summary','warnings','collector') then return 'unknown_key'; end if;
 end loop;
 if s->'journalVersion' is distinct from '1'::jsonb or s->'source' is distinct from '"namuh"'::jsonb or s->'executionImport' is distinct from 'false'::jsonb then return 'not_namuh_journal_v1'; end if;
 if jsonb_typeof(s->'account') is distinct from 'string' or (s->>'account') !~ '^[0-9a-f]{16}$' then return 'bad_account'; end if;
 if jsonb_typeof(s->'orderDate') is distinct from 'string' or (s->>'orderDate') !~ '^\d{4}-\d{2}-\d{2}$' then return 'bad_order_date'; end if;
 begin v_date := (s->>'orderDate')::date; exception when others then return 'bad_order_date'; end;
 if to_char(v_date,'YYYY-MM-DD') <> s->>'orderDate' then return 'bad_order_date'; end if;
 if v_date < current_date - 400 or v_date > current_date + 2 then return 'order_date_out_of_range'; end if;
 if jsonb_typeof(s->'asOf') is distinct from 'number' or (s->>'asOf') !~ '^[0-9]{1,15}$' then return 'bad_as_of'; end if;
 v_asof := (s->>'asOf')::numeric;
 if v_asof > (extract(epoch from now()) * 1000) + 600000 or v_asof < (extract(epoch from now()) * 1000) - 3 * 86400000 then return 'as_of_out_of_range'; end if;
 if jsonb_typeof(s->'realized') is distinct from 'object' or jsonb_typeof(s->'realized'->'rows') is distinct from 'array'
    or s->'realized'->'currency' is distinct from '"KRW"'::jsonb or s->'realized'->'apiId' is distinct from '"periodPnlDetail"'::jsonb
    or jsonb_typeof(s->'realized'->'reportedTotal') is distinct from 'string' then return 'bad_realized'; end if;
 if jsonb_typeof(s->'orders') is distinct from 'array' or jsonb_typeof(s->'positions') is distinct from 'array' then return 'bad_lists'; end if;
 if jsonb_typeof(s->'summary') is distinct from 'object' or s->'summary'->'currency' is distinct from '"KRW"'::jsonb then return 'bad_summary'; end if;
 if s ? 'warnings' and jsonb_typeof(s->'warnings') is distinct from 'array' then return 'bad_warnings'; end if;
 if jsonb_array_length(s->'orders') > 5000 or jsonb_array_length(s->'positions') > 2000 or jsonb_array_length(s->'realized'->'rows') > 2000
    or (s ? 'warnings' and jsonb_array_length(s->'warnings') > 50) then return 'too_many_rows'; end if;
 if exists (select 1 from jsonb_array_elements(s->'orders') e where jsonb_typeof(e) <> 'object' or e->'orderDate' is distinct from s->'orderDate' or e->'currency' is distinct from '"KRW"'::jsonb) then return 'bad_order_row'; end if;
 if exists (select 1 from jsonb_array_elements(s->'realized'->'rows') e where jsonb_typeof(e) <> 'object' or e->'date' is distinct from s->'orderDate' or e->'currency' is distinct from '"KRW"'::jsonb) then return 'bad_realized_row'; end if;
 if exists (select 1 from jsonb_array_elements(s->'positions') e where jsonb_typeof(e) <> 'object' or e->'currency' is distinct from '"KRW"'::jsonb or jsonb_typeof(e->'symbol') is distinct from 'string') then return 'bad_position_row'; end if;
 return null;
end $$;
revoke all on function public.nh_check_snapshot(jsonb) from public, anon, authenticated;

create or replace function public.nh_auth(p_token text)
returns public.nh_collector language plpgsql security definer set search_path='' as $$
declare c public.nh_collector;
begin
 if p_token is null or p_token !~ '^kwc_[A-Za-z0-9_-]{43}$' then raise exception 'invalid collector token' using errcode = '28000'; end if;
 select * into c from public.nh_collector where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
 if not found then raise exception 'invalid collector token' using errcode = '28000'; end if;
 if c.window_start < now() - interval '1 minute' then
  update public.nh_collector set window_start = now(), window_count = 1 where user_id = c.user_id returning * into c;
 else
  update public.nh_collector set window_count = window_count + 1 where user_id = c.user_id returning * into c;
 end if;
 return c;
end $$;
revoke all on function public.nh_auth(text) from public, anon, authenticated;

create or replace function public.nh_reject(p_user uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 update public.nh_collector set last_reject = left(p_reason, 120), last_reject_at = now(), last_seen_at = now() where user_id = p_user;
 return jsonb_build_object('ok', false, 'error', left(p_reason, 120));
end $$;
revoke all on function public.nh_reject(uuid, text) from public, anon, authenticated;

create or replace function public.nh_push(p_token text, p_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.nh_collector; v_reason text; v_rows int; v_seq bigint;
begin
 c := public.nh_auth(p_token);
 if c.window_count > 60 then return public.nh_reject(c.user_id, 'rate_limited'); end if;
 if octet_length(coalesce(p_snapshot::text, '')) > 1500000 then return public.nh_reject(c.user_id, 'payload_too_large'); end if;
 v_reason := public.nh_check_snapshot(p_snapshot);
 if v_reason is not null then return public.nh_reject(c.user_id, v_reason); end if;
 if c.account is not null and c.account <> p_snapshot->>'account' then return public.nh_reject(c.user_id, 'account_mismatch'); end if;
 if exists (select 1 from public.nh_snapshots s where s.user_id = c.user_id and s.account <> p_snapshot->>'account') then return public.nh_reject(c.user_id, 'account_mismatch_existing_rows'); end if;
 insert into public.nh_snapshots as t (user_id, order_date, account, as_of, snapshot)
 values (c.user_id, (p_snapshot->>'orderDate')::date, p_snapshot->>'account', (p_snapshot->>'asOf')::bigint, p_snapshot)
 on conflict (user_id, order_date) do update set
  account = excluded.account, as_of = excluded.as_of, snapshot = excluded.snapshot, seq = nextval('public.nh_snapshot_seq'), updated_at = now()
 where t.as_of < excluded.as_of
 returning t.seq into v_seq;
 get diagnostics v_rows = row_count;
 update public.nh_collector set account = p_snapshot->>'account', last_seen_at = now(),
  last_push_at = case when v_rows > 0 then now() else last_push_at end, push_count = push_count + v_rows, last_reject = null, last_reject_at = null
 where user_id = c.user_id;
 return jsonb_build_object('ok', true, 'stored', v_rows > 0, 'seq', v_seq);
end $$;
revoke all on function public.nh_push(text, jsonb) from public;
grant execute on function public.nh_push(text, jsonb) to anon, authenticated;

create or replace function public.nh_heartbeat(p_token text, p_info jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.nh_collector;
begin
 c := public.nh_auth(p_token);
 if c.window_count > 60 then return public.nh_reject(c.user_id, 'rate_limited'); end if;
 if p_info is null or jsonb_typeof(p_info) <> 'object' or octet_length(p_info::text) > 2000 then return public.nh_reject(c.user_id, 'bad_heartbeat'); end if;
 update public.nh_collector set last_seen_at = now(), last_info = p_info where user_id = c.user_id;
 return jsonb_build_object('ok', true);
end $$;
revoke all on function public.nh_heartbeat(text, jsonb) from public;
grant execute on function public.nh_heartbeat(text, jsonb) to anon, authenticated;

-- 장 마감 잔액(한국 날짜). 하루 첫 'close' 값이 이김(재시작해도 안 덮음).
create or replace function public.nh_push_balance(p_token text, p_day date, p_value numeric, p_detail jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.nh_collector; v_today date := (now() at time zone 'Asia/Seoul')::date; v_rows int;
begin
 c := public.nh_auth(p_token);
 if c.window_count > 60 then return public.nh_reject(c.user_id, 'rate_limited'); end if;
 if p_day is null or p_day < v_today - 3 or p_day > v_today + 1 then return public.nh_reject(c.user_id, 'balance_day_out_of_range'); end if;
 if p_value is null or p_value < 0 or p_value >= 1000000000000000 or scale(p_value) > 2 then return public.nh_reject(c.user_id, 'balance_bad_value'); end if;
 if p_detail is null or jsonb_typeof(p_detail) <> 'object' or octet_length(p_detail::text) > 4000 then return public.nh_reject(c.user_id, 'balance_bad_detail'); end if;
 if jsonb_typeof(p_detail->'account') is distinct from 'string' or (p_detail->>'account') !~ '^[0-9a-f]{16}$' then return public.nh_reject(c.user_id, 'balance_bad_account'); end if;
 if c.account is not null and c.account <> p_detail->>'account' then return public.nh_reject(c.user_id, 'account_mismatch'); end if;
 insert into public.nh_days as t (user_id, day, value, source, captured_at, detail)
 values (c.user_id, p_day, p_value, 'close', now(), p_detail)
 on conflict (user_id, day) do update set value = excluded.value, source = excluded.source, captured_at = excluded.captured_at, detail = excluded.detail
 where t.source <> 'close';
 get diagnostics v_rows = row_count;
 update public.nh_collector set last_seen_at = now() where user_id = c.user_id;
 return jsonb_build_object('ok', true, 'stored', v_rows > 0);
end $$;
revoke all on function public.nh_push_balance(text, date, numeric, jsonb) from public;
grant execute on function public.nh_push_balance(text, date, numeric, jsonb) to anon, authenticated;

-- 앱(로그인 사용자)용: 상태 · 토큰 등록/해제 · 스냅샷 비우기(계좌를 바꿀 때만)
create or replace function public.nh_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid := auth.uid(); c record; v_latest record;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 select order_date, as_of into v_latest from public.nh_snapshots where user_id = v_user order by as_of desc limit 1;
 select * into c from public.nh_collector where user_id = v_user;
 if not found then
  return jsonb_build_object('registered', false, 'snapshot_count', (select count(*) from public.nh_snapshots s where s.user_id = v_user),
   'latest_date', v_latest.order_date, 'latest_as_of', v_latest.as_of);
 end if;
 return jsonb_build_object('registered', true, 'created_at', c.created_at, 'last_push_at', c.last_push_at, 'last_seen_at', c.last_seen_at, 'last_info', c.last_info,
  'account', c.account, 'push_count', c.push_count, 'last_reject', c.last_reject, 'last_reject_at', c.last_reject_at,
  'snapshot_count', (select count(*) from public.nh_snapshots s where s.user_id = v_user), 'latest_date', v_latest.order_date, 'latest_as_of', v_latest.as_of,
  'max_seq', (select coalesce(max(s.seq), 0) from public.nh_snapshots s where s.user_id = v_user));
end $$;
revoke all on function public.nh_status() from public, anon;
grant execute on function public.nh_status() to authenticated;

create or replace function public.nh_register_token(p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_hash text := lower(btrim(coalesce(p_hash, '')));
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 if v_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid token hash' using errcode = '22023'; end if;
 if exists (select 1 from public.nh_collector where token_hash = v_hash and user_id <> v_user) then raise exception 'token hash already in use' using errcode = '22023'; end if;
 insert into public.nh_collector(user_id, token_hash) values (v_user, v_hash)
 on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now(), account = null, last_push_at = null, last_seen_at = null, last_info = null,
  push_count = 0, window_start = now(), window_count = 0, last_reject = null, last_reject_at = null;
 return public.nh_status();
end $$;
revoke all on function public.nh_register_token(text) from public, anon;
grant execute on function public.nh_register_token(text) to authenticated;

create or replace function public.nh_revoke_token()
returns boolean language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid();
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 delete from public.nh_collector where user_id = v_user; -- 모인 스냅샷은 그대로
 return found;
end $$;
revoke all on function public.nh_revoke_token() from public, anon;
grant execute on function public.nh_revoke_token() to authenticated;

create or replace function public.nh_clear_snapshots()
returns integer language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_n int;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 delete from public.nh_snapshots where user_id = v_user;
 get diagnostics v_n = row_count;
 update public.nh_collector set account = null where user_id = v_user;
 return v_n;
end $$;
revoke all on function public.nh_clear_snapshots() from public, anon;
grant execute on function public.nh_clear_snapshots() to authenticated;

commit;

-- 실행 뒤 확인(선택):
--   select user_id, created_at, last_push_at, last_seen_at, account, last_reject from public.nh_collector;
--   select user_id, order_date, as_of, updated_at from public.nh_snapshots order by updated_at desc limit 5;
