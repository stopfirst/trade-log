-- Trade Journal v164 (kiwoom-chart1): 미국 주식(키움) 거래 상세 캔들 차트용 봉 저장 (Lightsail 키움 수집기 1.3.0 → Supabase → 앱).
-- Supabase SQL Editor 에 통째로 붙여넣고 Run. cloud.sql · kiwoom-collector.sql 뒤에 실행. 다시 실행해도 안전(멱등, 지우는 것 없음).
-- security/harden-2026-11.sql 을 이 파일 뒤에 다시 돌렸다면 이 파일을 한 번 더 실행하세요(새 함수 실행 권한 다시 부여).
--
-- 하는 일
--  1. kw_bars: 키움 미국주식 봉(1분봉 '1m' · 60분봉 '60m' · 일봉 '1d'). 사용자별 행, 앱은 자기 행만 읽기(RLS).
--     t = 봉 시작 시각(UTC ms, 수집기가 키움 cntr_tm/dt 를 tz 로 해석해 계산), tm = 키움 원문 시각(YYYYMMDDHHmmss 또는 YYYYMMDD), tz = 해석한 시간대.
--  2. kw_chart_req: 앱이 '이 종목·이 구간 봉이 필요해요' 요청(kw_chart_request 로만 넣음) → 수집기가 짧은 주기로 가져가 처리.
--  3. kw_chart_state: 수집기 차트 쪽 상태(마지막 접속·정보·분당 한도). 앱은 kw_chart_status() 로만 봄.
--  4. 수집기 함수(anon 키 + 수집기 토큰 kwc_… = 키움 수집기와 같은 토큰): kw_chart_pull(토큰, 개수) · kw_chart_push(토큰, 묶음).
--     쓰기 한도는 kw_push 와 따로(분당 120). 키움 App Key·비밀키·계좌번호는 Supabase 로 오지 않음(Lightsail .env 에만).
--  5. 앱 함수(로그인): kw_chart_request(종목, 봉, 시작ms, 끝ms) · kw_chart_status().
-- 지우는 것 없음: 기존 테이블·행·함수(키움 kw_*, HL, Bybit, 알림)는 건드리지 않음.
begin;

-- 1. 테이블 ------------------------------------------------------------------------------------
create table if not exists public.kw_chart_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null default now(),
 window_count integer not null default 0,
 last_seen_at timestamptz,
 last_push_at timestamptz,
 last_info jsonb,
 tz text,
 bars_written bigint not null default 0,
 last_reject text,
 last_reject_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.kw_bars (
 user_id uuid not null references auth.users(id) on delete cascade,
 symbol text not null check (symbol ~ '^[A-Z0-9][A-Z0-9./-]{0,15}$'),
 res text not null check (res in ('1m','60m','1d')),
 t bigint not null check (t > 1262304000000 and t < 4102444800000),
 o numeric not null check (o > 0),
 h numeric not null check (h > 0),
 l numeric not null check (l > 0),
 c numeric not null check (c > 0),
 v numeric not null default 0 check (v >= 0),
 tm text not null check (tm ~ '^[0-9]{8}([0-9]{6})?$'),
 tz text not null check (tz in ('America/New_York','Asia/Seoul')),
 ex text check (ex is null or ex in ('ND','NY','NA')),
 updated_at timestamptz not null default now(),
 primary key (user_id, symbol, res, t),
 check (h >= l)
);

create table if not exists public.kw_chart_req (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 symbol text not null check (symbol ~ '^[A-Z0-9][A-Z0-9./-]{0,15}$'),
 res text not null check (res in ('1m','60m','1d')),
 from_ms bigint not null check (from_ms > 1262304000000),
 to_ms bigint not null check (to_ms < 4102444800000),
 status text not null default 'pending' check (status in ('pending','taken','done','nodata','error')),
 note text check (note is null or length(note) <= 200),
 bars integer,
 created_at timestamptz not null default now(),
 taken_at timestamptz,
 done_at timestamptz,
 check (to_ms > from_ms and to_ms - from_ms <= 400::bigint * 86400000)
);
create index if not exists kw_chart_req_user_status on public.kw_chart_req(user_id, status, id);

