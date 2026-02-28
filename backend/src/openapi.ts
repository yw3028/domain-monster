import { z } from "zod";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import {
  AgentPlanRequestSchema,
  AgentPlanResponseSchema,
  DomainCheckRequestSchema,
  DomainCheckResponseSchema,
  ErrorResponseSchema,
  HealthResponseSchema,
  JobSchema,
  PaymentRequiredResponseSchema,
  ProvisionAcceptedResponseSchema,
  ProvisionRequestSchema,
} from "./schemas.js";

const registry = new OpenAPIRegistry();

// ── Paths ───────────────────────────────────────────────────────────

registry.registerPath({
  method: "get",
  path: "/health",
  tags: ["System"],
  summary: "Health check",
  responses: {
    200: {
      description: "Service is healthy",
      content: { "application/json": { schema: HealthResponseSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/capabilities",
  tags: ["System"],
  summary: "Get capability + pricing metadata",
  responses: {
    200: {
      description: "Capabilities response (fee schedule, endpoints, auth info)",
      content: {
        "application/json": {
          schema: { type: "object", additionalProperties: true },
        },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/agent/plan",
  tags: ["Discovery"],
  summary: "Parse user intent and build ranked launch plan",
  description:
    "LLM-oriented helper endpoint for Step A/B: intent parsing + domain candidate generation + quote-aware ranking.",
  request: {
    body: {
      required: true,
      content: {
        "application/json": { schema: AgentPlanRequestSchema },
      },
    },
  },
  responses: {
    200: {
      description: "Agent plan",
      content: {
        "application/json": { schema: AgentPlanResponseSchema },
      },
    },
    400: {
      description: "Bad request",
      content: {
        "application/json": { schema: ErrorResponseSchema },
      },
    },
    429: {
      description: "Rate limited",
      content: {
        "application/json": { schema: ErrorResponseSchema },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/domains/check",
  tags: ["Discovery"],
  summary: "Check domain availability and quote provisioning price",
  description: "Rate-limited to 10 requests/minute per IP.",
  request: {
    body: {
      required: true,
      content: {
        "application/json": { schema: DomainCheckRequestSchema },
      },
    },
  },
  responses: {
    200: {
      description: "Availability + quote",
      content: {
        "application/json": { schema: DomainCheckResponseSchema },
      },
    },
    400: {
      description: "Bad request",
      content: {
        "application/json": { schema: ErrorResponseSchema },
      },
    },
    429: {
      description: "Rate limited",
      content: {
        "application/json": { schema: ErrorResponseSchema },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/provision",
  tags: ["Provision"],
  summary:
    "Register domain + configure Cloudflare + optional content deploy / AI generation",
  description:
    "Paid via x402. First request returns 402 with payment instructions and a price quote. " +
    "Retry with x402 payment headers to proceed. Provide `files` OR `prompt`, not both. " +
    "If neither is given, the domain is registered with an empty Pages project. " +
    "Set `skipDomainPurchase=true` to reuse an existing domain without buying it again. " +
    "In 402 responses, `quote.existingDomainMode` indicates which pricing branch was used.",
  request: {
    body: {
      required: true,
      content: {
        "application/json": { schema: ProvisionRequestSchema },
      },
    },
  },
  responses: {
    202: {
      description: "Provisioning job accepted",
      content: {
        "application/json": { schema: ProvisionAcceptedResponseSchema },
      },
    },
    400: {
      description: "Bad request",
      content: {
        "application/json": { schema: ErrorResponseSchema },
      },
    },
    402: {
      description:
        "Payment required — retry with x402 payment headers after signing",
      content: {
        "application/json": { schema: PaymentRequiredResponseSchema },
      },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/jobs/{id}",
  tags: ["Jobs"],
  summary: "Get provisioning job status",
  request: {
    params: z.object({
      id: z.string().openapi({
        example: "550e8400-e29b-41d4-a716-446655440000",
      }),
    }),
  },
  responses: {
    200: {
      description: "Job details",
      content: { "application/json": { schema: JobSchema } },
    },
    404: {
      description: "Job not found",
      content: { "application/json": { schema: ErrorResponseSchema } },
    },
  },
});

// ── Generator ───────────────────────────────────────────────────────

type BuildOpenApiSpecOptions = {
  network: string;
  baseUrl: string;
};

export function buildOpenApiSpec({ network, baseUrl }: BuildOpenApiSpecOptions) {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.3",
    info: {
      title: "AI Site Agent",
      version: "0.3.0",
      description:
        "x402-gated backend for domain registration + Cloudflare provisioning + optional site deployment / AI generation.",
    },
    servers: [{ url: baseUrl }],
    tags: [
      { name: "System", description: "Health & discovery" },
      { name: "Discovery", description: "Domain lookup & quoting" },
      { name: "Provision", description: "Paid provisioning (x402)" },
      { name: "Jobs", description: "Async job tracking" },
    ],
    externalDocs: {
      description: "x402 protocol documentation",
      url: "https://docs.x402.org",
    },
    "x-network": network,
  } as Parameters<typeof generator.generateDocument>[0] & Record<string, unknown>);
}
