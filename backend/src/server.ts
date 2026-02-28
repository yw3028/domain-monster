import express from "express";
import type { Request, Response } from "express";
import { mkdtemp, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { config } from "./config.js";
import { createX402Middleware } from "./x402Middleware.js";
import { getFeeSchedule, provisionQuote } from "./fees.js";
import { jobStore } from "./jobs.js";
import { checkDomainAvailability } from "./namecheap/check-domain.js";
import { getRegistrarPrice } from "./namecheap/get-pricing.js";
import { buyDomain } from "./namecheap/buy-domain.js";
import { setCustomDns } from "./namecheap/set-dns.js";
import { CloudflareClient } from "./cloudflare/client.js";
import { CloudflareProvisioningService } from "./cloudflare/service.js";
import { deployStaticToPages } from "./pages/deploy-static.js";
import { generateAndDeployStaticSite } from "./site/pipeline.js";
import { rateLimit } from "./rateLimit.js";
import swaggerUi from "swagger-ui-express";
import { buildOpenApiSpec } from "./openapi.js";
import {
  AgentPlanRequestSchema,
  DomainCheckRequestSchema,
  OrderCreateRequestSchema,
  ProvisionRequestSchema,
} from "./schemas.js";
import { buildLlmsTxt } from "./llmstxt.js";
import { isValidDomain, normalizeDomainInput } from "./domain.js";
import { orderStore } from "./orders.js";
import {
  existingDomainProvisionQuote,
  provisionQuote as buildProvisionQuote,
} from "./fees.js";
import { buildAgentPlan } from "./agent/logic.js";

const domainCheckLimiter = rateLimit({
  windowMs: 60_000,
  maxRequests: 10,
});

const app = express();
app.use(express.json({ limit: "10mb" }));

// ── CORS ─────────────────────────────────────────────────────────────
const CORS_ALLOW_HEADERS =
  "Content-Type, Accept, Authorization, X-PAYMENT, PAYMENT-SIGNATURE, PAYMENT-REQUIRED, X-PAYMENT-RESPONSE";
const CORS_EXPOSE_HEADERS = "X-PAYMENT, PAYMENT-REQUIRED, PAYMENT-RESPONSE";

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && config.corsOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    // Echo requested headers for preflight; otherwise use our allowlist (some proxies strip Request-Headers)
    const requested = req.headers["access-control-request-headers"];
    res.setHeader(
      "Access-Control-Allow-Headers",
      typeof requested === "string" && requested.trim() ? requested : CORS_ALLOW_HEADERS,
    );
    res.setHeader("Access-Control-Expose-Headers", CORS_EXPOSE_HEADERS);
    if (req.method === "OPTIONS") return res.sendStatus(204) as unknown as void;
  }
  next();
});

const openApiSpec = buildOpenApiSpec({
  network: config.x402Network,
  baseUrl: config.baseUrl,
});

app.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

const llmsTxt = buildLlmsTxt({
  baseUrl: config.baseUrl,
  network: config.x402Network,
  testDomain: config.testDomain,
});

app.get("/llms.txt", (_req, res) => {
  res.type("text/markdown; charset=utf-8").send(llmsTxt);
});

