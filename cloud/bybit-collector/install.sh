#!/usr/bin/env bash
# Bybit 클라우드 수집기 설치/업데이트 (Ubuntu 22.04/24.04, AWS Lightsail) — 매매일지 v144 'Bybit 일지'
#   curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/bybit-collector/install.sh | sudo bash
# 다시 실행하면 코드만 업데이트합니다(.env 는 절대 덮어쓰지 않음, 비어 있는 Supabase 3줄만 키움 수집기 .env 에서 채움).
# 옵션: BBC_REF=<커밋 또는 브랜치> (기본 main)
set -euo pipefail
REF="${BBC_REF:-main}"
BASE="https://raw.githubusercontent.com/stopfirst/trade-log/${REF}/cloud/bybit-collector"
DIR=/opt/bybit-collector
SVC=bybit-collector
USR=bbcollector
FILES="package.json src/collector.mjs src/bybit.mjs env.template bybit-collector.service"

say(){ printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m[중단] %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "sudo 로 실행하세요:  curl -fsSL $BASE/install.sh | sudo bash"
command -v apt-get >/dev/null || die "Ubuntu/Debian(apt)에서만 지원합니다."

say "1/5 Node.js 24"
need_node=1
if command -v node >/dev/null; then
  major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  [ "${major}" -ge 24 ] && need_node=0
fi
if [ "$need_node" -eq 1 ]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq && apt-get install -y -qq curl ca-certificates gnupg nano >/dev/null
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node -e 'if(+process.versions.node.split(".")[0]<24)process.exit(1)' || die "Node 24 설치 실패"
echo "node $(node -v)"

say "2/5 수집기 파일 받기 (${REF})"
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

say "3/5 설정 파일(.env)"
if [ ! -f "$DIR/.env" ]; then
  install -m 0640 -o root -g "$USR" "$DIR/env.template" "$DIR/.env"
  echo "새 .env 를 만들었습니다."
else
  chown root:"$USR" "$DIR/.env"; chmod 0640 "$DIR/.env"
  echo "기존 .env 유지 (덮어쓰지 않음)."
fi
# Supabase 3줄이 비어 있으면 키움 수집기(.env) 또는 trade-alert(.env)에서 복사 — 값은 화면에 출력하지 않음
SRC=""; for c in /opt/kiwoom-collector/.env /opt/trade-alert/.env; do [ -f "$c" ] && grep -q '^KW_COLLECTOR_TOKEN=kwc_' "$c" && { SRC="$c"; break; }; done
if [ -n "$SRC" ]; then
  for k in SUPABASE_URL SUPABASE_KEY KW_COLLECTOR_TOKEN; do
    if grep -qE "^${k}=(여기에_붙여넣기)?$" "$DIR/.env" || ! grep -q "^${k}=" "$DIR/.env"; then
      v="$(grep -m1 "^${k}=" "$SRC" | cut -d= -f2-)"
      [ -n "$v" ] || continue
      awk -v k="$k" -v v="$v" 'BEGIN{done=0} $0 ~ "^"k"=" {print k"="v; done=1; next} {print} END{if(!done)print k"="v}' "$DIR/.env" > "$DIR/.env.tmp"
      install -m 0640 -o root -g "$USR" "$DIR/.env.tmp" "$DIR/.env"; rm -f "$DIR/.env.tmp"
      echo "$k ← $(basename "$(dirname "$SRC")") .env 에서 복사"
    fi
  done
else
  echo "키움 수집기/trade-alert .env 를 못 찾았습니다 → SUPABASE_URL / SUPABASE_KEY / KW_COLLECTOR_TOKEN 을 직접 넣으세요."
fi

say "4/5 자동 실행(systemd) 등록"
install -m 0644 "$DIR/bybit-collector.service" "/etc/systemd/system/$SVC.service"
systemctl daemon-reload
systemctl enable "$SVC" >/dev/null 2>&1

say "5/5 시작"
if grep -qE '^(BYBIT_API_KEY|BYBIT_API_SECRET|SUPABASE_KEY|KW_COLLECTOR_TOKEN)=(여기에_붙여넣기)?$' "$DIR/.env"; then
  systemctl stop "$SVC" 2>/dev/null || true
  cat <<'EOT'

설치 완료. 이제 .env 에 Bybit 읽기 전용 키를 넣으세요:
  sudo nano /opt/bybit-collector/.env
    - BYBIT_API_KEY=… / BYBIT_API_SECRET=…  ('여기에_붙여넣기'를 지우고 붙여넣기, 따옴표 없이)
    저장 Ctrl+O → Enter, 종료 Ctrl+X
그다음 키 확인(읽기 전용인지) → 시작 → 로그:
  sudo -u bbcollector node --env-file=/opt/bybit-collector/.env /opt/bybit-collector/src/collector.mjs --check
  sudo systemctl restart bybit-collector
  sudo journalctl -u bybit-collector -n 20 --no-pager
EOT
else
  systemctl restart "$SVC"
  sleep 8
  systemctl is-active "$SVC" || true
  journalctl -u "$SVC" -n 12 --no-pager || true
  echo "업데이트 완료"
fi
