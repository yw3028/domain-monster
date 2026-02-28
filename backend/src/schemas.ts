import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

// ── Shared ──────────────────────────────────────────────────────────

export const ErrorResponseSchema = z
  .object({
    error: z.string(),
    message: z.string().optional(),
  })
  .openapi("ErrorResponse");

// ── Health ──────────────────────────────────────────────────────────

export const HealthResponseSchema = z
  .object({
    ok: z.boolean().openapi({ example: true }),
  })
  .openapi("HealthResponse");

// ── Fees / Quotes ───────────────────────────────────────────────────

export const ProvisionQuoteSchema = z
  .object({
    registrarCostUsd: z.number().openapi({ example: 12.98 }),
    commissionRate: z.number().openapi({ example: 0.15 }),
    commissionUsd: z.number().openapi({ example: 2.0 }),
    deployFeeUsd: z.number().openapi({ example: 0 }),
    generateFeeUsd: z.number().openapi({ example: 0 }),
    totalUsd: z.number().openapi({ example: 14.98 }),
  })
  .openapi("ProvisionQuote");

// ── Domain check ────────────────────────────────────────────────────

export const DomainCheckRequestSchema = z
  .object({
    domain: z.string().min(1).openapi({ example: "ecodogfood.com" }),
  })
  .openapi("DomainCheckRequest");

export const DomainCheckResponseSchema = z
  .object({
    domain: z.string(),
    available: z.boolean(),
    sandbox: z.boolean(),
    registrationYears: z
      .number()
      .int()
      .openapi({
        description:
          "Minimum registration period for this TLD (1 for most, 2 for .ai etc.)",
        example: 1,
      }),
    quotes: z.object({
      domainOnly: ProvisionQuoteSchema,
      withFiles: ProvisionQuoteSchema,
      withGenerate: ProvisionQuoteSchema,
    }),
  })
  .openapi("DomainCheckResponse");

// ── Agent planning ─────────────────────────────────────────────────

export const AgentPlanRequestSchema = z
  .object({
    message: z.string().min(1).openapi({
      example: "Create a website for eco-friendly dog food",
    }),
    topK: z.number().int().min(1).max(15).optional().default(5),
  })
  .openapi("AgentPlanRequest");

const AgentIntentSchema = z.object({
  rawMessage: z.string(),
  businessIdea: z.string(),
  keywords: z.array(z.string()),
});

const AgentPlanCandidateSchema = z.object({
  domain: z.string(),
  available: z.boolean(),
  score: z.number(),
  rationale: z.string(),
  quotes: z
    .object({
      domainOnly: ProvisionQuoteSchema,
      withGenerate: ProvisionQuoteSchema,
    })
    .optional(),
  error: z.string().optional(),
});

export const AgentPlanResponseSchema = z
  .object({
    intent: AgentIntentSchema,
    candidates: z.array(AgentPlanCandidateSchema),
    selectedDomain: z.string().nullable(),
    testMode: z.object({
      enabled: z.boolean(),
      domain: z.string().optional(),
    }),
    provisionPayloadPreview: z
      .object({
        domain: z.string(),
        prompt: z.string(),
        projectName: z.string(),
        includeWww: z.boolean(),
        skipDomainPurchase: z.boolean(),
      })
      .nullable(),
  })
  .openapi("AgentPlanResponse");

// ── Provision ───────────────────────────────────────────────────────

export const ProvisionRequestSchema = z
  .object({
    domain: z.string().min(1).openapi({ example: "ecodogfood.com" }),
    projectName: z
      .string()
      .optional()
      .openapi({ example: "ecodogfood", description: "Derived from domain if omitted" }),
    files: z
      .record(z.string(), z.string())
      .optional()
      .openapi({
        description: "Map of filepath → content string",
        example: { "index.html": "<html><body><h1>Hello</h1></body></html>" },
      }),
    prompt: z
      .string()
      .optional()
      .openapi({
        description:
          "Natural-language brief for AI site generation. Provide files OR prompt, not both.",
      }),
    branch: z.string().optional().default("main"),
    includeWww: z.boolean().optional().default(true),
    skipDomainPurchase: z
      .boolean()
      .optional()
      .openapi({
        description:
          "When true, do not call registrar purchase/nameserver updates. Useful for testing with an already-owned domain.",
        example: true,
      }),
    orderId: z
      .string()
      .optional()
      .openapi({
        description:
          "Order ID from POST /orders. When provided, the order status is updated as provisioning progresses.",
      }),
  })
  .openapi("ProvisionRequest");

