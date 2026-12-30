# 나무증권 클라우드 수집기 (매매일지 v173 '국내 주식' · 수집기 1.0.3)

## 1.0.3 (2026-12-30)
- **`NAMUH_ACCOUNT` 에 `앞자리*끝자리` 지정 추가** — 끝자리가 같은 서로 다른 계좌가 둘 이상일 때(예: 끝자리 39 계좌 2개) `NAMUH_ACCOUNT=20101*39`(또는 `201-01*39`, 하이픈·공백 무시)처럼 계좌번호 앞자리와 끝자리로 고름(숫자 번호가 앞자리로 시작하고 끝자리로 끝나는 계좌). 전체 번호·끝자리 지정은 그대로. 고른 방식은 로그·`--diag` 선택 줄에 `앞자리+끝자리` 로 표시(목록에 앞자리는 안 보임).
- 맞는 계좌가 여럿이면 `NAMUH_ACCOUNT_PICK` 메시지에 '전체 번호 또는 앞자리*끝자리(예: 12345*39)로 지정' 안내.
- 나무 계좌 목록(`/n2/acctinfo`)이 **같은 계좌번호·같은 acct_type 을 여러 행으로** 주는 경우 같은 번호·같은 구분 행은 첫 행만 후보로 보고 개수를 셈(서로 다른 번호면 예전처럼 오류). `NAMUH_ACCOUNT` 가 비었을 때의 '운영 계좌 여럿' 경고도 중복을 빼고 셈.
- `--diag` 목록에서 중복 행은 `(같은 번호 중복)`, 고른 행은 `← 선택` 으로 표시.

## 1.0.2 (2026-12-30)
- 나무 게이트웨이가 무효·만료 토큰에 **HTTP 400 `IGW40043`**(401 아님)으로 답하는 경우가 있어, 캐시된 죽은 토큰(`token.json`)으로 재시작해도 계속 `NAMUH_GATEWAY_ERROR … HTTP 400 IGW40043` 에 막히던 문제 수정.
- 토큰 거부 = HTTP 401, 또는 HTTP 400·403 인데 `rsp_cd` 가 IGW 토큰 코드(`IGW40043`·`IGW00001`·`IGW00002`)이거나 메시지가 토큰 무효/만료를 말할 때 → 캐시 지우고 **한 번만** 재발급·한 번만 다시. 또 거부되면 `NAMUH_AUTH_ERROR`(30분 뒤 다시).
- 강제 재발급은 10분에 한 번까지(회차가 바뀌어도). 그 안에 또 거부되면 캐시를 지우지 않고 바로 오류 — 재발급 반복 없음. 로그에는 토큰·계좌번호 없음.
- 계좌 선택: 나무 문서대로 `acct_type` **01(운영 일반)·02(운영 주문대리인)** 둘 다 운영 계좌로 허용(03 모의투자는 운영 주소로 조회 불가라 제외). `.env` `NAMUH_ACCOUNT`(끝자리) 가 있으면 **모든 행**에서 숫자 끝자리로 찾고, 없으면 뒤 상품코드(2·3자리)를 뗀 본번호 끝자리로 찾음. 01·02 가 아닌 구분이어도 쓰되 WARN 으로 구분을 알림. `act_no` 는 `acct_no` 그대로. 없으면 첫 01. 운영 계좌가 여럿인데 `NAMUH_ACCOUNT` 가 비었으면 시작 때 경고 한 줄(끝 2자리만).
- 잔고조회 요약이 0 으로 온 칸은 자산현황조회 값(0 아님)으로 채움.
- **진단**(조회 전용 · 전송 없음 · 같은 토큰 캐시 사용): 계좌 목록(끝 2자리·acct_type)·선택된 계좌·잔고조회/자산현황조회 `Output_0` 숫자 칸 이름=값.
  ```
  sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --diag
  ```
