#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${CF_ENV_FILE:-.env.cloudflare}"
if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  set -a
  source "$ENV_FILE"
  set +a
fi

PROJECT_NAME="${CF_PAGES_PROJECT:-domain-monster}"
BRANCH="${CF_PAGES_BRANCH:-main}"
BUILD_DIR="${CF_PAGES_BUILD_DIR:-build/client}"
ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  echo "❌ CLOUDFLARE_API_TOKEN is required."
  echo "   export CLOUDFLARE_API_TOKEN=..."
  exit 1
fi

if [[ -z "$ACCOUNT_ID" ]]; then
  echo "❌ CLOUDFLARE_ACCOUNT_ID is required."
  echo "   export CLOUDFLARE_ACCOUNT_ID=..."
  exit 1
fi

if [[ ! -d "$BUILD_DIR" ]]; then
  echo "❌ Build output not found at '$BUILD_DIR'."
  echo "   Run: npm run build"
  exit 1
fi

# Cloudflare Pages + React Router SPA fallback guard:
# React Router may emit `/* /__spa-fallback.html 200`, which can loop via 308 on Pages.
# Prefer a stable fallback rewrite to index.html.
if [[ -f "public/_redirects" ]]; then
  cp public/_redirects "$BUILD_DIR/_redirects"
  echo "→ Applied Cloudflare redirects from public/_redirects"
fi

export CLOUDFLARE_ACCOUNT_ID="$ACCOUNT_ID"

TMP_LOG="$(mktemp)"
cleanup() {
  rm -f "$TMP_LOG"
}
trap cleanup EXIT

# Preflight: make sure project is checked in the requested account.
PROJECT_STATUS="$(
  curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/pages/projects/$PROJECT_NAME" \
    | python3 -c 'import json,sys
try:
    d = json.load(sys.stdin)
except Exception:
    print("invalid")
    raise SystemExit(0)
if d.get("success"):
    print("exists")
else:
    errors = d.get("errors") or []
    msg = (errors[0].get("message") if errors else "").lower()
    print("missing" if "not found" in msg else "error")'
)"

if [[ "$PROJECT_STATUS" == "missing" ]]; then
  echo "→ Creating Cloudflare Pages project '$PROJECT_NAME' in account '$ACCOUNT_ID'"
  npx --yes wrangler pages project create "$PROJECT_NAME" --production-branch "$BRANCH" >"$TMP_LOG" 2>&1 || {
    cat "$TMP_LOG"
    exit 1
  }
elif [[ "$PROJECT_STATUS" == "error" || "$PROJECT_STATUS" == "invalid" ]]; then
  echo "❌ Cloudflare API preflight failed for account '$ACCOUNT_ID' and project '$PROJECT_NAME'."
  echo "   Verify token permissions and account id."
  exit 1
else
  echo "→ Cloudflare Pages project exists in target account: $PROJECT_NAME"
fi

echo "→ Deploying '$BUILD_DIR' to Cloudflare Pages project '$PROJECT_NAME' (branch: $BRANCH, account: $ACCOUNT_ID)"
DEPLOY_OUTPUT="$(npx --yes wrangler pages deploy "$BUILD_DIR" \
  --project-name "$PROJECT_NAME" \
  --branch "$BRANCH" \
  --commit-dirty=true 2>&1)"

echo "$DEPLOY_OUTPUT"

DEPLOY_URL="$(printf '%s\n' "$DEPLOY_OUTPUT" | grep -Eo 'https://[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev' | tail -n1 || true)"
FIXED_URL=""
if [[ -n "$DEPLOY_URL" ]]; then
  FIXED_URL="$(DEPLOY_URL="$DEPLOY_URL" python3 - <<'PY'
import os
from urllib.parse import urlparse

url = os.environ.get("DEPLOY_URL", "")
host = urlparse(url).hostname or ""
parts = host.split(".")

if len(parts) >= 4 and parts[-2:] == ["pages", "dev"]:
    print(f"https://{'.'.join(parts[-3:])}")
elif len(parts) >= 3 and parts[-2:] == ["pages", "dev"]:
    print(f"https://{host}")
PY
)"
fi

echo "✅ Deploy complete"
if [[ -n "$FIXED_URL" ]]; then
  echo "Fixed URL: $FIXED_URL"
else
  echo "Fixed URL: https://${PROJECT_NAME}.pages.dev"
fi
