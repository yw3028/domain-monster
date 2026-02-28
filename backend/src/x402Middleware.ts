import {
  paymentMiddlewareFromHTTPServer,
  x402HTTPResourceServer,
  x402ResourceServer,
} from "@x402/express";
import { HTTPFacilitatorClient } from "@x402/core/server";
import type {
  HTTPRequestContext,
  SettleResultContext,
  RoutesConfig,
} from "@x402/core/server";
import type { Network } from "@x402/core/types";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import {
  PAYMENT_IDENTIFIER,
  declarePaymentIdentifierExtension,
} from "@x402/extensions/payment-identifier";
import type { RequestHandler } from "express";
import { existingDomainProvisionQuote, provisionQuote } from "./fees.js";
import { getRegistrarPrice } from "./namecheap/get-pricing.js";
import { config } from "./config.js";
import { isValidDomain, normalizeDomainInput } from "./domain.js";

export type CreateX402MiddlewareOptions = {
  facilitatorUrl: string;
  facilitatorBearerToken?: string;
  network: Network;
  payTo: string;
  syncOnStart?: boolean;
};

type ProvisionBody = {
  domain?: unknown;
  files?: unknown;
  prompt?: unknown;
  skipDomainPurchase?: unknown;
};

function toUsdPriceTag(amountUsd: number): string {
  return `$${Number(amountUsd).toFixed(2)}`;
}

type ExtractedQuote = ReturnType<typeof provisionQuote> & {
  domain: string;
  existingDomainMode: boolean;
};

async function extractQuote(context: HTTPRequestContext): Promise<ExtractedQuote> {
  const body = (context.adapter.getBody?.() ?? {}) as ProvisionBody;

  if (typeof body.domain !== "string") {
    throw new Error("Invalid or missing `domain` in request body");
  }

  const requestedDomain = normalizeDomainInput(body.domain);
  const configuredTestDomain = config.testDomain
    ? normalizeDomainInput(config.testDomain)
    : undefined;
  const requestedSkip =
    typeof body.skipDomainPurchase === "boolean"
      ? body.skipDomainPurchase
      : undefined;
  const skipDomainPurchase = config.testDomain
    ? true
    : requestedSkip ?? false;

  if (!isValidDomain(requestedDomain)) {
    throw new Error("Invalid or missing `domain` in request body");
  }

  if (skipDomainPurchase && configuredTestDomain && requestedDomain !== configuredTestDomain) {
    throw new Error(`Existing-domain mode is enabled. Use ${configuredTestDomain}.`);
  }

  const effectiveDomain =
    skipDomainPurchase && configuredTestDomain
      ? configuredTestDomain
      : requestedDomain;

  const hasFiles =
    typeof body.files === "object" &&
    body.files !== null &&
    Object.keys(body.files).length > 0;
  const hasPrompt =
    typeof body.prompt === "string" && body.prompt.trim().length > 0;

  const quote = skipDomainPurchase
    ? existingDomainProvisionQuote({ hasFiles, hasPrompt })
    : provisionQuote((await getRegistrarPrice(effectiveDomain)).usd, {
        hasFiles,
        hasPrompt,
      });

  return {
    ...quote,
    domain: effectiveDomain,
    existingDomainMode: skipDomainPurchase,
  };
}

export function createX402Middleware({
  facilitatorUrl,
  facilitatorBearerToken,
  network,
  payTo,
  syncOnStart = false,
}: CreateX402MiddlewareOptions): RequestHandler {
  const facilitatorClient = new HTTPFacilitatorClient({
    url: facilitatorUrl,
    createAuthHeaders: facilitatorBearerToken
      ? async () => {
          const headers = {
            Authorization: `Bearer ${facilitatorBearerToken}`,
          };
          return { verify: headers, settle: headers, supported: headers };
        }
      : undefined,
  });

  const resourceServer = new x402ResourceServer(facilitatorClient)
    .register("eip155:*", new ExactEvmScheme())
    .onAfterSettle(async (ctx: SettleResultContext) => {
      console.log("[x402:settle]", {
        network: ctx.requirements.network,
        amount: ctx.requirements.amount,
        payer: ctx.result?.payer,
        tx: ctx.result?.transaction,
      });
    });

  const routes: RoutesConfig = {
    "POST /provision": {
      accepts: {
        scheme: "exact",
        network,
        payTo,
        price: async (context: HTTPRequestContext) => {
          try {
            const quote = await extractQuote(context);
            return toUsdPriceTag(quote.totalUsd);
          } catch {
            // Keep middleware stable even for malformed input; unpaidResponseBody
            // will return the actionable validation hint.
            return "$9999.00";
          }
        },
        maxTimeoutSeconds: 600,
      },
      description:
        "Register a domain, optionally deploy content or generate a site with AI",
      mimeType: "application/json",
      extensions: {
        [PAYMENT_IDENTIFIER]: declarePaymentIdentifierExtension(false),
      },
      unpaidResponseBody: async (context: HTTPRequestContext) => {
        try {
          const quote = await extractQuote(context);
          return {
            contentType: "application/json",
            body: {
              error: "payment_required",
              hint: "Pay the quoted total to provision. Retry with x402 payment headers.",
              quote,
              domain: quote.domain,
              existingDomainMode: quote.existingDomainMode,
            },
          };
        } catch (error) {
          return {
            contentType: "application/json",
            body: {
              error: "payment_required",
              hint:
                error instanceof Error
                  ? error.message
                  : 'Body must include a valid "domain" field.',
            },
          };
        }
      },
    },
  };

  const httpServer = new x402HTTPResourceServer(resourceServer, routes);

  return paymentMiddlewareFromHTTPServer(
    httpServer,
    undefined,
    undefined,
    syncOnStart,
  );
}