- 계좌를 바꿨다면(`NAMUH_ACCOUNT` 변경) 앱의 수집기 토큰이 예전 계좌에 묶여 있어 `SUPABASE_REJECTED_account_mismatch` 가 날 수 있음 → 아래 '계좌 바꾸기'.

## 1.0.1 (2026-12-29)
- 보유 종목이 0이면 나무 잔고조회가 요약(순자산·예수금) 블록을 안 줄 수 있음 → 그때만 **투자계좌자산현황조회**(`/krstock/inquiry/v1/assetStatus`, 조회 전용)로 순자산·예수금을 채움. 앱 국내 주식 '계좌 총액'이 '미설정'으로 남던 원인 대응.
- 로그 줄에 읽은 계좌 금액(금액만, 계좌번호 없음): `… · 보유 0종목 · 계좌 500,000원 (순자산 … · 주식 … · D+2 예수금 …)`. 금액이 바뀔 때마다 한 줄. 못 읽으면 `계좌 금액 없음(나무 잔고 요약 안 옴)`.
- 계좌 금액이 없다가 생기면 바로 스냅샷 전송.


내 서버(AWS Lightsail)에서 나무증권(NH투자증권 Namuh) Open API **조회 전용** 경로만 읽어 Supabase `nh_snapshots`에 올립니다.
매매일지 앱의 **국내 주식** 일지(`?journal=namuh`)는 로그인 상태에서 그 행을 읽어 미국 주식(키움) 일지와 같은 방식으로 반영합니다.

쓰는 API (필드명은 nhplug `llms-full.txt`, API명세서 261218 기준)
- `POST /oauth2/token` — 접근 토큰(24시간). **파일 캐시**(`/var/lib/namuh-collector/token.json`, 권한 600)해서 재사용하고,
  새로 받는 경우는 캐시 없음·만료·**토큰 거부**(401, 또는 400/403 `IGW40043` 등 토큰 코드) 뿐입니다(재발급마다 나무가 보안 알림을 보냄). 토큰 거부 뒤 재발급은 10분에 한 번까지, **429**(유량)는 같은 토큰으로 기다렸다 다시.
- `POST /n2/acctinfo` — 계좌 목록에서 운영 계좌(`acct_type` **01** 일반 · **02** 주문대리인) 선택(여러 개면 `.env` `NAMUH_ACCOUNT` 끝자리·전체 번호·`앞자리*끝자리`, 비면 첫 01).
- `POST /krstock/inquiry/v1/dailyOrderExecution` — 주문일별 체결(HTS 8110, 과거 1년, 응답 헤더 `cts`·`cts_flag` 연속조회).
- `POST /common/inquiry/v1/periodPnlDetail` — 주문일·종목별 실현손익·매매수수료·매매세금(HTS 8224, 국내 `fc_sec_trd_nat_cd=000`·`cur_cd=KRW`).
- `POST /krstock/inquiry/v1/balance` — 잔고·예수금·순자산(HTS 8201, 통합시세 UNT·전체장).
- 종목명: `https://www.nhplug.com/instruments/m_new_stock.mst`(CP949 고정 237바이트, 인증 없음) 하루 한 번.
- **주문·정정·취소·예약 경로는 코드에 없습니다**(허용 목록 밖 경로는 호출 전에 예외).

동작
- 주기: 평일 07:50–20:10 KST(NXT 프리 08:00–08:50 · KRX 09:00–15:30 · NXT 애프터 15:30–20:00) 1분, 그 외 평일 15분, 주말 30분.
  오늘(한국 날짜)을 매 회차, 어제를 5분마다 조회. 주문·실현·보유 수량이 바뀌면 즉시, 평가만 바뀌면 10분마다 전송.
- 실현손익·수수료·세금 = 나무 기간손익 상세 **보고값**(나무 설명상 수수료율 가정 계산). 세금·수수료 칸이 비면 추정:
  매도 증권거래세 코스피 0.05% + 농특세 0.15%, 코스닥 0.20%, ETF·ETN 0, 그 밖 0.10% · 수수료 0.01%(매수·매도 각각) — `.env`로 조정.
