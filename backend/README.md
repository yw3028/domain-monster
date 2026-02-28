# x402 Middleware Starter (Express)

This backend now supports:

- Swagger/OpenAPI docs at `GET /docs` + `GET /openapi.json`
- `POST /agent/plan` for agent intent parsing + domain shortlist planning
- `POST /provision` in two modes:
  - **Stub mode** (default): returns planned provisioning steps.
  - **Cloudflare mode** (`cloudflare.enabled=true`):
    - creates/reuses Cloudflare zone
    - creates/reuses Cloudflare Pages project
    - attaches apex + optional `www` custom domains
    - upserts DNS CNAME records to `<project>.pages.dev`
    - optionally triggers a Pages deployment
- `POST /sites/deploy` job mode:
  - uses **Codex CLI** to generate a static website from a natural-language prompt in a sandboxed run (`codex exec --sandbox workspace-write`)
  - runs `npm install` + `npm run build`
  - deploys `dist/` to Cloudflare Pages
  - keeps full source code + logs on server under `SITE_JOBS_ROOT/<jobId>/`

## 1) Install

```bash
cd projects/ai-site-agent/backend
npm install
cp .env.example .env
```

Set `X402_PAY_TO` in `.env`.

**Production:** Set `BASE_URL=https://api.any.monster` (or your API domain) so order `provisionUrl` and `payUrl` point to the correct endpoints. Without it, orders get `provisionUrl=http://localhost/...` and the pay page will fail with CORS.

Default env is **testnet** for quick local iteration.
For Base mainnet, switch network/facilitator and provide `X402_FACILITATOR_BEARER_TOKEN`.

For Cloudflare mode, also set:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

For prompt-to-site jobs (`POST /sites/deploy`), also set:

- `OPENAI_API_KEY` (or run `codex login` once on the host)
- optional `CODEX_MODEL`
- optional `SITE_JOBS_ROOT` (default `./data/site-jobs`)
- optional `FRONTEND_DESIGN_SKILL_PATH` (default `./skills/frontend-design/SKILL.md`)

## 2) Run

```bash
npm run dev
```

Server starts on `http://localhost:4021` by default.

Swagger / OpenAPI:

- `http://localhost:4021/docs`
- `http://localhost:4021/openapi.json`

Optional checks:

```bash
npm run typecheck
npm run build
npm run cloudflare:smoke
```

Prompt-generation smoke test (Codex + frontend-design skill + Pages deploy):

```bash
npm run site:smoke -- --project ai-site-agent-landing-demo
```

## 3) Build an agent plan (Step A/B helper)

```bash
curl -s -X POST http://localhost:4021/agent/plan \
  -H 'content-type: application/json' \
  -d '{"message":"Create a website for eco-friendly dog food","topK":5}'
```

Response includes parsed intent, ranked domain options, and a ready-to-send `/provision` payload preview.

## 4) Test unpaid flow (expect 402)

```bash
curl -i -X POST http://localhost:4021/provision \
  -H 'content-type: application/json' \
  -d '{"domain":"ecodogfood.com"}'
```

You should receive `402 Payment Required` with x402 payment instructions.

If your facilitator requires auth and you have not configured it yet, startup may fail during facilitator sync. In that case either provide bearer auth or temporarily set `X402_SYNC_ON_START=false`.

### Existing-domain mode (for repeated testing)

If you already own a domain and do not want to buy a new one per run, set:

```env
TEST_DOMAIN=testdomain4000.site
```

Behavior in this mode:

- `/provision` only accepts that domain (bare domain, no `http://`)
- `skipDomainPurchase` is forced to `true`
- Namecheap purchase is skipped
- Namecheap nameserver update is skipped
- Cloudflare onboarding + site deploy/generation still run

You can also request existing-domain behavior per request:

```json
{
  "domain": "testdomain4000.site",
  "prompt": "Build a modern AI startup landing page",
  "skipDomainPurchase": true
}
```

## 4) Test paid flow (x402 sign + retry)

Set `PAYER_PRIVATE_KEY` (and optional `PAYER_ADDRESS`) in `.env`, then run:

```bash
npm run test:paid
```

The script will:

1. Call unpaid endpoint (`/provision` by default)
2. Parse the 402 challenge
3. Sign with your local payer key
4. Retry with x402 payment headers

Check wallet balances against the current 402 requirement:

```bash
npm run wallet:check
```

This verifies:
- native gas balance
- ERC-20 payment token balance (from `payment-required` header)
- required amount vs current balance

Optional overrides:

```bash
PAID_TEST_URL=http://localhost:4021/provision TEST_DOMAIN=mytest1234.com npm run test:paid
```

## 5) Cloudflare provisioning request body (after x402 payment)

```json
{
  "domain": "example.com",
  "cloudflare": {
    "enabled": true,
    "projectName": "example-site",
    "productionBranch": "main",
    "includeWww": true,
    "triggerDeployment": false
  }
}
```

## 5) Prompt → generate → build → deploy job API

Create a site deployment job (x402-protected route):

```bash
curl -i -X POST http://localhost:4021/sites/deploy \
  -H 'content-type: application/json' \
  -d '{
    "prompt": "Landing page for an AI-native website builder focused on founders",
    "projectName": "founder-site-demo",
    "domain": "example.com",
    "branch": "main",
    "includeWww": true
  }'
```

Response returns `jobId` + polling URL:

```json
{
  "jobId": "...",
  "status": "queued",
  "projectName": "founder-site-demo",
  "poll": "/sites/jobs/<jobId>"
}
```

Poll status:

```bash
curl http://localhost:4021/sites/jobs/<jobId>
```

When complete, response includes:

- `result.deploymentUrl` (Cloudflare Pages deployment)
- `result.sourceDir` (source kept on server)
- `result.distDir`
- `result.logs.*` (paths to codex/build/deploy logs)

## 6) Cloudflare CLI helpers

Smoke test token/account access:

```bash
npm run cloudflare:smoke
```

Run domain onboarding (zone + Pages domains + DNS records):

```bash
npm run cloudflare:onboard -- --domain example.com --project example-site --branch main
```

Optional flags:

- `--no-www`
- `--trigger-deployment`

## 7) Full end-to-end pipeline CLI

Run the complete pipeline in one command:

1. register domain on Namecheap
2. ensure Pages project exists
3. deploy test HTML to Pages
4. onboard custom domain in Cloudflare
5. update Namecheap nameservers to Cloudflare

```bash
npm run pipeline:run
```

Useful options:

```bash
# use specific domain/project
npm run pipeline:run -- --domain mytest12345.com --project mytest12345

# use Namecheap production (real paid registration)
npm run pipeline:run -- --namecheap-prod

# skip buying domain (if already registered)
npm run pipeline:run -- --no-buy-domain --domain existing.com --project existing

# deploy custom HTML
npm run pipeline:run -- --html-file ./path/to/index.html
```

## Notes for production

- Replace `domainQuote.ts` fallback with Namecheap pricing API.
- Complete Namecheap registrar + nameserver orchestration in `/provision`.
- Add Redis-backed idempotency cache (payment-identifier extension is already declared).
- Add auth/rate limits and structured logging.
