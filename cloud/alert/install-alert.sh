#!/usr/bin/env bash
# 매매일지 손실한도 판정 v1.6 알림 + 텔레그램 즉시 복기 · 현물 포함 분모 · 매일 복기 알림 · 서버 일일 백업 · flow-chart 존 터치 알림 · 복수매매 차단 알림 · 방향 전환 감지 · 복기 알림 단타 제외 · 오늘은 여기까지 연속 손실 · 탄창 하위계정 · 앱 새 출발 기준 시각 · 텔레그램 /risk · 즉시 복기 1R 합산 · 새 출발 즉시 반영 · 미국 하루 UTC(trade-alert 2.24.0) 설치/업데이트 (Ubuntu 22.04/24.04, AWS Lightsail)
#   curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/alert/install-alert.sh | sudo bash
# 다시 실행하면 코드만 업데이트합니다(.env와 알림 기록은 절대 덮어쓰지 않음).
# 키움 수집기(kiwoom-collector)와 별개의 서비스입니다. 수집기는 건드리지 않습니다.
# 옵션: TA_REF=<커밋 또는 브랜치> (기본 main)
set -euo pipefail
REF="${TA_REF:-main}"
BASE="https://raw.githubusercontent.com/stopfirst/trade-log/${REF}/cloud/alert"
DIR=/opt/trade-alert
SVC=trade-alert
USR=tradealert
STATE=/var/lib/trade-alert
KWC_ENV=/opt/kiwoom-collector/.env
FILES="package.json src/alert.mjs src/risk.mjs src/format.mjs src/quick.mjs src/remind.mjs src/spot.mjs src/calendar.mjs src/sources.mjs src/day.mjs src/hl-balance.cjs src/backup.mjs src/zones.mjs src/zonewatch.mjs src/revenge.mjs src/flip.mjs src/scalp.mjs src/mag.mjs src/fresh.mjs src/riskcmd.mjs src/pool.mjs env.template trade-alert.service trade-alert-backup.service trade-alert-backup.timer"