- 체결 **시각**은 나무 주문체결 조회에 없어 비워 둡니다(거래는 날짜 단위, 같은 날 여러 왕복은 주문번호 순서로 나눔).
- 계좌 기준액 = 잔고조회 **순자산금액**(`nas_amt`), 없으면 주식 평가금액 + D+2 예수금.
- 장 마감 잔액: 평일 **20:10 KST** 이후 첫 회차에 `nh_push_balance` → `nh_days`(하루 첫 값만). 끄기 `NH_CLOSE_DISABLED=1`.
- Supabase 쓰기: Publishable key + 수집기 토큰(`kwc_…` 형식, 국내 주식 일지 설정에서 만듦 — 키움 수집기 토큰과 **따로**)으로 `nh_push`·`nh_heartbeat`·`nh_push_balance` RPC만. service_role 키 거부.
- 나무 앱키·시크릿·계좌번호는 이 서버 `/opt/namuh-collector/.env`에만(스냅샷에는 계좌번호 해시 16자리만).

## 설치 (Lightsail 브라우저 SSH)
먼저 Supabase SQL Editor에서 `cloud/namuh1.sql`을 실행하고, 앱 국내 주식 일지 → 설정 → 나무증권 클라우드 수집 → **수집기 토큰 만들기**로 3줄을 복사해 두세요.
```
curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/namuh-collector/install.sh | sudo bash
sudo nano /opt/namuh-collector/.env
sudo systemctl restart namuh-collector
sudo journalctl -u namuh-collector -n 30 --no-pager
```
같은 첫 줄을 다시 실행하면 코드만 업데이트합니다(.env·토큰 캐시 유지).

## 과거 기록 채우기 (백필)
```
sudo systemctl stop namuh-collector
sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --backfill 2026-01-02
sudo systemctl start namuh-collector
```
- `--backfill 시작일 [종료일]` — 종료일 기본 어제(한국 날짜). 평일만(주말 포함 `--include-weekends`), 주문·실현이 없는 날은 안 올림(`--push-empty`로 올림), 날짜 사이 1.5초(`--delay-ms`).
- 나무 체결 조회가 1년분까지라 시작일은 364일 전까지. 서비스를 멈추는 이유: 같은 토큰 캐시·호출 한도를 백필이 혼자 쓰게.

## 관리
- 상태 `sudo systemctl status namuh-collector` · 로그 `sudo journalctl -u namuh-collector -f`
- 1회 점검: `sudo systemctl stop namuh-collector && sudo -u nhcollector env NAMUH_STATE_DIR=/var/lib/namuh-collector node --env-file=/opt/namuh-collector/.env /opt/namuh-collector/src/collector.mjs --once ; sudo systemctl start namuh-collector`
- 멈춤 `sudo systemctl disable --now namuh-collector`
- 계좌 바꾸기: 앱 국내 주식 설정에서 토큰 해제 → (필요하면 SQL `select public.nh_clear_snapshots();` 로그인 상태에서) → 새 토큰.
- 테스트(개발): `node --test tests/*.test.mjs` (모의 나무 API) · SQL `node tests/namuh1-sql.pglite.mjs ..` (@electric-sql/pglite 필요)

## 확인 못 한 것(실제 계좌 호출 없이 문서·모의 데이터로만 만듦)
- 응답이 0건일 때 `rsp_msg` 문구(‘조회할 내역이 없습니다’ 류로 판정), 매매구분명 값(‘현금매수’/‘매도’ 등 — ‘매수’·‘매도’ 글자로 판정).
- 기간손익 상세가 매수 행·매도 행을 나눠 주는지(매도 행만 실현으로 합침). 첫 실행 로그의 `주문 n · 실현 n종목`과 HTS 8224 화면을 대조해 주세요.