// ── Free endpoints (before x402 middleware) ─────────────────────────

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/capabilities", (_req, res) => {
  const fees = getFeeSchedule();

  res.json({
    service: "ai-site-agent",
    version: "0.3.0",
    description:
      "Register a domain, deploy a site, and go live — one API call, paid via x402.",
    existingDomainMode: config.testDomain
      ? {
          enabled: true,
          domain: normalizeDomainInput(config.testDomain),
          note: "Registrar purchase and nameserver update are skipped. In this mode skipDomainPurchase is forced to true.",
        }
      : { enabled: false },
    fees,
    endpoints: [
      {
        method: "GET",
        path: "/capabilities",
        paid: false,
        description: "Discover API surface, fee schedule, and request schemas.",
      },
      {
        method: "GET",
        path: "/docs",
        paid: false,
        description: "Swagger UI documentation.",
      },
      {
        method: "GET",
        path: "/openapi.json",
        paid: false,
        description: "OpenAPI 3.0 specification JSON.",
      },
      {
        method: "POST",
        path: "/agent/plan",
        paid: false,
        rateLimit: "10 req/min per IP",
        description:
          "LLM-friendly planning endpoint: parses user intent, generates/ranks domain options, and returns a ready-to-send /provision payload preview.",
        request: {
          message: "string (required) — user request text",
          topK: "number (optional, default 5)",
        },
      },
      {
        method: "POST",
        path: "/domains/check",
        paid: false,
        rateLimit: "10 req/min per IP",
        description:
          "Check domain availability and get a price quote for provisioning.",
        request: {
          domain: "string (required)",
        },
        response: {
          domain: "string",
          available: "boolean",
          quotes: {
            domainOnly: "ProvisionQuote — register domain + infra only",
            withFiles: "ProvisionQuote — register + deploy static files",
            withGenerate: "ProvisionQuote — register + AI-generate site",
          },
        },
      },
      {
        method: "POST",
        path: "/provision",
        paid: true,
        paymentScheme: "x402",
        pricing:
          "Dynamic: registrar cost + commission + optional content fee. Call /domains/check to preview.",
        description:
          "Register domain, configure Cloudflare (zone + Pages + DNS + NS), and optionally deploy content or generate a site with AI.",
        request: {
          domain: "string (required)",
          projectName: "string (optional, derived from domain)",
          files:
            'Record<string, string> (optional) — filepath to content map, e.g. { "index.html": "<html>..." }',
          prompt:
            "string (optional) — natural-language brief for AI site generation",
          branch: "string (optional, default 'main')",
          includeWww: "boolean (optional, default true)",
          skipDomainPurchase:
            "boolean (optional) — when true, skip registrar purchase and nameserver updates for an existing domain",
        },
        response: { jobId: "string", status: "processing", poll: "string" },
        notes: [
          "Provide files OR prompt, not both.",
          "If neither is provided, domain is registered with an empty Pages project.",
        ],
      },
      {
        method: "GET",
        path: "/jobs/:id",
        paid: false,
        description:
          "Poll job status, view completed steps, and retrieve results.",
        response: {
          id: "string",
          type: "provision",
          status: "processing | completed | failed",
          steps: "JobStep[]",
          result: "object (when completed)",
          error: "string (when failed)",
        },
      },
    ],
    authentication: {
      type: "x402",
      description:
        "POST /provision returns 402 with payment instructions and a price quote. Include x402 payment headers to proceed.",
      network: config.x402Network,
    },
  });
});

app.post(
  "/agent/plan",
  domainCheckLimiter,
  async (req: Request, res: Response) => {
    const parsed = AgentPlanRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "validation_error",
        message: parsed.error.issues.map((i) => i.message).join("; "),
      });
    }

    try {
      const plan = await buildAgentPlan({
        userMessage: parsed.data.message,
        topK: parsed.data.topK,
        testDomain: config.testDomain,
      });

      return res.json(plan);
    } catch (error) {
      return res.status(502).json({
        error: "agent_plan_failed",
        message:
          error instanceof Error ? error.message : "Could not build agent plan",
      });
    }
  },
);

app.post(
  "/domains/check",
  domainCheckLimiter,
  async (req: Request, res: Response) => {
    const parsed = DomainCheckRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "validation_error",
        message: parsed.error.issues.map((i) => i.message).join("; "),
      });
    }

    const requestedDomain = normalizeDomainInput(parsed.data.domain);

    if (!isValidDomain(requestedDomain)) {
      return res.status(400).json({
        error: "invalid_domain",
        message: `Invalid domain input: ${parsed.data.domain}`,
      });
    }

    try {
      const [availability, registrar] = await Promise.all([
        checkDomainAvailability(requestedDomain),
        getRegistrarPrice(requestedDomain),
      ]);

      return res.json({
        domain: requestedDomain,
        available: availability.available,
        sandbox: availability.sandbox,
        registrationYears: registrar.years,
        quotes: {
          domainOnly: provisionQuote(registrar.usd, {
            hasFiles: false,
            hasPrompt: false,
          }),
          withFiles: provisionQuote(registrar.usd, {
            hasFiles: true,
            hasPrompt: false,
          }),
          withGenerate: provisionQuote(registrar.usd, {
            hasFiles: false,
            hasPrompt: true,
          }),
        },
      });
    } catch (error) {
      return res.status(502).json({
        error: "check_failed",
        message:
          error instanceof Error ? error.message : "Domain check failed",
      });
    }
  },
);

