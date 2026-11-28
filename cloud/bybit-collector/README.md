# Bybit 클라우드 수집기 (매매일지 v144 'Bybit 일지' · 수집기 1.0.0)

내 서버(AWS Lightsail, 키움 수집기와 같은 서버)에서 Bybit V5 **읽기 전용** API를 읽어 Supabase에 올립니다.
매매일지 앱의 **Bybit 일지**(`?journal=bybit`)는 로그인 상태에서 그 행을 읽어 HL 일지와 같은 방식(포지션이 0으로 돌아오면 거래 1건, 펀딩 포함 실현손익)으로 반영합니다.

- 대상: 통합계좌(UTA) **USDT 무기한(linear, settleCoin=USDT)** 만.
- 체결: `GET /v5/execution/list` (category=linear·settleCoin=USDT, 7일 창, cursor 페이지). execType `Trade`·`BustTrade`(강제 청산)·`AdlTrade`(ADL) — 포지션을 바꾸는 체결은 모두(0→0 묶기에 필요). `Funding`·`Settle` 체결은 제외.
- 체결별 포지션 크기·실현손익: `GET /v5/account/transaction-log` (accountType=UNIFIED·category=linear·currency=USDT) `type=TRADE` 행의 `size`(체결 뒤 포지션, 방향 부호)·`cashFlow`, `tradeId = execId` 로 짝지음.
  거래 로그가 체결보다 늦게 나오면 먼저 올리고, 다음 회차(30분 겹침 창)에 채웁니다.
- 펀딩: 같은 거래 로그의 `type=SETTLEMENT` 행 `funding`(+ 받음 / − 냄).
- 계좌 가치: `GET /v5/account/wallet-balance` (UNIFIED, coin=USDT) — USDT `equity`(지갑 + 미실현)·`walletBalance`·`unrealisedPnl`, `totalEquity`(USD). 매 회차.
  UTC 날짜가 바뀐 뒤 첫 값이 그 전날 **마감**(Supabase `bybit_days`, 30분 안이면 close·늦으면 approx) → 앱 하루 손실 한도 분모.
- 열린 포지션: `GET /v5/position/list` (linear·USDT) — 앱 '보유 포지션 · 미실현' 카드·레버리지 자동 채우기용.
- 키 확인: `GET /v5/user/query-api` — `readOnly=1` 이 아니면 **수집하지 않고 멈춥니다**(exit 78, systemd 가 다시 시작하지 않음). 6시간마다 다시 확인.
- 주기: 1분(`BYBIT_INTERVAL_SEC`, 30–600). 첫 실행은 `BYBIT_BACKFILL_DAYS`(기본 90일) 전부터 7일 창씩(한 번에 6개, 5초 간격) 가져온 뒤 1분 증분.
- 요청 속도: 요청 사이 최소 150ms(≈6.6회/초) — Bybit 한도(execution 50/s·transaction-log 25/s·wallet 50/s, IP 600/5초)보다 한참 낮음.
  `retCode 10006` 은 `X-Bapi-Limit-Reset-Timestamp` 까지 기다렸다 다시(3번), HTTP 403(IP 차단)은 15분 쉼, 인증 오류는 30분 쉼.
- Supabase 쓰기: Publishable key + 수집기 토큰(**키움 수집기와 같은 `kwc_…`**)으로 `bb_cursor`·`bb_push` RPC만. service_role/secret 키는 거부.
  서버 쪽 한도는 키움과 따로(분당 120). Bybit API 키·비밀키는 Supabase 로 가지 않고, UID 는 sha256('bybit:'+uid) 앞 16자만 저장.
- 수집기는 읽기 엔드포인트 5개만 부를 수 있게 막혀 있음(주문·이체 코드 없음).

## 설치 (Lightsail 브라우저 SSH)
```
curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/bybit-collector/install.sh | sudo bash
sudo nano /opt/bybit-collector/.env          # BYBIT_API_KEY / BYBIT_API_SECRET 붙여넣기
sudo -u bbcollector node --env-file=/opt/bybit-collector/.env /opt/bybit-collector/src/collector.mjs --check
sudo systemctl restart bybit-collector
sudo journalctl -u bybit-collector -n 30 --no-pager
```
- Supabase 3줄(SUPABASE_URL·SUPABASE_KEY·KW_COLLECTOR_TOKEN)은 설치 스크립트가 `/opt/kiwoom-collector/.env`(없으면 `/opt/trade-alert/.env`)에서 비어 있는 칸만 복사합니다(화면에 값 안 나옴).
- 같은 첫 줄을 다시 실행하면 코드만 업데이트(.env 유지). 특정 커밋: `... | sudo BBC_REF=<커밋> bash`.
- Supabase SQL Editor 에서 `cloud/bybit1.sql` 을 먼저 한 번 실행해야 합니다(없으면 로그 'bybit1.sql 을 먼저 실행').

## 로그 예
```
INFO Bybit 수집기 v1.0.0 시작 · USDT 무기한(linear) · 60초 간격 · 첫 백필 90일
INFO 백필 중(남은 7일 창 7개) · 새 체결 412건 · 펀딩 233건 · 계좌 10234.5 USDT
INFO 새 체결 3건 · 펀딩 0건 · 계좌 10251.2 USDT
```

## 계정을 바꿀 때
처음 연결한 Bybit 계정(UID 해시)과 다른 계정 키는 Supabase 가 거부합니다(`account_mismatch`). 바꾸려면 Supabase SQL Editor 에서
`delete from public.bybit_fills where user_id = auth.uid()` 같은 정리가 필요하므로, 그때 다시 안내를 받으세요(이 저장소는 자동으로 지우지 않음).

## 한계
- 단방향(one-way) 포지션 모드 기준. 헤지 모드(롱·숏 동시)는 같은 종목의 두 포지션이 섞여 보류될 수 있음.
- 첫 백필 시작 시점에 이미 열려 있던 포지션은 0이 될 때까지 보류(HL과 같음). 백필 기간은 첫 실행 뒤 바꿔도 다시 가져오지 않음.
- 거래 로그 하나에 묶이지 않은 체결(`tradeId` 없음)은 포지션 크기 없이 순서대로 묶음.

## 테스트
`node --test tests/*.test.mjs` (모의 Bybit·모의 Supabase) · `node tests/bybit1-sql.pglite.mjs ..` (PGlite: bybit1.sql + 수집기 + 앱 변환, @electric-sql/pglite 필요)