alter table public.kw_chart_state enable row level security;
alter table public.kw_bars enable row level security;
alter table public.kw_chart_req enable row level security;
revoke all on public.kw_chart_state, public.kw_bars, public.kw_chart_req from public, anon, authenticated;
grant select on public.kw_bars, public.kw_chart_req to authenticated;
drop policy if exists kw_bars_own_select on public.kw_bars;
create policy kw_bars_own_select on public.kw_bars for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists kw_chart_req_own_select on public.kw_chart_req;
create policy kw_chart_req_own_select on public.kw_chart_req for select to authenticated using (user_id = (select auth.uid()));
-- kw_chart_state: grant·정책 없음. 앱은 kw_chart_status() 로만. 쓰기는 모두 아래 함수(security definer)로만.

-- 2. 내부 도우미 ---------------------------------------------------------------------------------
-- 토큰 → kw_chart_state 행(없으면 만듦) + 분당 한도(kw_push 창과 별개). 토큰이 없거나 틀리면 예외.
create or replace function public.kw_chart_auth(p_token text)
returns public.kw_chart_state language plpgsql security definer set search_path='' as $$
declare v_user uuid; s public.kw_chart_state;
begin
 if p_token is null or p_token !~ '^kwc_[A-Za-z0-9_-]{43}$' then
  raise exception 'invalid collector token' using errcode = '28000';
 end if;
 select c.user_id into v_user from public.kw_collector c where c.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
 if v_user is null then raise exception 'invalid collector token' using errcode = '28000'; end if;
 insert into public.kw_chart_state(user_id) values (v_user) on conflict (user_id) do nothing;
 select * into s from public.kw_chart_state where user_id = v_user for update;
 if s.window_start < now() - interval '1 minute' then
  update public.kw_chart_state set window_start = now(), window_count = 1 where user_id = v_user returning * into s;
 else
  update public.kw_chart_state set window_count = window_count + 1 where user_id = v_user returning * into s;
 end if;
 return s;
end $$;
revoke all on function public.kw_chart_auth(text) from public, anon, authenticated;