app.get("/jobs/:id", (req: Request, res: Response) => {
  const job = jobStore.get(req.params.id);

  if (!job) {
    return res.status(404).json({
      error: "job_not_found",
      message: `No job with id ${req.params.id}`,
    });
  }

  return res.json(job);
});

// ── Orders (human-assisted payment path) ─────────────────────────────

function orderToResponse(order: ReturnType<typeof orderStore.get>) {
  if (!order) return undefined;
  return {
    ...order,
    payUrl: `${config.frontendUrl}/pay/${order.id}`,
    provisionUrl: `${config.baseUrl}/provision`,
  };
}

app.post("/orders", async (req: Request, res: Response) => {
  const parsed = OrderCreateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "validation_error",
      message: parsed.error.issues.map((i) => i.message).join("; "),
    });
  }

  const requestedDomain = normalizeDomainInput(parsed.data.domain);
  if (!isValidDomain(requestedDomain)) {
    return res.status(400).json({
      error: "invalid_domain",
      message: `Invalid domain input: ${parsed.data.domain}`,
    });
  }

  const hasFiles =
    !!parsed.data.files && Object.keys(parsed.data.files).length > 0;
  const hasPrompt =
    !!parsed.data.prompt && parsed.data.prompt.trim().length > 0;

  if (hasFiles && hasPrompt) {
    return res.status(400).json({
      error: "conflicting_content",
      message: "Provide files OR prompt, not both.",
    });
  }

  const skipDomainPurchase = config.testDomain
    ? true
    : parsed.data.skipDomainPurchase ?? false;

  try {
    const quote = skipDomainPurchase
      ? existingDomainProvisionQuote({ hasFiles, hasPrompt })
      : buildProvisionQuote(
          (await getRegistrarPrice(requestedDomain)).usd,
          { hasFiles, hasPrompt },
        );

    const order = orderStore.create({
      input: {
        domain: requestedDomain,
        projectName: parsed.data.projectName,
        files: parsed.data.files,
        prompt: parsed.data.prompt,
        branch: parsed.data.branch,
        includeWww: parsed.data.includeWww,
        skipDomainPurchase,
      },
      quote,
      payTo: config.x402PayTo,
      network: config.x402Network,
      chainId: config.x402ChainId,
      ttlSeconds: config.orderTtlSeconds,
    });

    return res.status(201).json(orderToResponse(order));
  } catch (error) {
    return res.status(502).json({
      error: "quote_failed",
      message: error instanceof Error ? error.message : "Failed to generate quote",
    });
  }
});

app.get("/orders/:id", (req: Request, res: Response) => {
  const order = orderStore.get(req.params.id);
  if (!order) {
    return res.status(404).json({
      error: "order_not_found",
      message: `No order with id ${req.params.id}`,
    });
  }
  return res.json(orderToResponse(order));
});

