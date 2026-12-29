-- Trade Journal alert25: 앱 v175 '1R 합산 기준'을 알림 서버가 읽게 (trade-alert 2.22.0 · 앱 v179-r1sync).
-- Run in Supabase SQL Editor AFTER cloud.sql, kiwoom-collector.sql and home1.sql. Safe to run again (create or replace only; no table, no data change).
--
-- Adds ONE read-only function for the alert server (publishable key + collector token, like newloss_status / fresh_status):
--   r1_status(p_token text) → {ok, version:1, digests:{HL|US|NAMUH|LIGHTER|BYBIT: {acct, at, r1:{on, lighter, fx:{rate, at}}}}}
--   Only the token owner's own journal_digest rows (home1.sql, written by the app itself). Per journal only:
--     acct = the journal's account basis (number > 0, else null) · at = when the app wrote it (ms)
--     r1   = the app's 1R pooling setting at that time (on / lighter booleans) + the USD/KRW rate it used (100 < rate < 100000), written by app v179+.
--   Nothing else from the digest (daily P&L, positions, trade names, limits) leaves the database.
-- Without this file (or before home1.sql / app v179) trade-alert 2.22.0 keeps the old 1R basis (HL balance only) and logs one WARN.
--
-- ORDER with security/harden-2026-11.sql: none needed — r1_status is on harden's allow-list (2026-12-29), so either order keeps anon EXECUTE.
--
-- Undo: drop function if exists public.r1_status(text);   (the server then logs one WARN and uses the HL balance only)
begin;
create or replace function public.r1_status(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.kw_collector; v_d jsonb := '{}'::jsonb; r record; g jsonb; s jsonb; f jsonb; v_r1 jsonb; v_fx jsonb;
begin
 c := public.kw_auth(p_token);
 if c.window_count > 60 then return jsonb_build_object('ok', false, 'error', 'rate_limited'); end if;
 if to_regclass('public.journal_digest') is null then
  return jsonb_build_object('ok', true, 'version', 1, 'digests', v_d, 'home1', false);
 end if;
 for r in execute 'select scope, digest from public.journal_digest where user_id = $1 and scope in (''HL'',''US'',''NAMUH'',''LIGHTER'',''BYBIT'')' using c.user_id loop
  g := r.digest;
  if jsonb_typeof(g) is distinct from 'object' or (g->>'scope') is distinct from r.scope then continue; end if;
  s := g->'r1'; v_r1 := null;
  if jsonb_typeof(s) = 'object' and jsonb_typeof(s->'on') = 'boolean' then
   f := s->'fx'; v_fx := null;
   if jsonb_typeof(f) = 'object' and jsonb_typeof(f->'rate') = 'number' and jsonb_typeof(f->'at') = 'number'
      and (f->>'rate')::numeric > 100 and (f->>'rate')::numeric < 100000 and (f->>'at')::numeric > 0 then
    v_fx := jsonb_build_object('rate', f->'rate', 'at', f->'at');
   end if;
   v_r1 := jsonb_build_object('on', s->'on', 'lighter', case when jsonb_typeof(s->'lighter') = 'boolean' then s->'lighter' else 'false'::jsonb end, 'fx', v_fx);
  end if;
  v_d := v_d || jsonb_build_object(r.scope, jsonb_build_object(
    'acct', case when jsonb_typeof(g->'acct') = 'number' and (g->>'acct')::numeric > 0 then g->'acct' end,
    'at',   case when jsonb_typeof(g->'at') = 'number' and (g->>'at')::numeric > 0 then g->'at' end,
    'r1',   v_r1));
 end loop;
 return jsonb_build_object('ok', true, 'version', 1, 'digests', v_d);
end $$;
revoke all on function public.r1_status(text) from public;
grant execute on function public.r1_status(text) to anon, authenticated;
commit;

-- Check after running (optional):
--   select scope, digest->'acct', digest->'at', digest->'r1' from public.journal_digest;   -- r1 은 앱 v179 이상에서 그 일지를 연 뒤 생김
