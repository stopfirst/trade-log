-- Trade Journal v174 (home1): '전체' 화면용 일지 요약(digest) 저장. Supabase SQL Editor 에 통째로 붙여넣고 Run. cloud.sql 뒤 아무 때나.
-- 다시 실행해도 안전(멱등). 지우는 것 없음.
-- security/harden-2026-11.sql 을 이 파일 뒤에 다시 돌렸다면 이 파일을 한 번 더 실행하세요.
--
-- 왜: 일지 저장본(journal_cloud.payload)은 수 MB~20MB 라 '전체' 화면이 네 일지를 다 받으면 폰에서 느림.
--     그래서 각 일지가 열려 있을 때 자기 요약(오늘·최근 날짜별 실현손익·R, 계좌 분모, 손실 한도 상태, 열린 포지션, 빈 칸·복기 필요 수, 최근 거래 5개 — 수 KB)을
--     자기 행에만 써 두고, '전체' 화면은 이 표만 읽음.
-- 하는 일
--  journal_digest(사용자·일지당 1행). 앱(로그인)은 자기 행만 읽음(RLS). 쓰기는 journal_digest_put(scope, digest) 만 — 자기 행, 64KB 까지.
--  일지 저장본·다른 표는 건드리지 않음.
begin;

create table if not exists public.journal_digest (
 user_id uuid not null references auth.users(id) on delete cascade,
 scope text not null check (scope in ('HL','US','NAMUH','LIGHTER','BYBIT')),
 digest jsonb not null check (jsonb_typeof(digest) = 'object'),
 updated_at timestamptz not null default now(),
 primary key (user_id, scope)
);
alter table public.journal_digest enable row level security;
revoke all on public.journal_digest from public, anon, authenticated;
grant select on public.journal_digest to authenticated;
drop policy if exists journal_digest_own_select on public.journal_digest;
create policy journal_digest_own_select on public.journal_digest for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.journal_digest_put(p_scope text, p_digest jsonb)
returns timestamptz language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_at timestamptz;
begin
 if v_user is null then raise exception 'login required' using errcode = '28000'; end if;
 if p_scope is null or p_scope not in ('HL','US','NAMUH','LIGHTER','BYBIT') then raise exception 'invalid scope'; end if;
 if p_digest is null or jsonb_typeof(p_digest) <> 'object' then raise exception 'invalid digest'; end if;
 if octet_length(p_digest::text) > 65536 then raise exception 'digest exceeds 64 KiB'; end if;
 if (p_digest->>'scope') is distinct from p_scope then raise exception 'scope and digest mismatch'; end if;
 insert into public.journal_digest(user_id, scope, digest, updated_at) values (v_user, p_scope, p_digest, now())
 on conflict (user_id, scope) do update set digest = excluded.digest, updated_at = excluded.updated_at
 returning updated_at into v_at;
 return v_at;
end $$;
revoke all on function public.journal_digest_put(text, jsonb) from public, anon;
grant execute on function public.journal_digest_put(text, jsonb) to authenticated;

commit;
