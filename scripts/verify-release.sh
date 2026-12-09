#!/usr/bin/env bash
# Release smoke verification (C40CS-57, C40CS-63).
#
# Usage:
#   FRONTEND_URL=https://career-buddy.example.workers.dev \
#   SUPABASE_PROJECT_REF=abcdefghijklmnop \
#   [ALLOWED_ORIGIN=https://...] scripts/verify-release.sh
#
# Exits non-zero if any check fails.
set -uo pipefail

: "${FRONTEND_URL:?Set FRONTEND_URL (e.g. https://your-site.workers.dev)}"
: "${SUPABASE_PROJECT_REF:?Set SUPABASE_PROJECT_REF}"
FRONTEND_URL="${FRONTEND_URL%/}"
ALLOWED_ORIGIN="${ALLOWED_ORIGIN:-$FRONTEND_URL}"
UNTRUSTED_ORIGIN="https://evil.example"
FUNCTIONS_URL="https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1"
FUNCTIONS=(resume jobs profile projects)

RESULTS=()
FAILED=0
BODY="$(mktemp)"
HEADERS="$(mktemp)"
trap 'rm -f "$BODY" "$HEADERS"' EXIT

record() { # record PASS|FAIL "check" "detail"
  RESULTS+=("$1|$2|$3")
  [ "$1" = PASS ] || FAILED=$((FAILED + 1))
}

# request METHOD URL [curl args...] -> prints HTTP status; body/headers in temp files
request() {
  local method="$1" url="$2"
  shift 2
  : >"$BODY"
  : >"$HEADERS"
  curl --silent --max-time 15 --request "$method" \
    --dump-header "$HEADERS" --output "$BODY" --write-out '%{http_code}' \
    "$@" "$url" || true
}

# header NAME -> value of the response header (case-insensitive), CR stripped
header() {
  grep -i "^$1:" "$HEADERS" | tail -n1 | cut -d: -f2- | tr -d '\r' | sed 's/^ *//'
}

# Frontend pages
for page in / /signin /signup; do
  code="$(request GET "${FRONTEND_URL}${page}" --location)"
  if [ "$code" = 200 ]; then record PASS "frontend ${page}" "200"
  else record FAIL "frontend ${page}" "got ${code:-000}"; fi
done

# Edge Function health
for fn in "${FUNCTIONS[@]}"; do
  code="$(request GET "${FUNCTIONS_URL}/${fn}/health")"
  if [ "$code" = 200 ] && grep -q '"status":"ok"' "$BODY" && grep -q "\"service\":\"${fn}\"" "$BODY"; then
    record PASS "${fn} /health" "200 status=ok service=${fn}"
  else
    record FAIL "${fn} /health" "got ${code:-000}: $(head -c 120 "$BODY")"
  fi
done

# CORS preflight
preflight() { # preflight FN ORIGIN
  request OPTIONS "${FUNCTIONS_URL}/$1" \
    -H "Origin: $2" \
    -H "Access-Control-Request-Method: GET" \
    -H "Access-Control-Request-Headers: authorization, content-type"
}

for fn in "${FUNCTIONS[@]}"; do
  code="$(preflight "$fn" "$ALLOWED_ORIGIN")"
  acao="$(header Access-Control-Allow-Origin)"
  vary="$(header Vary)"
  if [ "$code" = 200 ] && [ "$acao" = "$ALLOWED_ORIGIN" ] && grep -qi 'origin' <<<"$vary"; then
    record PASS "${fn} CORS allowed" "200 ACAO=${acao} Vary=${vary}"
  else
    record FAIL "${fn} CORS allowed" "got ${code:-000} ACAO='${acao}' Vary='${vary}'"
  fi

  code="$(preflight "$fn" "$UNTRUSTED_ORIGIN")"
  acao="$(header Access-Control-Allow-Origin)"
  if [ "$code" = 403 ] && [ -z "$acao" ]; then
    record PASS "${fn} CORS untrusted" "403, no ACAO"
  else
    record FAIL "${fn} CORS untrusted" "got ${code:-000} ACAO='${acao}'"
  fi
done

# Invalid job id must be a clean 4xx, not 500 (C40CS-66 regression)
code="$(request GET "${FUNCTIONS_URL}/jobs/does-not-exist" -H "Origin: ${ALLOWED_ORIGIN}")"
if [[ "$code" =~ ^4[0-9][0-9]$ ]]; then record PASS "jobs invalid id" "$code"
else record FAIL "jobs invalid id" "got ${code:-000}, want 4xx"; fi

# Summary
echo
echo "Release smoke: frontend=${FRONTEND_URL} project=${SUPABASE_PROJECT_REF} origin=${ALLOWED_ORIGIN}"
printf '%-6s  %-24s  %s\n' RESULT CHECK DETAIL
printf '%-6s  %-24s  %s\n' ------ ------------------------ ------
for row in "${RESULTS[@]}"; do
  IFS='|' read -r status check detail <<<"$row"
  printf '%-6s  %-24s  %s\n' "$status" "$check" "$detail"
done
echo
echo "${#RESULTS[@]} checks, $FAILED failed."
[ "$FAILED" -eq 0 ]
