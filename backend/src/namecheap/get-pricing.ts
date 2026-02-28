import "dotenv/config";
import { parseNamecheapXml } from "./xml.js";

const SANDBOX_API_URL = "https://api.sandbox.namecheap.com/xml.response";
const PROD_API_URL = "https://api.namecheap.com/xml.response";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export type RegistrarQuote = { usd: number; years: number };

type CachedPrice = RegistrarQuote & { at: number };

const cache = new Map<string, CachedPrice>();

function env(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing env var: ${name}`);
  return val;
}

function tldFromDomain(domain: string): string {
  return domain.slice(domain.lastIndexOf(".") + 1).toLowerCase();
}

/**
 * Fetch registration price for a TLD from the Namecheap API.
 * Returns the minimum-period price (1 year for most TLDs, 2 for .ai etc.).
 * Results are cached in-memory for 1 hour.
 */
export async function getRegistrarPrice(domain: string): Promise<RegistrarQuote> {
  const tld = tldFromDomain(domain);

  const cached = cache.get(tld);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { usd: cached.usd, years: cached.years };
  }

  const sandbox = process.env.NAMECHEAP_SANDBOX !== "false";
  const apiUrl = sandbox ? SANDBOX_API_URL : PROD_API_URL;

  const p = new URLSearchParams();
  p.set("ApiUser", env("NAMECHEAP_API_USER"));
  p.set(
    "ApiKey",
    sandbox ? env("NAMECHEAP_SANDBOX_API_KEY") : env("NAMECHEAP_API_KEY"),
  );
  p.set("UserName", env("NAMECHEAP_USER_NAME"));
  p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
  p.set("Command", "namecheap.users.getPricing");
  p.set("ProductType", "DOMAIN");
  p.set("ProductCategory", "REGISTER");
  p.set("ProductName", tld.toUpperCase());

  const res = await fetch(`${apiUrl}?${p.toString()}`);
  const xml = await res.text();
  const parsed = parseNamecheapXml(xml);

  if (!parsed.ok) {
    const msgs = parsed.errors.map((e) => e.message).join("; ");
    throw new Error(`Namecheap pricing lookup failed for .${tld}: ${msgs}`);
  }

  const quote = extractRegistrationPrice(parsed, tld);

  cache.set(tld, { ...quote, at: Date.now() });
  return quote;
}

// ── XML response navigation ─────────────────────────────────────────
// Response shape (after fast-xml-parser):
//   commandResponse.UserGetPricingResult
//     .ProductType { @_Name: "domains" }
//       .ProductCategory { @_Name: "register" }
//         .Product { @_Name: "com" }
//           .Price (object or array) { @_Duration, @_DurationType, @_YourPrice }

function extractRegistrationPrice(
  parsed: ReturnType<typeof parseNamecheapXml>,
  tld: string,
): RegistrarQuote {
  const result = parsed.commandResponse.UserGetPricingResult as
    | Record<string, unknown>
    | undefined;
  if (!result) {
    throw new Error(`No UserGetPricingResult in pricing response for .${tld}`);
  }

  const productType = unwrapNamed(result.ProductType, "domains");
  if (!productType) {
    throw new Error(`No ProductType "domains" in pricing response for .${tld}`);
  }

  const category = unwrapNamed(productType.ProductCategory, "register");
  if (!category) {
    throw new Error(
      `No ProductCategory "register" in pricing response for .${tld}`,
    );
  }

  const product = unwrapNamed(category.Product, tld);
  if (!product) {
    throw new Error(`No Product "${tld}" in pricing response`);
  }

  const prices = toArray(product.Price).filter(
    (p) => p["@_DurationType"] === "YEAR",
  );
  if (prices.length === 0) {
    throw new Error(`No YEAR-based REGISTER pricing found for .${tld}`);
  }

  // Prefer 1-year price; fall back to shortest available period
  // (some TLDs like .ai require 2-year minimum registration)
  const sorted = prices.sort(
    (a, b) => Number(a["@_Duration"]) - Number(b["@_Duration"]),
  );
  const best = sorted.find((p) => String(p["@_Duration"]) === "1") ?? sorted[0]!;

  const raw = best["@_YourPrice"] ?? best["@_Price"];
  const usd = parseFloat(String(raw));
  if (isNaN(usd)) {
    throw new Error(`Could not parse price "${raw}" for .${tld}`);
  }

  return {
    usd: Math.round(usd * 100) / 100,
    years: Number(best["@_Duration"]) || 1,
  };
}

type AnyObj = Record<string, unknown>;

/** If value is an array, find the element whose @_Name matches; otherwise check the single object. */
function unwrapNamed(
  value: unknown,
  name: string,
): AnyObj | undefined {
  if (!value) return undefined;

  const items = Array.isArray(value) ? value : [value];
  return items.find(
    (item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      String((item as AnyObj)["@_Name"]).toLowerCase() === name.toLowerCase(),
  ) as AnyObj | undefined;
}

function toArray(value: unknown): AnyObj[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value as AnyObj];
}
