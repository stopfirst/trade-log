#!/usr/bin/env bash
# 나무증권 클라우드 수집기 설치/업데이트 (Ubuntu 22.04/24.04, AWS Lightsail) — 매매일지 v173 '국내 주식' · 수집기 1.1.1
#   curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/main/cloud/namuh-collector/install.sh | sudo bash
# 다시 실행하면 코드만 업데이트합니다(.env·토큰 캐시는 절대 덮어쓰지 않음).
# 보안(2027-01-02, 점검 M1): 기본은 아래 PIN_REF 커밋의 파일을 받아 **이 스크립트에 박힌 PIN_SUMS 해시**와 대조합니다
#   (같은 곳의 SHA256SUMS 는 믿지 않음). 가장 안전한 실행은 스크립트 자체도 커밋 SHA 주소로 받는 것:
#   curl -fsSL https://raw.githubusercontent.com/stopfirst/trade-log/<커밋 SHA>/cloud/namuh-collector/install.sh | sudo bash
# 옵션: NHC_REF=<커밋 SHA 또는 브랜치> — 직접 고른 버전. 파일이 고정 해시와 같으면 그대로 설치, 다르면 경고 후
#   그 버전의 SHA256SUMS 로만 확인(예전 동작, 전송 손상만 막음). 새 버전 고정: node cloud/tools/pin-install.mjs <머지 커밋 SHA>
set -euo pipefail
# >>> PIN (cloud/tools/pin-install.mjs 가 씀 — 손으로 고치지 말 것)
PIN_REF=136b3b4ce62db7c6eb5e891431e8281932c563e2
PIN_SUMS='
8788f02d14a8f49b35190ccfa3d3ad8abafe95ee18655015849e021bcf9fe7a7  package.json
82ce490bafca332bb3d878e3a04c32ae1ca28cda69dbdef32efe65ebfa0a8287  src/collector.mjs
86c3866f031437122e7cdcb3638ad935335b98202ffa90fc67987a5f774d5d73  src/namuh.mjs
632bd16b501db2fb91d9985558be6354bacd80b917bf5d4ad7697e403aebc666  src/nhtoken.mjs
d5214e48fc3b27319d6a51dd06fb4bf276adb27ed464b1317ee51cbe79ded5f6  env.template
935bde983504cd83f9af3cd6c3954ca0c4f598babb116379fcd6905735efbc76  namuh-collector.service
'
# <<< PIN
REF="${NHC_REF:-$PIN_REF}"
BASE="https://raw.githubusercontent.com/stopfirst/trade-log/${REF}/cloud/namuh-collector"
DIR=/opt/namuh-collector
SVC=namuh-collector
USR=nhcollector
FILES="package.json src/collector.mjs src/namuh.mjs src/nhtoken.mjs env.template namuh-collector.service"