export const ProvisionAcceptedResponseSchema = z
  .object({
    jobId: z.string(),
    status: z.literal("processing"),
    poll: z.string().openapi({ example: "/jobs/<id>" }),
  })
  .openapi("ProvisionAcceptedResponse");

export const PaymentQuoteSchema = ProvisionQuoteSchema.extend({
  domain: z.string().openapi({ example: "testdomain4000.site" }),
  existingDomainMode: z.boolean().openapi({ example: true }),
}).openapi("PaymentQuote");

export const PaymentRequiredResponseSchema = z
  .object({
    error: z.literal("payment_required"),
    hint: z
      .string()
      .openapi({
        example: "Retry this exact request with x402 payment headers.",
      }),
    quote: PaymentQuoteSchema.optional(),
    domain: z.string().optional(),
    existingDomainMode: z.boolean().optional(),
  })
  .openapi("PaymentRequiredResponse");

// ── Jobs ────────────────────────────────────────────────────────────

export const JobStepSchema = z
  .object({
    name: z.string(),
    status: z.enum(["done", "failed", "skipped"]),
    detail: z.string().optional(),
    at: z.string().datetime(),
  })
  .openapi("JobStep");

export const JobSchema = z
  .object({
    id: z.string(),
    type: z.literal("provision"),
    status: z.enum(["processing", "completed", "failed"]),
    steps: z.array(JobStepSchema),
    input: z.record(z.string(), z.unknown()),
    result: z.record(z.string(), z.unknown()).optional(),
    error: z.string().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .openapi("Job");

// ── Orders ─────────────────────────────────────────────────────────

export const OrderCreateRequestSchema = z
  .object({
    domain: z.string().min(1).openapi({ example: "ecodogfood.com" }),
    projectName: z.string().optional(),
    files: z.record(z.string(), z.string()).optional(),
    prompt: z.string().optional(),
    branch: z.string().optional(),
    includeWww: z.boolean().optional(),
    skipDomainPurchase: z.boolean().optional(),
  })
  .openapi("OrderCreateRequest");

export const OrderResponseSchema = z
  .object({
    id: z.string(),
    status: z.enum([
      "pending_payment",
      "provisioning",
      "completed",
      "failed",
      "expired",
    ]),
    input: z.object({
      domain: z.string(),
      projectName: z.string().optional(),
      prompt: z.string().optional(),
      branch: z.string().optional(),
      includeWww: z.boolean().optional(),
      skipDomainPurchase: z.boolean().optional(),
    }),
    quote: ProvisionQuoteSchema,
    payTo: z.string(),
    network: z.string(),
    chainId: z.number(),
    payUrl: z.string().openapi({ example: "https://domain.any.monster/pay/abc-123" }),
    provisionUrl: z.string().openapi({
      example: "https://api.domain.any.monster/provision",
      description: "The x402-protected endpoint the paywall should call to execute payment + provisioning.",
    }),
    jobId: z.string().optional(),
    pagesUrl: z.string().optional().openapi({
      example: "https://my-project.pages.dev",
      description: "Immediate .pages.dev URL, available once provisioning completes.",
    }),
    error: z.string().optional(),
    createdAt: z.string().datetime(),
    expiresAt: z.string().datetime(),
  })
  .openapi("OrderResponse");

// ── Inferred types ──────────────────────────────────────────────────

export type DomainCheckRequest = z.infer<typeof DomainCheckRequestSchema>;
export type AgentPlanRequest = z.infer<typeof AgentPlanRequestSchema>;
export type ProvisionRequest = z.infer<typeof ProvisionRequestSchema>;
export type OrderCreateRequest = z.infer<typeof OrderCreateRequestSchema>;