create or replace function public.kw_chart_reject(p_user uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 update public.kw_chart_state set last_reject = left(p_reason, 120), last_reject_at = now(), last_seen_at = now() where user_id = p_user;
 return jsonb_build_object('ok', false, 'error', left(p_reason, 120));
end $$;
revoke all on function public.kw_chart_reject(uuid, text) from public, anon, authenticated;

-- 3. 수집기 함수 --------------------------------------------------------------------------------
-- 기다리는 요청을 최대 p_limit 개(1~20) 가져가며 'taken' 표시. 10분 넘게 'taken' 인 것(수집기 재시작 등)은 다시 줌.
create or replace function public.kw_chart_pull(p_token text, p_limit integer default 5)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.kw_chart_state; v_list jsonb;
begin
 s := public.kw_chart_auth(p_token);
 if s.window_count > 120 then return public.kw_chart_reject(s.user_id, 'rate_limited'); end if;
 with pick as (
  select r.id from public.kw_chart_req r
  where r.user_id = s.user_id and (r.status = 'pending' or (r.status = 'taken' and r.taken_at < now() - interval '10 minutes'))
  order by r.id limit greatest(1, least(coalesce(p_limit, 5), 20)) for update skip locked
 ), upd as (
  update public.kw_chart_req r set status = 'taken', taken_at = now() from pick where r.id = pick.id
  returning r.id, r.symbol, r.res, r.from_ms, r.to_ms
 )
 select coalesce(jsonb_agg(jsonb_build_object('id', id, 'symbol', symbol, 'res', res, 'from', from_ms, 'to', to_ms) order by id), '[]'::jsonb) into v_list from upd;
 update public.kw_chart_state set last_seen_at = now() where user_id = s.user_id;
 return jsonb_build_object('ok', true, 'version', 1, 'requests', v_list, 'now', (extract(epoch from now()) * 1000)::bigint);
end $$;
revoke all on function public.kw_chart_pull(text, integer) from public;
grant execute on function public.kw_chart_pull(text, integer) to anon, authenticated;

-- p_payload = {v:1, bars:[{s,r,t,o,h,l,c,v,tm,tz,ex}], done:[{id,status,note?,bars?}], info?:{…}, tz?}
-- 봉 값은 문자열 소수(정밀도 유지), t 는 숫자(ms). 같은 (종목·봉·t) 는 새 값으로 덮어씀(장중 마지막 봉 갱신).
create or replace function public.kw_chart_push(p_token text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.kw_chart_state; k text; v_k int; v_bad int; v_rows int := 0; v_done int := 0; d jsonb;
 v_dec text := '^[0-9]{1,12}(\.[0-9]{1,8})?$';
begin
 s := public.kw_chart_auth(p_token);
 if s.window_count > 120 then return public.kw_chart_reject(s.user_id, 'rate_limited'); end if;
 if jsonb_typeof(p_payload) is distinct from 'object' then return public.kw_chart_reject(s.user_id, 'payload_not_object'); end if;
 if octet_length(p_payload::text) > 1500000 then return public.kw_chart_reject(s.user_id, 'payload_too_large'); end if;
 for k in select jsonb_object_keys(p_payload) loop
  if k not in ('v','bars','done','info','tz') then return public.kw_chart_reject(s.user_id, 'unknown_key'); end if;
 end loop;
 if p_payload->'v' is distinct from '1'::jsonb then return public.kw_chart_reject(s.user_id, 'bad_version'); end if;
 if jsonb_typeof(coalesce(p_payload->'bars','[]'::jsonb)) <> 'array' or jsonb_typeof(coalesce(p_payload->'done','[]'::jsonb)) <> 'array' then return public.kw_chart_reject(s.user_id, 'bad_lists'); end if;
 if jsonb_array_length(coalesce(p_payload->'bars','[]'::jsonb)) > 3000 or jsonb_array_length(coalesce(p_payload->'done','[]'::jsonb)) > 50 then return public.kw_chart_reject(s.user_id, 'too_many_rows'); end if;
 if p_payload ? 'info' and (jsonb_typeof(p_payload->'info') <> 'object' or octet_length((p_payload->'info')::text) > 2000) then return public.kw_chart_reject(s.user_id, 'bad_info'); end if;
 if p_payload ? 'tz' and (p_payload->>'tz') is not null and (p_payload->>'tz') not in ('America/New_York','Asia/Seoul') then return public.kw_chart_reject(s.user_id, 'bad_tz'); end if;

 select count(*) into v_bad from jsonb_array_elements(coalesce(p_payload->'bars','[]'::jsonb)) b(x)
 where jsonb_typeof(x) <> 'object'
    or (select count(*) from jsonb_object_keys(x) kk where kk not in ('s','r','t','o','h','l','c','v','tm','tz','ex')) > 0
    or jsonb_typeof(x->'s') <> 'string' or (x->>'s') !~ '^[A-Z0-9][A-Z0-9./-]{0,15}$'
    or (x->>'r') is null or (x->>'r') not in ('1m','60m','1d')
    or jsonb_typeof(x->'t') <> 'number' or (x->>'t') !~ '^[0-9]{13}$'
    or (x->>'t')::bigint > (extract(epoch from now()) * 1000)::bigint + 86400000
    or jsonb_typeof(x->'o') <> 'string' or (x->>'o') !~ v_dec
    or jsonb_typeof(x->'h') <> 'string' or (x->>'h') !~ v_dec
    or jsonb_typeof(x->'l') <> 'string' or (x->>'l') !~ v_dec
    or jsonb_typeof(x->'c') <> 'string' or (x->>'c') !~ v_dec
    or jsonb_typeof(x->'v') <> 'string' or (x->>'v') !~ '^[0-9]{1,15}(\.[0-9]{1,8})?$'
    or jsonb_typeof(x->'tm') <> 'string' or (x->>'tm') !~ '^[0-9]{8}([0-9]{6})?$'
    or (x->>'tz') is null or (x->>'tz') not in ('America/New_York','Asia/Seoul')
    or (x ? 'ex' and jsonb_typeof(x->'ex') <> 'null' and ((x->>'ex') is null or (x->>'ex') not in ('ND','NY','NA')));
 if v_bad > 0 then return public.kw_chart_reject(s.user_id, 'bad_bar'); end if;
 select count(*) into v_bad from jsonb_array_elements(coalesce(p_payload->'bars','[]'::jsonb)) b(x)
 where (x->>'o')::numeric <= 0 or (x->>'c')::numeric <= 0 or (x->>'l')::numeric <= 0 or (x->>'h')::numeric < (x->>'l')::numeric;
 if v_bad > 0 then return public.kw_chart_reject(s.user_id, 'bad_bar_value'); end if;

 insert into public.kw_bars as b (user_id, symbol, res, t, o, h, l, c, v, tm, tz, ex, updated_at)
 select s.user_id, x->>'s', x->>'r', (x->>'t')::bigint, (x->>'o')::numeric, (x->>'h')::numeric, (x->>'l')::numeric, (x->>'c')::numeric,
        (x->>'v')::numeric, x->>'tm', x->>'tz', nullif(x->>'ex',''), now()
 from (select distinct on (x->>'s', x->>'r', (x->>'t')::bigint) x
       from jsonb_array_elements(coalesce(p_payload->'bars','[]'::jsonb)) e(x)
       order by x->>'s', x->>'r', (x->>'t')::bigint) q
 on conflict (user_id, symbol, res, t) do update set o = excluded.o, h = excluded.h, l = excluded.l, c = excluded.c, v = excluded.v,
   tm = excluded.tm, tz = excluded.tz, ex = coalesce(excluded.ex, b.ex), updated_at = now()
 where (b.o, b.h, b.l, b.c, b.v, b.tm, b.tz) is distinct from (excluded.o, excluded.h, excluded.l, excluded.c, excluded.v, excluded.tm, excluded.tz);
 get diagnostics v_rows = row_count;

 for d in select value from jsonb_array_elements(coalesce(p_payload->'done','[]'::jsonb)) loop
  if jsonb_typeof(d) <> 'object' or jsonb_typeof(d->'id') <> 'number' or (d->>'id') !~ '^[0-9]{1,15}$'
     or (d->>'status') is null or (d->>'status') not in ('done','nodata','error','pending') then
   return public.kw_chart_reject(s.user_id, 'bad_done');
  end if;
  update public.kw_chart_req set status = d->>'status', note = left(d->>'note', 200),
   bars = case when jsonb_typeof(d->'bars') = 'number' and (d->>'bars') ~ '^[0-9]{1,9}$' then (d->>'bars')::integer else bars end,
   done_at = case when d->>'status' = 'pending' then null else now() end,
   taken_at = case when d->>'status' = 'pending' then null else taken_at end
  where id = (d->>'id')::bigint and user_id = s.user_id;
  get diagnostics v_k = row_count; v_done := v_done + v_k;
 end loop;

 update public.kw_chart_state set last_seen_at = now(),
  last_push_at = case when v_rows > 0 then now() else last_push_at end,
  bars_written = bars_written + v_rows,
  last_info = case when p_payload ? 'info' then p_payload->'info' else last_info end,
  tz = coalesce(p_payload->>'tz', tz),
  last_reject = null, last_reject_at = null
 where user_id = s.user_id;
 return jsonb_build_object('ok', true, 'bars', v_rows, 'done', v_done);
end $$;
revoke all on function public.kw_chart_push(text, jsonb) from public;
grant execute on function public.kw_chart_push(text, jsonb) to anon, authenticated;

-- 4. 앱 함수 ------------------------------------------------------------------------------------
-- 같은 종목·봉에 이 구간을 덮는 대기 요청이 있으면 그 번호를 돌려줌(중복 없음). 대기 30개·시간당 120개 한도.
create or replace function public.kw_chart_request(p_symbol text, p_res text, p_from bigint, p_to bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_id bigint; v_n int;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 if p_symbol is null or p_symbol !~ '^[A-Z0-9][A-Z0-9./-]{0,15}$' then return jsonb_build_object('ok', false, 'error', 'bad_symbol'); end if;
 if p_res is null or p_res not in ('1m','60m','1d') then return jsonb_build_object('ok', false, 'error', 'bad_res'); end if;
 if p_from is null or p_to is null or p_from <= 1262304000000 or p_to >= 4102444800000 or p_to <= p_from
    or p_to - p_from > (case when p_res = '1m' then 8 when p_res = '60m' then 60 else 400 end)::bigint * 86400000 then
  return jsonb_build_object('ok', false, 'error', 'bad_range');
 end if;
 select r.id into v_id from public.kw_chart_req r
  where r.user_id = v_user and r.symbol = p_symbol and r.res = p_res and r.status in ('pending','taken')
    and r.from_ms <= p_from and r.to_ms >= p_to order by r.id desc limit 1;
 if v_id is not null then return jsonb_build_object('ok', true, 'id', v_id, 'dup', true); end if;
 select count(*) into v_n from public.kw_chart_req r where r.user_id = v_user and r.status in ('pending','taken');
 if v_n >= 30 then return jsonb_build_object('ok', false, 'error', 'too_many_pending'); end if;
 select count(*) into v_n from public.kw_chart_req r where r.user_id = v_user and r.created_at > now() - interval '1 hour';
 if v_n >= 120 then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
 insert into public.kw_chart_req(user_id, symbol, res, from_ms, to_ms) values (v_user, p_symbol, p_res, p_from, p_to) returning id into v_id;
 return jsonb_build_object('ok', true, 'id', v_id, 'dup', false);
end $$;
revoke all on function public.kw_chart_request(text, text, bigint, bigint) from public, anon;
grant execute on function public.kw_chart_request(text, text, bigint, bigint) to authenticated;

create or replace function public.kw_chart_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid := auth.uid(); s record; v_reg boolean; v_pending bigint;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 v_reg := exists (select 1 from public.kw_collector c where c.user_id = v_user);
 select count(*) into v_pending from public.kw_chart_req r where r.user_id = v_user and r.status in ('pending','taken');
 select * into s from public.kw_chart_state where user_id = v_user;
 if not found then
  return jsonb_build_object('version', 1, 'installed', true, 'registered', v_reg, 'collector', false, 'pending', v_pending);
 end if;
 return jsonb_build_object('version', 1, 'installed', true, 'registered', v_reg, 'collector', true,
  'last_seen_at', s.last_seen_at, 'last_push_at', s.last_push_at, 'tz', s.tz, 'last_info', s.last_info,
  'last_reject', s.last_reject, 'bars_written', s.bars_written, 'pending', v_pending);
end $$;
revoke all on function public.kw_chart_status() from public, anon;
grant execute on function public.kw_chart_status() to authenticated;
commit;

-- 확인(선택, SQL Editor):
--   select user_id, last_seen_at, last_push_at, tz, bars_written, last_reject, last_info from public.kw_chart_state;
--   select symbol, res, count(*), min(to_timestamp(t/1000.0)), max(to_timestamp(t/1000.0)) from public.kw_bars group by 1,2 order by 1,2;
--   select id, symbol, res, status, note, bars, created_at, done_at from public.kw_chart_req order by id desc limit 10;
