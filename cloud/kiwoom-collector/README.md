# 키움 클라우드 수집기 (v17 · 수집기 1.4.1)

내 서버(AWS Lightsail, 키움 App Key에 등록한 고정 IP)에서 키움 미국주식 **조회 전용** API
(ust21150 주문, ust21070 잔고, ust21640 일별 실현손익, ust21160 USD 예수금)를 읽어 Supabase `kw_snapshots`에 올립니다.
매매일지 앱(US)은 로그인 상태에서 그 행을 읽어 PC 서버 동기화와 같은 방식(KJ.apply)으로 반영합니다.

- 주기: 미국 동부 04:00–20:00 평일(프리·애프터 포함) 1분, 그 외 평일 15분, 주말 30분.
  장중에는 오늘(한국 날짜)을 매분, 어제(한국 날짜)를 5분마다 조회합니다.
- 전송: 주문·실현손익·수량이 바뀌면 즉시, 시세만 바뀌면 최대 10분마다.
- 키움 오류 시 지수 백오프(요청 한도 2→15분, 인증 5→30분, 네트워크 1→10분).
- Supabase 쓰기: Publishable key + 수집기 토큰(kwc_…)으로 `kw_push` RPC만 호출. service_role 키는 거부합니다.
- 키움 App Key/Secret/계좌번호는 이 서버 `/opt/kiwoom-collector/.env`에만 있습니다.
- USD 예수금(1.1.0): `ust21160 미국주식 예수금 상세`의 가장 먼 결제일 열(`d4…d0_usd_fx_entr`, 미결제 매수·매도 반영)을
  잔고 스냅샷 `summary.cash`에 넣습니다. 앱은 주식 평가금액(ust21070 `tot_evlt_amt`) + 이 값을 US 계좌 기준액으로 씁니다.
  원화 예수금(`won_entr`)은 표시만 하고 합산하지 않습니다. 조회 실패 시에도 주식·손익 전송은 계속합니다.

- 장 마감 잔액(1.2.0): 미국 평일 **동부 16:10 이후 첫 회차**에 `주식 평가금액(ust21070) + USD 예수금(ust21160)`
  (앱 ACCOUNT BASIS와 같은 값, 센트 반올림)을 `kw_push_balance` RPC로 Supabase `acct_snapshots`(market `us`)에 올립니다.
  날짜는 그 시각의 **한국 날짜**(키움·앱 US 캘린더와 같은 기준 — 동부 16:10은 항상 다음 날 한국 새벽, 금요일 마감은 한국 토요일 → 앱은 금요일 칸에 표시).
  하루 첫 마감값만 저장(재시작해도 덮어쓰지 않음). 예수금·잔고가 5분 넘게 오래됐거나 조회 실패면 다음 회차에 다시 시도(동부 자정까지).
  `balance-snapshot.sql`이 아직 없으면 경고만 남기고 주문·손익 수집은 그대로 계속합니다. 끄려면 `.env`에 `KW_CLOSE_DISABLED=1`.
  로그: `장 마감 잔액 2026-10-13(미국 2026-10-12 마감) · 2115.25 USD = 주식 … + USD 예수금 …`

- 차트 봉(1.3.0, 매매일지 v164): 미국 주식 거래 상세 캔들 차트용 봉을 키움 **차트 조회 TR**(usa06011 분봉, usa06012 일봉, `POST /api/us/chart`, 조회 전용)로 받아
  Supabase `kw_bars`(`cloud/kiwoom-chart1.sql`)에 올립니다. 대상: 키움 체결이 있는 종목의 그 거래일 1분봉(한국 날짜 D 08:00 ~ D+1 14:00 KST)·전후 60분봉(−12일~+3일)·
  일봉(약 400일), 지금 보유 종목의 오늘 1분봉. 오늘 것은 5분마다 다시, 끝난 날은 한 번만. 앱이 차트를 열었는데 봉이 없으면 앱이 `kw_chart_req`에 요청을 넣고,
  수집기가 30초마다 확인해 처리합니다(과거 거래 차트는 이 경로로 채워짐).
  - 거래소(stex_tp ND/NY/NA): 주문·잔고 조회 응답의 거래소명(stex_nm)으로, 모르면 일봉을 ND→NY→NA 순으로 한 번씩 조회해 찾습니다.
  - 호출 간격: 차트 조회는 0.45초 이상 간격(키움 차트 TR 초당 5회·피크 3회 한도 아래), 주문·손익 조회가 도는 동안은 기다립니다. 요청 한도(429·코드 1700~1702)면 2→15분 쉼.
  - 시각: 분봉 `cntr_tm`의 시간대가 명세에 없습니다. 데이터에서 근거(영업일자 bus_dt와 날짜 비교, ET로 읽으면 미래가 되는 봉)를 찾으면 그 시간대로,
    없으면 미국 동부(America/New_York)로 해석합니다. 행마다 원문 시각(tm)과 해석한 시간대(tz)를 함께 저장합니다. 고정하려면 `.env`에 `KW_CHART_TZ=America/New_York` 또는 `Asia/Seoul`.
  - 수정주가 미적용(upd_stkpc_tp=0, 실제 체결가와 비교하려고), 환율 미적용(USD).
  - `kiwoom-chart1.sql`이 없으면 경고 한 번 남기고 30분마다 다시 확인(주문·손익 수집은 그대로). 끄려면 `.env`에 `KW_CHART_DISABLED=1`.
  - 확인: `sudo -u kwcollector node --disable-warning=ExperimentalWarning --env-file=/opt/kiwoom-collector/.env /opt/kiwoom-collector/src/collector.ts --chart-once`
    (서비스를 잠깐 멈추고 실행 권장) · 로그 `sudo journalctl -u kiwoom-collector -n 50 --no-pager | grep 차트`

