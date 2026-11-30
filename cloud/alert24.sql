-- Trade Journal alert24: 앱 v149 '신규 거래 손실 −x% 진입 중지' 기준(settings.v149Pct)을 알림 서버가 읽게 (trade-alert 2.21.0).
-- Run in Supabase SQL Editor AFTER cloud.sql and kiwoom-collector.sql. Safe to run again (create or replace only; no table, no data change).
--
-- Adds ONE read-only function for the alert server (publishable key + collector token, like fresh_status / mag_status):
--   newloss_status(p_token text) → {ok, version:1, journal:{US:{v149Pct}, HL:{v149Pct}}}
--   v149Pct = the app's journal_cloud payload.settings.v149Pct only (number 0..100, else null). Nothing else leaves the database.
-- Without this file trade-alert 2.21.0 uses .env NEWLOSS_PCT (default 1) for both markets (one WARN in the log).
--
-- ORDER with security/harden-2026-11.sql: harden revokes anon EXECUTE from public functions not on its allow-list.
-- If you run harden AFTER this file, run this file once more (it re-grants execute on newloss_status to anon).
--
-- Undo: drop function if exists public.newloss_status(text);   (the server then logs one WARN and uses .env NEWLOSS_PCT)
begin;
create or replace function public.newloss_status(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.kw_collector; v_j jsonb := '{}'::jsonb; r record; s jsonb;
begin
 c := public.kw_auth(p_token);
 if c.window_count > 60 then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
 for r in select scope, payload from public.journal_cloud where user_id = c.user_id and scope in ('US','HL') loop
  s := r.payload->'settings'->'v149Pct';
  v_j := v_j || jsonb_build_object(r.scope, jsonb_build_object('v149Pct',
    case when jsonb_typeof(s) = 'number' and (s::text)::numeric >= 0 and (s::text)::numeric <= 100 then s end));
 end loop;
 return jsonb_build_object('ok', true, 'version', 1, 'journal', v_j);
end $$;
revoke all on function public.newloss_status(text) from public;
grant execute on function public.newloss_status(text) to anon, authenticated;
commit;

-- Check after running (optional):
--   select scope, payload->'settings'->'v149Pct' from public.journal_cloud;   -- 앱에서 기준을 바꾼 일지만 값이 있음(없으면 서버 .env 기본 1%)