// Validate provision domain before x402 middleware to avoid paying for invalid requests.
app.use("/provision", (req: Request, res: Response, next) => {
  if (req.method !== "POST") return next();

  const rawDomain = req.body?.domain;
  if (typeof rawDomain !== "string") {
    return res.status(400).json({
      error: "invalid_domain",
      message: "Body must include a valid domain string.",
    });
  }

  const normalizedDomain = normalizeDomainInput(rawDomain);
  if (!isValidDomain(normalizedDomain)) {
    return res.status(400).json({
      error: "invalid_domain",
      message: `Invalid domain input: ${rawDomain}`,
    });
  }

  const requestedSkip = req.body?.skipDomainPurchase;
  const skipDomainPurchase = config.testDomain
    ? true
    : typeof requestedSkip === "boolean"
      ? requestedSkip
      : false;

  if (config.testDomain) {
    const configuredTestDomain = normalizeDomainInput(config.testDomain);
    if (normalizedDomain !== configuredTestDomain) {
      return res.status(400).json({
        error: "test_domain_only",
        message: `Existing-domain mode is enabled. Use ${configuredTestDomain}.`,
      });
    }
  }

  req.body.domain = normalizedDomain;
  req.body.skipDomainPurchase = skipDomainPurchase;
  next();
});

// ── x402 payment middleware (gates paid endpoint below) ─────────────

app.use(
  createX402Middleware({
    facilitatorUrl: config.x402FacilitatorUrl,
    facilitatorBearerToken: config.x402FacilitatorBearerToken,
    network: config.x402Network,
    payTo: config.x402PayTo,
    syncOnStart: config.x402SyncOnStart,
  }),
);

// ── Paid endpoint ───────────────────────────────────────────────────

app.post("/provision", async (req: Request, res: Response) => {
  const parsed = ProvisionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "validation_error",
      message: parsed.error.issues.map((i) => i.message).join("; "),
    });
  }

  const { files, prompt, branch, includeWww, orderId } = parsed.data;
  const requestedDomain = normalizeDomainInput(parsed.data.domain);
  const configuredTestDomain = config.testDomain
    ? normalizeDomainInput(config.testDomain)
    : undefined;
  const skipDomainPurchase = config.testDomain
    ? true
    : parsed.data.skipDomainPurchase ?? false;

  if (!isValidDomain(requestedDomain)) {
    return res.status(400).json({
      error: "invalid_domain",
      message: `Invalid domain input: ${parsed.data.domain}`,
    });
  }

  if (skipDomainPurchase && configuredTestDomain && requestedDomain !== configuredTestDomain) {
    return res.status(400).json({
      error: "test_domain_only",
      message: `Existing-domain mode is enabled. Use ${configuredTestDomain}.`,
    });
  }

  const effectiveDomain =
    skipDomainPurchase && configuredTestDomain
      ? configuredTestDomain
      : requestedDomain;

  const hasFiles = !!files && Object.keys(files).length > 0;
  const hasPrompt = !!prompt && prompt.trim().length > 0;

  if (hasFiles && hasPrompt) {
    return res.status(400).json({
      error: "conflicting_content",
      message: "Provide files OR prompt, not both.",
    });
  }

  if (hasFiles) {
    for (const filePath of Object.keys(files!)) {
      if (filePath.includes("..") || path.isAbsolute(filePath)) {
        return res.status(400).json({
          error: "invalid_file_path",
          message: `File path "${filePath}" is not allowed.`,
        });
      }
    }
  }

  if (!config.cloudflareApiToken || !config.cloudflareAccountId) {
    return res.status(500).json({
      error: "cloudflare_config_missing",
      message: "Cloudflare credentials not configured on server.",
    });
  }

  const resolvedProject = normalizeProjectName(
    parsed.data.projectName || effectiveDomain.replace(/\./g, "-"),
  );

  const job = jobStore.create("provision", {
    domain: effectiveDomain,
    requestedDomain,
    projectName: resolvedProject,
    hasFiles,
    hasPrompt,
    existingDomainMode: skipDomainPurchase,
    skipDomainPurchase,
  });

  if (orderId) {
    orderStore.setProvisioning(orderId, job.id);
  }

  executeProvision(job.id, {
    domain: effectiveDomain,
    projectName: resolvedProject,
    files: hasFiles ? files : undefined,
    prompt: hasPrompt ? prompt!.trim() : undefined,
    branch: branch ?? "main",
    includeWww: includeWww ?? true,
    skipDomainPurchase,
  })
    .then(({ pagesUrl }) => {
      if (orderId) orderStore.setCompleted(orderId, { pagesUrl });
    })
    .catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      jobStore.fail(job.id, msg);
      if (orderId) orderStore.setFailed(orderId, msg);
    });

  return res.status(202).json({
    jobId: job.id,
    status: "processing",
    poll: `/jobs/${job.id}`,
  });
});