say(){ printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m[중단] %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "sudo 로 실행하세요:  curl -fsSL $BASE/install-alert.sh | sudo bash"
command -v apt-get >/dev/null || die "Ubuntu/Debian(apt)에서만 지원합니다."

say "1/5 Node.js 확인"
need_node=1
if command -v node >/dev/null; then
  major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  [ "${major}" -ge 22 ] && need_node=0
fi
if [ "$need_node" -eq 1 ]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates gnupg nano >/dev/null
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node -e 'if(+process.versions.node.split(".")[0]<22)process.exit(1)' || die "Node 22 이상 설치 실패"
echo "node $(node -v)"

say "2/5 알림 파일 받기 (${REF})"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
curl -fsSL "$BASE/SHA256SUMS" -o "$TMP/SHA256SUMS" || die "SHA256SUMS 다운로드 실패 ($BASE)"
for f in $FILES; do
  mkdir -p "$TMP/$(dirname "$f")"
  curl -fsSL "$BASE/$f" -o "$TMP/$f" || die "다운로드 실패: $f"
done
( cd "$TMP" && sha256sum -c --quiet SHA256SUMS ) || die "파일 무결성(SHA256) 확인 실패. 잠시 후 다시 실행하세요."

id -u "$USR" >/dev/null 2>&1 || useradd --system --home-dir "$DIR" --shell /usr/sbin/nologin "$USR"
mkdir -p "$DIR/src"
for f in $FILES; do install -m 0644 -o root -g root "$TMP/$f" "$DIR/$f"; done
install -m 0644 -o root -g root "$TMP/SHA256SUMS" "$DIR/SHA256SUMS"
install -d -m 0700 -o "$USR" -g "$USR" "$STATE"
install -d -m 0700 -o "$USR" -g "$USR" "$DIR/backups"   # 2.9.0 서버 일일 백업 보관 폴더(gzip JSON, 30일)

say "3/5 설정 파일(.env)"
if [ ! -f "$DIR/.env" ]; then
  install -m 0640 -o root -g "$USR" "$DIR/env.template" "$DIR/.env"
  echo "새 .env를 만들었습니다."
  if [ -f "$KWC_ENV" ]; then
    # 키움 수집기 .env에서 Supabase 3줄만 복사합니다(값은 화면에 출력하지 않음).
    copied=0
    for k in SUPABASE_URL SUPABASE_KEY KW_COLLECTOR_TOKEN; do
      line="$(grep -E "^${k}=" "$KWC_ENV" | tail -n 1 || true)"
      if [ -n "$line" ] && ! printf '%s' "$line" | grep -q '여기에_붙여넣기'; then
        awk -v k="$k" -v l="$line" 'BEGIN{FS="="} $1==k{print l; next} {print}' "$DIR/.env" > "$DIR/.env.tmp"
        cat "$DIR/.env.tmp" > "$DIR/.env"; rm -f "$DIR/.env.tmp"; copied=$((copied+1))
      fi
    done
    echo "키움 수집기 설정에서 Supabase 값 ${copied}/3줄을 복사했습니다."
  fi
else
  echo "기존 .env 유지 (덮어쓰지 않음)."
fi
chown root:"$USR" "$DIR/.env"; chmod 0640 "$DIR/.env"

say "4/5 자동 실행(systemd) 등록"
install -m 0644 "$DIR/trade-alert.service" "/etc/systemd/system/$SVC.service"
# 2.9.0: 매일 06:40 KST 서버 백업(oneshot + timer). 끄기: sudo systemctl disable --now trade-alert-backup.timer
install -m 0644 "$DIR/trade-alert-backup.service" "/etc/systemd/system/trade-alert-backup.service"
install -m 0644 "$DIR/trade-alert-backup.timer" "/etc/systemd/system/trade-alert-backup.timer"
systemctl daemon-reload
systemctl enable "$SVC" >/dev/null 2>&1
if [ "${TA_BACKUP:-1}" = "1" ]; then systemctl enable --now trade-alert-backup.timer >/dev/null 2>&1 && echo "서버 일일 백업 타이머 켜짐 (매일 06:40 KST, $DIR/backups)"; fi

say "5/5 시작"
if grep -q '여기에_붙여넣기' "$DIR/.env"; then
  systemctl stop "$SVC" 2>/dev/null || true
  cat <<'EOT'

설치 완료. 이제 .env에 텔레그램 값을 넣으세요:
  sudo nano /opt/trade-alert/.env
    - TELEGRAM_BOT_TOKEN (BotFather가 준 토큰)
    - SUPABASE_KEY / KW_COLLECTOR_TOKEN 이 '여기에_붙여넣기'로 남아 있으면 앱에서 복사한 값
    저장 Ctrl+O → Enter, 종료 Ctrl+X
대화방 번호 찾기(봇에게 먼저 아무 메시지를 보낸 뒤):
  sudo -u tradealert node --env-file=/opt/trade-alert/.env /opt/trade-alert/src/alert.mjs --find-chat
  → 나온 TELEGRAM_CHAT_ID=… 줄을 .env에 넣기
테스트 메시지:
  sudo -u tradealert node --env-file=/opt/trade-alert/.env /opt/trade-alert/src/alert.mjs --test
시작과 로그:
  sudo systemctl restart trade-alert
  sudo journalctl -u trade-alert -n 30 --no-pager
EOT
else
  if ! grep -q '^# \[손실한도 판정 v1.2\]' "$DIR/.env"; then
    # 2.0.0 새 설정(주석 = 기본값)을 기존 .env 끝에 덧붙입니다. 기존 값은 그대로.
    sed -n '/^# \[손실한도 판정 v1.2\]/,$p' "$DIR/env.template" >> "$DIR/.env"
    echo "기존 .env에 손실한도 판정 v1.2 설정 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[즉시 복기 2.6.0\]' "$DIR/.env"; then
    # 2.6.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(QUICK_REVIEW=1), Supabase alert9.sql 필요(없으면 질문 안 함·알림은 그대로).
    sed -n '/^# \[즉시 복기 2.6.0\]/,/^# \[손실한도 판정 v1.6\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 텔레그램 즉시 복기(QUICK_REVIEW) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[현물 포함 분모 2.7.0\]' "$DIR/.env"; then
    sed -n '/^# \[현물 포함 분모 2.7.0\]/,/^# \[손실한도 판정 v1.6\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 현물 포함 분모(SPOT_IN_BASIS) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[서버 백업 2.9.0\]' "$DIR/.env"; then
    # 2.9.0 안내(주석)만 덧붙입니다. 기본 = 매일 06:40 KST, 30일 보관, 사진 포함, 실패 때만 텔레그램. Supabase alert13.sql 필요.
    sed -n '/^# \[서버 백업 2.9.0\]/,/^# \[존 알림 2.10.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 서버 일일 백업(BACKUP_*) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[존 알림 2.10.0\]' "$DIR/.env"; then
    # 2.10.0 안내(주석)만 덧붙입니다. 기본 = 꺼짐(ZONE_ALERT=0). 켜기: ZONE_ALERT=1 또는 텔레그램 /zones on. 새 SQL 없음.
    sed -n '/^# \[존 알림 2.10.0\]/,/^# \[복수매매 알림 2.11.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 flow-chart 존 터치 알림(ZONE_*) 안내(주석)를 덧붙였습니다. 켜기: ZONE_ALERT=1 또는 텔레그램 /zones on"
  fi
  if ! grep -q '^# \[복수매매 알림 2.11.0\]' "$DIR/.env"; then
    # 2.11.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(REVENGE_ALERT=1, 15분·3연패). 기록은 Supabase alert15.sql(없으면 텔레그램만).
    sed -n '/^# \[복수매매 알림 2.11.0\]/,/^# \[방향 전환 알림 2.13.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 복수매매 차단 알림(REVENGE_*) 안내(주석)를 덧붙였습니다. 끄기: REVENGE_ALERT=0"
  fi
  if ! grep -q '^# \[방향 전환 알림 2.13.0\]' "$DIR/.env"; then
    # 2.13.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(FLIP_ALERT=1, 5분). 기록은 Supabase alert17.sql(없으면 텔레그램만).
    sed -n '/^# \[방향 전환 알림 2.13.0\]/,/^# \[복기 알림 단타 제외 2.14.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 방향 전환 감지(FLIP_*) 안내(주석)를 덧붙였습니다. 끄기: FLIP_ALERT=0"
  fi
  if ! grep -q '^# \[복기 알림 단타 제외 2.14.0\]' "$DIR/.env"; then
    # 2.14.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(앱 설정 단타 기준, 없으면 SCALP_MIN=30). 판정 데이터는 Supabase alert18.sql(없으면 예전처럼 단타도 알림).
    sed -n '/^# \[복기 알림 단타 제외 2.14.0\]/,/^# \[오늘은 여기까지 연속 2.15.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 복기 알림 단타 제외(SCALP_MIN) 안내(주석)를 덧붙였습니다. 끄기: SCALP_MIN=0"
  fi
  if ! grep -q '^# \[오늘은 여기까지 연속 2.15.0\]' "$DIR/.env"; then
    # 2.15.0 안내(주석)만 덧붙입니다. 기본 = 연속(consecutive). 예전 횟수 방식: DAILY_LOSS_STREAK_MODE=count. 새 SQL 없음.
    sed -n '/^# \[오늘은 여기까지 연속 2.15.0\]/,/^# \[탄창 하위계정 2.16.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 '오늘은 여기까지' 연속 손실(DAILY_LOSS_STREAK_MODE) 안내(주석)를 덧붙였습니다. 예전 방식: DAILY_LOSS_STREAK_MODE=count"
  fi
  if ! grep -q '^# \[탄창 하위계정 2.16.0\]' "$DIR/.env"; then
    # 2.16.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(MAG=1, 탄창이 정해졌을 때만). 앱 설정 읽기·탄창 수집은 Supabase alert20.sql(없으면 HL_SUBS만).
    sed -n '/^# \[탄창 하위계정 2.16.0\]/,/^# \[새 출발 2.17.0\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 탄창 하위계정(MAG·HL_SUBS) 안내(주석)를 덧붙였습니다. 끄기: MAG=0 · 오늘 탄창: --mag-dry"
  fi
  if ! grep -q '^# \[새 출발 2.17.0\]' "$DIR/.env"; then
    # 2.17.0 안내(주석)만 덧붙입니다. 기본 = 켜짐(FRESH_START=1). 앱 새 출발 읽기는 Supabase alert21.sql(없으면 2.16.0처럼).
    sed -n '/^# \[새 출발 2.17.0\]/,$p' "$DIR/env.template" >> "$DIR/.env"
    echo "기존 .env에 앱 새 출발(FRESH_START) 안내(주석)를 덧붙였습니다. 끄기: FRESH_START=0"
  fi
  if ! grep -q '^# \[손실한도 판정 v1.6\]' "$DIR/.env"; then
    # 2.4.0 안내(주석)만 덧붙입니다. 설정할 값 없음(주·월 분모 = 기간 시작 직전 마감 잔액, 새 SQL 없음).
    sed -n '/^# \[손실한도 판정 v1.6\]/,/^# \[손실한도 판정 v1.5\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 손실한도 판정 v1.6(주·월 분모 = 기간 시작 직전 마감) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[손실한도 판정 v1.5\]' "$DIR/.env"; then
    # 2.3.0 안내(주석)만 덧붙입니다. 설정할 값 없음(주·월·연속 손실 = 실현손익, Supabase alert5.sql 필요).
    sed -n '/^# \[손실한도 판정 v1.5\]/,/^# \[손실한도 판정 v1.4\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 손실한도 판정 v1.5(주·월 실현손익 기준) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[손실한도 판정 v1.4\]' "$DIR/.env"; then
    # 2.2.0 안내(주석)만 덧붙입니다. RISK_START_DATE 값이 없으면 기준일 없음(기존 동작).
    sed -n '/^# \[손실한도 판정 v1.4\]/,/^# \[손실한도 판정 v1.3\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 손실한도 판정 v1.4(한도 기준일) 안내(주석)를 덧붙였습니다."
  fi
  if ! grep -q '^# \[손실한도 판정 v1.3\]' "$DIR/.env"; then
    # 2.1.0 안내(주석)만 덧붙입니다. 값을 바꾸지 않으면 기본 = 하루 한도 실현손익·전일 마감 기준.
    sed -n '/^# \[손실한도 판정 v1.3\]/,/^# \[손실한도 판정 v1.2\]/p' "$DIR/env.template" | sed '$d' >> "$DIR/.env"
    echo "기존 .env에 손실한도 판정 v1.3 안내(주석)를 덧붙였습니다."
  fi
  systemctl restart "$SVC"
  sleep 3
  systemctl --no-pager --lines=0 status "$SVC" | head -n 3 || true
  echo
  echo "업데이트 완료 · 로그 보기: sudo journalctl -u trade-alert -n 30 --no-pager"
fi