## 설치 (Lightsail 브라우저 SSH)
```
curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/kiwoom-collector/install.sh | sudo bash
sudo nano /opt/kiwoom-collector/.env
sudo systemctl restart kiwoom-collector
sudo journalctl -u kiwoom-collector -n 30 --no-pager
```
같은 첫 줄을 다시 실행하면 코드만 업데이트합니다(.env 유지).

## 과거 기록 한 번에 채우기 (백필)
```
sudo systemctl stop kiwoom-collector
sudo -u kwcollector node --disable-warning=ExperimentalWarning --env-file=/opt/kiwoom-collector/.env /opt/kiwoom-collector/src/collector.ts --backfill 2026-01-01
sudo systemctl start kiwoom-collector
```
- `--backfill 시작일 [종료일]` — 종료일 기본값은 어제(한국 날짜). 오래된 날짜부터 하루씩 조회·전송합니다.
- 한국 일요일은 건너뜁니다(미국장이 없음). 토요일은 금요일 미국장이 새벽까지 이어지므로 조회합니다. 일요일도 조회하려면 `--include-sundays`.
- 주문·실현손익이 모두 없는 날은 올리지 않습니다(같은 날짜의 수동 기록이 가려지지 않도록). 올리려면 `--push-empty`.
- 날짜 사이 1.5초 대기(`--delay-ms 3000`처럼 조정). 키움 요청 한도(HTTP 429 또는 코드 1700/1701/1702)는 60초→최대 5분 대기 후 재시도,
  Supabase 분당 60회 제한은 65초 대기 후 재시도. 인증·토큰 오류는 즉시 멈춤. 실패한 날짜는 마지막 줄에 모아 보여 줍니다.
- Supabase는 400일 이내 날짜만 받습니다(시작일은 399일 전까지).
- 각 날짜의 보유잔고·예수금은 "백필 실행 시점" 값입니다(asOf가 그 시각). 앱은 가장 최근 asOf의 잔고만 현재 잔고로 쓰므로 과거 날짜에 잘못 붙지 않습니다.
- 같은 명령을 다시 실행해도 안전합니다(같은 날짜는 더 새 값으로 덮어씀).
- 백필 동안 서비스를 멈추는 이유: 키움 토큰·요청 한도와 Supabase 분당 한도를 백필이 혼자 쓰게 하려는 것입니다.

## 관리
- 상태: `sudo systemctl status kiwoom-collector`
- 실시간 로그: `sudo journalctl -u kiwoom-collector -f` (Ctrl+C로 나가기)
- 1회 점검: `sudo -u kwcollector node --env-file=/opt/kiwoom-collector/.env /opt/kiwoom-collector/src/collector.ts --once`
- 멈춤/해제: `sudo systemctl disable --now kiwoom-collector`
- 테스트(개발): `node --test tests/*.test.ts` (Node 24, 차트 = tests/chart.test.ts 모의 키움 응답)

## 미국 장중 한국 자정 넘김(1.4.1, 매매일지 v172)
미국 장(동부 04:00–20:00)은 한국 자정을 넘어갑니다. 키움 주문일은 그 장이 시작한 한국 날짜(예: 12-28 밤 장 = 12-28)라,
한국 자정 뒤(00:00–10:00 KST, 서머타임 09:00)에도 그 날짜에 체결·실현손익이 쌓입니다. 1.4.0까지는 자정 뒤 그 날짜를 '어제'로 5분마다만 다시 봤고,
1.4.1부터 장중에는 '장 시작 한국 날짜'와 '오늘'을 매분 조회·전송합니다. 장중 그 날짜가 바뀌지 않으면 15분마다 '확인 날짜 · 변경 없음' 한 줄을 남깁니다.

## STOP 가격(1.4.0, 매매일지 v169)
- ust21150 주문 행의 `stop_pric`(STOP가격, USD)이 있고 0보다 크면 그 주문 행에 `stopPrice`(+ 주문시간 원문 `orderTime`)를 붙여 기존 `kw_push` 스냅샷으로 올립니다(새 SQL 없음, 주문 행은 jsonb).
- 스탑 없는 주문 행은 예전과 같습니다. 칸이 이상하면 그 칸만 버리고 주문 수집은 계속합니다.
- 앱은 미국 주식 거래의 최초 손절이 비어 있을 때만 진입 뒤 같은 종목·반대 방향 첫 STOP 가격으로 채웁니다.
- 키움 HTS 안에서만 도는 감시주문(자동감시·스탑로스 설정 등)은 실제 주문이 나가기 전까지 API 주문 내역에 안 잡힐 수 있습니다.
- 끄기: `.env`에 `KW_STOP_DISABLED=1` → `sudo systemctl restart kiwoom-collector`.
