import "dotenv/config";
import type { Network } from "@x402/core/types";

function mustGet(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export type AppConfig = {
  port: number;
  baseUrl: string;
  /** Public URL of the domain-monster frontend (for payUrl generation). */
  frontendUrl: string;
  x402Network: Network;
  x402ChainId: number;
  x402PayTo: string;
  x402FacilitatorUrl: string;
  x402FacilitatorBearerToken?: string;
  x402SyncOnStart: boolean;
  /** Allowed CORS origins for the frontend. */
  corsOrigins: string[];
  cloudflareAccountId?: string;
  cloudflareApiToken?: string;
  cloudflareGlobalApiKey?: string;
  siteJobsRoot: string;
  codexModel?: string;
  /** When set, skip domain purchase and use this already-owned domain for the full pipeline. */
  testDomain?: string;
  orderTtlSeconds: number;
};

const network = (process.env.X402_NETWORK || "eip155:84532") as Network;

const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
const isProductionFrontend = !frontendUrl.includes("localhost");
const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 4021}`;

if (isProductionFrontend && baseUrl.includes("localhost")) {
  throw new Error(
    "BASE_URL must be set when FRONTEND_URL is production. " +
      "Set BASE_URL to your API URL (e.g. https://api.any.monster) so order provisionUrl and payUrl are correct.",
  );
}

export const config: AppConfig = {
  port: Number(process.env.PORT || 4021),
  baseUrl,
  frontendUrl,
  x402Network: network,
  x402ChainId: Number(network.split(":")[1]),
  x402PayTo: mustGet("X402_PAY_TO"),
  x402FacilitatorUrl:
    process.env.X402_FACILITATOR_URL || "https://x402.org/facilitator",
  x402FacilitatorBearerToken: process.env.X402_FACILITATOR_BEARER_TOKEN,
  x402SyncOnStart: process.env.X402_SYNC_ON_START !== "false",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173").split(",").map(s => s.trim()),
  cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  cloudflareApiToken: process.env.CLOUDFLARE_API_TOKEN,
  cloudflareGlobalApiKey: process.env.CLOUDFLARE_GLOBAL_API_KEY,
  siteJobsRoot: process.env.SITE_JOBS_ROOT || "./data/site-jobs",
  codexModel: process.env.CODEX_MODEL,
  testDomain: process.env.TEST_DOMAIN || undefined,
  orderTtlSeconds: Number(process.env.ORDER_TTL_SECONDS || 1800),
};