say(){ printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m[중단] %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || die "sudo 로 실행하세요:  curl -fsSL $BASE/install.sh | sudo bash"
command -v apt-get >/dev/null || die "Ubuntu/Debian(apt)에서만 지원합니다."

say "1/5 기본 패키지"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg nano >/dev/null

say "2/5 Node.js 24"
need_node=1
if command -v node >/dev/null; then
  major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  [ "${major}" -ge 24 ] && need_node=0
fi
if [ "$need_node" -eq 1 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node -e 'if(+process.versions.node.split(".")[0]<24)process.exit(1)' || die "Node 24 설치 실패"
echo "node $(node -v)"

say "3/5 수집기 파일 받기 (${REF})"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
for f in $FILES; do
  mkdir -p "$TMP/$(dirname "$f")"
  curl -fsSL "$BASE/$f" -o "$TMP/$f" || die "다운로드 실패: $f"
done
printf '%s\n' "$PIN_SUMS" | sed '/^[[:space:]]*$/d' > "$TMP/PIN_SUMS"
if ( cd "$TMP" && sha256sum -c --quiet --strict PIN_SUMS ) >/dev/null 2>&1; then
  cp "$TMP/PIN_SUMS" "$TMP/SHA256SUMS"
  echo "무결성 확인: 스크립트에 고정된 SHA256 $(wc -l < "$TMP/PIN_SUMS")개 일치 (PIN ${PIN_REF:0:12}, 받은 곳 ${REF:0:12})"
elif [ -n "${NHC_REF:-}" ] && [ "$REF" != "$PIN_REF" ]; then
  printf '\n\033[1;33m[경고] NHC_REF=%s 의 파일이 이 스크립트에 고정된 해시와 다릅니다 → 그 버전의 SHA256SUMS(같은 출처)로만 확인합니다.\033[0m\n' "$REF" >&2
  curl -fsSL "$BASE/SHA256SUMS" -o "$TMP/SHA256SUMS" || die "SHA256SUMS 다운로드 실패 ($BASE)"
  ( cd "$TMP" && sha256sum -c --quiet SHA256SUMS ) || die "파일 무결성(SHA256) 확인 실패. 잠시 후 다시 실행하세요."
else
  die "파일 무결성 확인 실패: 받은 파일이 이 스크립트에 고정된 SHA256 과 다릅니다(PIN ${PIN_REF:0:12}). 설치를 중단합니다 — 저장소 변조 또는 전송 오류일 수 있습니다."
fi

id -u "$USR" >/dev/null 2>&1 || useradd --system --home-dir "$DIR" --shell /usr/sbin/nologin "$USR"
mkdir -p "$DIR/src"
for f in $FILES; do install -m 0644 -o root -g root "$TMP/$f" "$DIR/$f"; done
install -m 0644 -o root -g root "$TMP/SHA256SUMS" "$DIR/SHA256SUMS"
# 토큰·종목 마스터 캐시(백필을 sudo -u nhcollector 로 돌려도 같은 토큰을 씀)
install -d -m 0700 -o "$USR" -g "$USR" /var/lib/namuh-collector

say "4/5 설정 파일(.env)"
if [ ! -f "$DIR/.env" ]; then
  install -m 0640 -o root -g "$USR" "$DIR/env.template" "$DIR/.env"
  echo "새 .env를 만들었습니다 (값은 비어 있음)."
else
  chown root:"$USR" "$DIR/.env"; chmod 0640 "$DIR/.env"
  echo "기존 .env 유지 (덮어쓰지 않음)."
  # 1.1.0: NH 토큰 Worker 설정 3줄이 없으면 끝에 덧붙임(기존 줄은 그대로). 두 값은 사용자가 nano 로 채움
  if ! grep -q '^NH_TOKEN_URL=' "$DIR/.env"; then
    cat >> "$DIR/.env" <<'EOT'

# [4] 1.1.0 나무 접근 토큰은 chart-viewer Worker 한 곳에서 받음(앱키당 유효 토큰 1개 → 따로 발급하면 서로 무효화).
#     Cloudflare Zero Trust 서비스 토큰 namuh-collector 의 Client ID(….access)·Client Secret 을 붙여넣기.
#     셋 중 하나라도 비면 '설정 필요' — 나무를 전혀 부르지 않습니다(장중 경합 방지).
NH_TOKEN_URL=https://chart-viewer.stopfirst-cv.workers.dev/api/kr/nhtoken
NH_TOKEN_CF_CLIENT_ID=여기에_붙여넣기
NH_TOKEN_CF_CLIENT_SECRET=여기에_붙여넣기
EOT
    echo ".env 끝에 1.1.0 NH 토큰 Worker 설정 3줄 추가 (NH_TOKEN_CF_CLIENT_ID / NH_TOKEN_CF_CLIENT_SECRET 두 값을 채우세요)."
  fi
fi

say "5/5 자동 실행(systemd) 등록"
install -m 0644 "$DIR/namuh-collector.service" "/etc/systemd/system/$SVC.service"
systemctl daemon-reload
systemctl enable "$SVC" >/dev/null 2>&1
if grep -q '여기에_붙여넣기' "$DIR/.env"; then
  systemctl stop "$SVC" 2>/dev/null || true
  cat <<'EOT'

설치/업데이트 완료. 수집기는 멈춰 둡니다 — .env 에 '여기에_붙여넣기' 가 남아 있습니다:
  sudo nano /opt/namuh-collector/.env
    - 앱(국내 주식 일지 → 설정 → 나무증권 클라우드 수집)에서 복사한 3줄
      (SUPABASE_URL / SUPABASE_KEY / NH_COLLECTOR_TOKEN)
    - NAMUH_APPKEY / NAMUH_APPSECRET
    - NH_TOKEN_CF_CLIENT_ID / NH_TOKEN_CF_CLIENT_SECRET (Cloudflare 서비스 토큰 namuh-collector, 1.1.0)
    저장 Ctrl+O → Enter, 종료 Ctrl+X
그다음 시작하고 확인:
  sudo systemctl restart namuh-collector
  sudo journalctl -u namuh-collector -n 30 --no-pager
EOT
else
  systemctl restart "$SVC"
  sleep 3
  systemctl --no-pager --lines=0 status "$SVC" | head -n 3 || true
  echo
  echo "업데이트 완료(수집기 $(node -p "require('$DIR/package.json').version" 2>/dev/null || echo ?)) · 로그 보기: sudo journalctl -u namuh-collector -n 30 --no-pager"
fi
