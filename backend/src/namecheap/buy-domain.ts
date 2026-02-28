import "dotenv/config";
import { Command } from "commander";
import { parseNamecheapXml, getResultAttr } from "./xml.js";

// ── Config ──────────────────────────────────────────────────────────

const SANDBOX_API_URL = "https://api.sandbox.namecheap.com/xml.response";
const PROD_API_URL = "https://api.namecheap.com/xml.response";

function env(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (!val) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return val;
}

// ── Types ───────────────────────────────────────────────────────────

type Contact = {
  firstName: string;
  lastName: string;
  organizationName?: string;
  address1: string;
  address2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
  phone: string;
  emailAddress: string;
};

export type BuyDomainOpts = {
  domain: string;
  years?: number;
  sandbox?: boolean;
};

export type BuyDomainResult = {
  ok: boolean;
  sandbox: boolean;
  domain: string;
  registered?: boolean;
  chargedAmount?: number;
  orderId?: string;
  transactionId?: string;
  errors?: Array<{ code?: string; message: string }>;
  rawXml?: string;
};

// ── Core ────────────────────────────────────────────────────────────

function contactFromEnv(): Contact {
  return {
    firstName: env("NAMECHEAP_FIRST_NAME"),
    lastName: env("NAMECHEAP_LAST_NAME"),
    organizationName: process.env.NAMECHEAP_ORG || undefined,
    address1: env("NAMECHEAP_ADDRESS1"),
    address2: process.env.NAMECHEAP_ADDRESS2 || undefined,
    city: env("NAMECHEAP_CITY"),
    stateProvince: env("NAMECHEAP_STATE"),
    postalCode: env("NAMECHEAP_POSTAL_CODE"),
    country: env("NAMECHEAP_COUNTRY"),
    phone: env("NAMECHEAP_PHONE"),
    emailAddress: env("NAMECHEAP_EMAIL"),
  };
}

function buildParams(domain: string, years: number, contact: Contact, sandbox: boolean): URLSearchParams {
  const p = new URLSearchParams();

  p.set("ApiUser", env("NAMECHEAP_API_USER"));
  p.set("ApiKey", sandbox ? env("NAMECHEAP_SANDBOX_API_KEY") : env("NAMECHEAP_API_KEY"));
  p.set("UserName", env("NAMECHEAP_USER_NAME"));
  p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
  p.set("Command", "namecheap.domains.create");
  p.set("DomainName", domain);
  p.set("Years", String(years));

  for (const role of ["Registrant", "Tech", "Admin", "AuxBilling"] as const) {
    p.set(`${role}FirstName`, contact.firstName);
    p.set(`${role}LastName`, contact.lastName);
    p.set(`${role}Address1`, contact.address1);
    p.set(`${role}City`, contact.city);
    p.set(`${role}StateProvince`, contact.stateProvince);
    p.set(`${role}PostalCode`, contact.postalCode);
    p.set(`${role}Country`, contact.country);
    p.set(`${role}Phone`, contact.phone);
    p.set(`${role}EmailAddress`, contact.emailAddress);
    if (contact.organizationName) p.set(`${role}OrganizationName`, contact.organizationName);
    if (contact.address2) p.set(`${role}Address2`, contact.address2);
  }

  return p;
}

export async function buyDomain(opts: BuyDomainOpts): Promise<BuyDomainResult> {
  const sandbox = opts.sandbox ?? (process.env.NAMECHEAP_SANDBOX !== "false");
  const years = opts.years ?? 1;
  const contact = contactFromEnv();
  const params = buildParams(opts.domain, years, contact, sandbox);
  const apiUrl = sandbox ? SANDBOX_API_URL : PROD_API_URL;

  const res = await fetch(`${apiUrl}?${params.toString()}`);
  const rawXml = await res.text();
  const parsed = parseNamecheapXml(rawXml);

  const chargedStr = getResultAttr(parsed, "DomainCreateResult", "ChargedAmount");

  return {
    ok: parsed.ok,
    sandbox,
    domain: opts.domain,
    registered: getResultAttr(parsed, "DomainCreateResult", "Registered") === "true",
    chargedAmount: chargedStr ? Number(chargedStr) : undefined,
    orderId: getResultAttr(parsed, "DomainCreateResult", "OrderID"),
    transactionId: getResultAttr(parsed, "DomainCreateResult", "TransactionID"),
    errors: parsed.errors.length ? parsed.errors : undefined,
    rawXml: parsed.ok ? undefined : rawXml,
  };
}

// ── CLI ─────────────────────────────────────────────────────────────

if (import.meta.url === `file://${process.argv[1]}`) {
  const program = new Command()
    .name("buy-domain")
    .description("Register a domain via the Namecheap API")
    .argument("<domain>", "Domain name to register (e.g. example.com)")
    .option("--years <n>", "Registration years", "1")
    .option("--dry-run", "Show request params without calling the API")
    .option("--prod", "Use production API (overrides NAMECHEAP_SANDBOX)")
    .action(async (domain: string, opts: { years: string; dryRun?: boolean; prod?: boolean }) => {
      const years = parseInt(opts.years, 10);
      if (isNaN(years) || years < 1) {
        program.error("--years must be a positive integer");
      }

      const sandbox = opts.prod ? false : process.env.NAMECHEAP_SANDBOX !== "false";

      console.error(`env:    ${sandbox ? "SANDBOX" : "⚠ PRODUCTION"}`);
      console.error(`domain: ${domain}`);
      console.error(`years:  ${years}`);

      if (opts.dryRun) {
        const params = buildParams(domain, years, contactFromEnv(), sandbox);
        params.set("ApiKey", "***REDACTED***");
        console.error(`\n[DRY RUN] Would POST to: ${sandbox ? SANDBOX_API_URL : PROD_API_URL}`);
        console.log(JSON.stringify(Object.fromEntries(params), null, 2));
        process.exit(0);
      }

      const result = await buyDomain({ domain, years, sandbox });
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.ok ? 0 : 1);
    });

  program.parseAsync().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