// ── Helpers ─────────────────────────────────────────────────────────

function normalizeProjectName(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!normalized) throw new Error("projectName is empty after normalization");
  return normalized.slice(0, 58);
}

// ── Background executor ─────────────────────────────────────────────

type ProvisionOpts = {
  domain: string;
  projectName: string;
  files?: Record<string, string>;
  prompt?: string;
  branch: string;
  includeWww: boolean;
  skipDomainPurchase: boolean;
};

async function executeProvision(jobId: string, opts: ProvisionOpts): Promise<{ pagesUrl: string }> {
  const sandbox = process.env.NAMECHEAP_SANDBOX !== "false";

  // ── 1. Buy domain ────────────────────────────────────────────────

  if (opts.skipDomainPurchase) {
    jobStore.addStep(jobId, {
      name: "domain_purchase",
      status: "skipped",
      detail: `Existing-domain mode: reusing ${opts.domain}`,
    });
  } else {
    const buyResult = await buyDomain({
      domain: opts.domain,
      years: 1,
      sandbox,
    });
    if (!buyResult.ok || !buyResult.registered) {
      const detail =
        buyResult.errors?.map((e) => e.message).join("; ") ?? "Unknown error";
      jobStore.addStep(jobId, {
        name: "domain_purchase",
        status: "failed",
        detail,
      });
      throw new Error(`Domain registration failed: ${detail}`);
    }
    jobStore.addStep(jobId, {
      name: "domain_purchase",
      status: "done",
      detail: `${opts.domain} ($${buyResult.chargedAmount})`,
    });
  }

  // ── 2. Cloudflare zone + Pages project + DNS ─────────────────────

  const cloudflareClient = new CloudflareClient({
    apiToken: config.cloudflareApiToken!,
    accountId: config.cloudflareAccountId!,
  });
  const cloudflareService = new CloudflareProvisioningService(cloudflareClient);

  const onboarding = await cloudflareService.onboardDomainToPages({
    domain: opts.domain,
    projectName: opts.projectName,
    productionBranch: opts.branch,
    includeWww: opts.includeWww,
    triggerDeployment: false,
  });
  jobStore.addStep(jobId, {
    name: "cloudflare_setup",
    status: "done",
    detail: `Zone ${onboarding.zone.value.status}, project ${onboarding.project.value.name}`,
  });

  // ── 3. Set nameservers at registrar ──────────────────────────────
  // Always attempt, even in existing-domain/test mode — domain may be in Namecheap

  const nsResult = await setCustomDns({
    domain: opts.domain,
    nameservers: onboarding.zone.value.name_servers,
    sandbox,
  });
  if (!nsResult.ok || !nsResult.updated) {
    const detail =
      nsResult.errors?.map((e) => e.message).join("; ") ?? "Unknown error";
    jobStore.addStep(jobId, {
      name: "nameserver_update",
      status: "failed",
      detail,
    });
    throw new Error(`Nameserver update failed: ${detail}`);
  }
  jobStore.addStep(jobId, {
    name: "nameserver_update",
    status: "done",
    detail: onboarding.zone.value.name_servers.join(", "),
  });

  // ── 4. Deploy content (if provided) ──────────────────────────────

  let deploymentUrl: string | undefined;

  if (opts.files) {
    deploymentUrl = await deployFiles(
      jobId,
      opts.projectName,
      opts.files,
      opts.branch,
    );
  } else if (opts.prompt) {
    deploymentUrl = await generateSite(jobId, opts);
  } else {
    jobStore.addStep(jobId, {
      name: "content_deploy",
      status: "skipped",
      detail: "No files or prompt provided — empty Pages project created",
    });
  }

  // ── Done ─────────────────────────────────────────────────────────

  const pagesUrl = `https://${onboarding.project.value.subdomain}`;

  jobStore.complete(jobId, {
    domain: opts.domain,
    projectName: opts.projectName,
    deploymentUrl,
    pagesUrl,
    nameservers: onboarding.zone.value.name_servers,
    zoneStatus: onboarding.zone.value.status,
    pagesSubdomain: onboarding.project.value.subdomain,
    customDomains: {
      apex: {
        name: opts.domain,
        status: onboarding.pagesDomains.apex.domain.status,
      },
      www: onboarding.pagesDomains.www
        ? {
            name: `www.${opts.domain}`,
            status: onboarding.pagesDomains.www.domain.status,
          }
        : null,
    },
    dnsNote:
      `Your site is live NOW at ${pagesUrl} — ` +
      `the custom domain ${opts.domain} will start working once DNS propagates (typically 1-2 hours, occasionally up to 24 h). ` +
      `Use the .pages.dev URL in the meantime.`,
  });

  return { pagesUrl };
}

