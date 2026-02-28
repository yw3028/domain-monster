import { zodToJsonSchema } from "zod-to-json-schema";
import {
  AgentPlanRequestSchema,
  AgentPlanResponseSchema,
  DomainCheckRequestSchema,
  DomainCheckResponseSchema,
  ProvisionRequestSchema,
  ProvisionAcceptedResponseSchema,
  PaymentRequiredResponseSchema,
  JobSchema,
  ProvisionQuoteSchema,
  ErrorResponseSchema,
} from "./schemas.js";
import {
  DOMAIN_COMMISSION_RATE,
  DOMAIN_COMMISSION_FLOOR_USD,
  DOMAIN_COMMISSION_CAP_USD,
  DEPLOY_FEE_USD,
  GENERATE_FEE_USD,
} from "./fees.js";

type LlmsTxtOptions = {
  baseUrl: string;
  network: string;
  /** When set, test mode is active (skip domain purchase, use this domain). */
  testDomain?: string;
};

function schemaBlock(name: string, schema: Parameters<typeof zodToJsonSchema>[0]): string {
  const json = zodToJsonSchema(schema, { target: "openApi3" });
  return `### ${name}\n\n\`\`\`json\n${JSON.stringify(json, null, 2)}\n\`\`\``;
}

export function buildLlmsTxt({ baseUrl, network, testDomain }: LlmsTxtOptions): string {
  const pct = (DOMAIN_COMMISSION_RATE * 100).toFixed(0);
  const testModeNote = testDomain
    ? `\n**Test mode:** This instance uses \`skipDomainPurchase=true\` with domain \`${testDomain}\`. Registrar purchase and nameserver updates are skipped.\n`
    : "";

  return `# AI Site Agent

> Register a domain, deploy a site, and go live — one API call, paid with crypto via x402.

## Quick Start for Agents

1. **Discover** — \`GET ${baseUrl}/capabilities\` for fee schedule and endpoint list.
2. **Plan** — \`POST ${baseUrl}/agent/plan\` with \`{ "message": "user request" }\` to get ranked domain candidates + provision payload in one call.
3. **Provision** — \`POST ${baseUrl}/provision\` with chosen options; handle 402 → sign → retry with payment headers.
4. **Poll** — \`GET ${baseUrl}/jobs/<id>\` until \`status === "completed"\`.

All requests use \`Content-Type: application/json\`. On 429 (rate limited), wait 60 seconds and retry.

## Base URL

${baseUrl}
${testModeNote}
## Authentication

This API uses the [x402 payment protocol](https://docs.x402.org). Paid endpoints return \`402 Payment Required\` with a price quote and payment instructions on first request. Retry with x402 payment headers after signing to proceed. Payments are ERC-20 stablecoin transfers on network \`${network}\`.

## Fee Schedule

- **Domain registration commission**: ${pct}% of registrar cost (min $${DOMAIN_COMMISSION_FLOOR_USD.toFixed(2)}, max $${DOMAIN_COMMISSION_CAP_USD.toFixed(2)})
- **Static file deployment**: +$${DEPLOY_FEE_USD.toFixed(2)} flat fee (when providing \`files\`)
- **AI site generation**: +$${GENERATE_FEE_USD.toFixed(2)} flat fee (when providing \`prompt\`)
- Domain registrar costs are fetched live from Namecheap. Call \`POST /domains/check\` to get an exact quote before paying.

## Endpoints

### GET /health

Returns \`{ "ok": true }\` if the service is running. No auth required.

### GET /capabilities

Returns full service metadata including fee schedule, endpoint descriptions, and auth info. No auth required.

### GET /llms.txt

This file. No auth required.

### GET /docs

Interactive Swagger UI. No auth required.

### GET /openapi.json

OpenAPI 3.0.3 specification. No auth required.

### POST /agent/plan (free, rate-limited)

Agent helper endpoint for **Step A / Step B**:

- parses user intent from natural language
- generates candidate domains
- fetches availability + quote previews
- returns a ranked shortlist
- returns a ready-to-send \`/provision\` payload preview

Rate-limited to 10 requests/minute per IP. On 429, wait ~60s and retry.

**Request body:**

\`\`\`json
{ "message": "Create a website for eco-friendly dog food", "topK": 5 }
\`\`\`

### POST /domains/check (free, rate-limited)

Check if a domain is available and get price quotes for all provisioning modes. Rate-limited to 10 requests/minute per IP. On 429, wait ~60s and retry.

**Request body:**

\`\`\`json
{ "domain": "example.com" }
\`\`\`

**Response** includes availability, registration period, and three quotes (domain only, with files, with AI generation). Use the \`totalUsd\` field from the relevant quote to know what the \`/provision\` call will cost.

### POST /provision (paid via x402)

Register a domain, configure Cloudflare (zone, Pages project, DNS, nameservers), and optionally deploy content. Returns a job ID for async polling.

**Request body:**

\`\`\`json
{
  "domain": "example.com",
  "projectName": "my-project",
  "files": { "index.html": "<html>...</html>" },
  "prompt": "Build a landing page for an eco-friendly dog food brand",
  "branch": "main",
  "includeWww": true
}
\`\`\`

- \`domain\` is required. Everything else is optional.
- Provide \`files\` (map of filepath → content) OR \`prompt\` (AI generation), not both.
- If neither \`files\` nor \`prompt\` is given, the domain is registered with an empty Pages project.

**Flow:**
1. First call returns \`402\` with a price quote and x402 payment instructions.
2. Sign and retry with payment headers.
3. Returns \`202\` with \`{ "jobId": "...", "poll": "/jobs/<id>" }\`.
4. Poll \`GET /jobs/<id>\` until status is \`completed\` or \`failed\`.

### GET /jobs/:id (free)

Poll the status of a provisioning job. Returns the job object with step-by-step progress, result (when completed), or error (when failed).

## Typical Agent Workflow

1. **Check** — \`POST /domains/check\` with \`{ "domain": "cool-startup.com" }\`
2. **Review quote** — look at \`quotes.withGenerate.totalUsd\` (or \`domainOnly\` / \`withFiles\`)
3. **Provision** — \`POST /provision\` with chosen options; handle the x402 payment flow
4. **Poll** — \`GET /jobs/<id>\` until \`status === "completed"\`
5. **Done** — the response \`result\` contains the live domain, deployment URL, nameservers, and custom domain status

## Important: DNS Propagation Delay

After provisioning completes, the **\`.pages.dev\` URL is available immediately** (see \`result.pagesUrl\`). The custom domain (e.g. \`cool-startup.com\`) requires DNS propagation and typically takes **1–2 hours** to start resolving, though it can occasionally take up to 24 hours.

**Always tell the user:**
- Their site is live right now at the \`.pages.dev\` URL
- The custom domain will start working within ~1–2 hours
- The \`result.dnsNote\` field contains a ready-made message you can relay

## Schemas

${schemaBlock("AgentPlanRequest", AgentPlanRequestSchema)}

${schemaBlock("AgentPlanResponse", AgentPlanResponseSchema)}

${schemaBlock("DomainCheckRequest", DomainCheckRequestSchema)}

${schemaBlock("DomainCheckResponse", DomainCheckResponseSchema)}

${schemaBlock("ProvisionRequest", ProvisionRequestSchema)}

${schemaBlock("ProvisionAcceptedResponse", ProvisionAcceptedResponseSchema)}

${schemaBlock("PaymentRequiredResponse", PaymentRequiredResponseSchema)}

${schemaBlock("ProvisionQuote", ProvisionQuoteSchema)}

${schemaBlock("Job", JobSchema)}

${schemaBlock("ErrorResponse", ErrorResponseSchema)}

## Links

- [OpenAPI spec](${baseUrl}/openapi.json)
- [Swagger UI](${baseUrl}/docs)
- [x402 protocol docs](https://docs.x402.org)
`;
}