async function deployFiles(
  jobId: string,
  projectName: string,
  files: Record<string, string>,
  branch: string,
): Promise<string | undefined> {
  const tmpRoot = await mkdtemp(path.join(tmpdir(), "ai-site-deploy-"));

  try {
    for (const [filePath, content] of Object.entries(files)) {
      const resolved = path.resolve(tmpRoot, filePath);
      if (!resolved.startsWith(tmpRoot)) {
        throw new Error(`Invalid file path: ${filePath}`);
      }
      await mkdir(path.dirname(resolved), { recursive: true });
      await writeFile(resolved, content, "utf8");
    }
    jobStore.addStep(jobId, {
      name: "write_files",
      status: "done",
      detail: `${Object.keys(files).length} files`,
    });

    const result = await deployStaticToPages({
      directory: tmpRoot,
      projectName,
      branch,
    });
    jobStore.addStep(jobId, {
      name: "pages_deploy",
      status: "done",
      detail: result.deploymentUrl,
    });

    return result.deploymentUrl;
  } finally {
    await rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
  }
}

async function generateSite(
  jobId: string,
  opts: ProvisionOpts,
): Promise<string | undefined> {
  await mkdir(config.siteJobsRoot, { recursive: true });

  jobStore.addStep(jobId, {
    name: "ai_generation",
    status: "done",
    detail: "Starting Codex site generation...",
  });

  const result = await generateAndDeployStaticSite({
    jobId,
    prompt: opts.prompt!,
    projectName: opts.projectName,
    domain: opts.domain,
    branch: opts.branch,
    includeWww: opts.includeWww,
    storageRoot: config.siteJobsRoot,
    codexModel: config.codexModel,
    cloudflareApiToken: config.cloudflareApiToken!,
    cloudflareAccountId: config.cloudflareAccountId!,
  });

  jobStore.addStep(jobId, {
    name: "build_and_deploy",
    status: "done",
    detail: result.deploymentUrl,
  });

  return result.deploymentUrl;
}

// ── Start ───────────────────────────────────────────────────────────

const server = app.listen(config.port, () => {
  console.log(`ai-site-agent listening on http://localhost:${config.port}`);
  console.log(`Network: ${config.x402Network}`);
  if (config.testDomain) {
    console.log(`⚠ TEST MODE: domain purchase disabled — using ${config.testDomain}`);
  }
  console.log(
    "Endpoints: /llms.txt, /docs, /openapi.json, /capabilities, /agent/plan, /domains/check, /provision, /jobs/:id",
  );
});

function shutdown(signal: string) {
  console.log(`\nReceived ${signal}, shutting down...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Force shutdown after timeout");
    process.exit(1);
  }, 5000);
  forceExitTimer.unref();

  server.close((err) => {
    clearTimeout(forceExitTimer);
    if (err) {
      console.error("Error during server shutdown:", err);
      process.exit(1);
      return;
    }
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
