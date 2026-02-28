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

export type SetDnsOpts = {
  domain: string;
  nameservers: string[];
  sandbox?: boolean;
};

export type SetDnsResult = {
  ok: boolean;
  sandbox: boolean;
  domain: string;
  updated?: boolean;
  errors?: Array<{ code?: string; message: string }>;
  rawXml?: string;
};

// ── Core ────────────────────────────────────────────────────────────

function splitDomain(domain: string): { sld: string; tld: string } {
  const parts = domain.split(".");
  const tld = parts.slice(1).join(".");
  const sld = parts[0];
  return { sld, tld };
}

export async function setCustomDns(opts: SetDnsOpts): Promise<SetDnsResult> {
  const sandbox = opts.sandbox ?? (process.env.NAMECHEAP_SANDBOX !== "false");
  const { sld, tld } = splitDomain(opts.domain);

  const p = new URLSearchParams();
  p.set("ApiUser", env("NAMECHEAP_API_USER"));
  p.set("ApiKey", sandbox ? env("NAMECHEAP_SANDBOX_API_KEY") : env("NAMECHEAP_API_KEY"));
  p.set("UserName", env("NAMECHEAP_USER_NAME"));
  p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
  p.set("Command", "namecheap.domains.dns.setCustom");
  p.set("SLD", sld);
  p.set("TLD", tld);
  p.set("Nameservers", opts.nameservers.join(","));

  const apiUrl = sandbox ? SANDBOX_API_URL : PROD_API_URL;
  const res = await fetch(`${apiUrl}?${p.toString()}`);
  const rawXml = await res.text();
  const parsed = parseNamecheapXml(rawXml);

  return {
    ok: parsed.ok,
    sandbox,
    domain: opts.domain,
    updated: getResultAttr(parsed, "DomainDNSSetCustomResult", "Updated") === "true",
    errors: parsed.errors.length ? parsed.errors : undefined,
    rawXml: parsed.ok ? undefined : rawXml,
  };
}

// ── CLI ─────────────────────────────────────────────────────────────

if (import.meta.url === `file://${process.argv[1]}`) {
  const program = new Command()
    .name("set-dns")
    .description("Set custom nameservers for a Namecheap domain (e.g. point to Cloudflare)")
    .argument("<domain>", "Domain name (e.g. example.com)")
    .argument("<nameservers...>", "Nameservers to set (e.g. ada.ns.cloudflare.com bob.ns.cloudflare.com)")
    .option("--dry-run", "Show request params without calling the API")
    .option("--prod", "Use production API (overrides NAMECHEAP_SANDBOX)")
    .action(async (domain: string, nameservers: string[], opts: { dryRun?: boolean; prod?: boolean }) => {
      const sandbox = opts.prod ? false : process.env.NAMECHEAP_SANDBOX !== "false";
      const { sld, tld } = splitDomain(domain);

      console.error(`env:    ${sandbox ? "SANDBOX" : "⚠ PRODUCTION"}`);
      console.error(`domain: ${domain} (SLD=${sld}, TLD=${tld})`);
      console.error(`ns:     ${nameservers.join(", ")}`);

      if (opts.dryRun) {
        const p = new URLSearchParams();
        p.set("ApiUser", env("NAMECHEAP_API_USER"));
        p.set("ApiKey", "***REDACTED***");
        p.set("UserName", env("NAMECHEAP_USER_NAME"));
        p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
        p.set("Command", "namecheap.domains.dns.setCustom");
        p.set("SLD", sld);
        p.set("TLD", tld);
        p.set("Nameservers", nameservers.join(","));
        console.error(`\n[DRY RUN] Would call: ${sandbox ? SANDBOX_API_URL : PROD_API_URL}`);
        console.log(JSON.stringify(Object.fromEntries(p), null, 2));
        process.exit(0);
      }

      const result = await setCustomDns({ domain, nameservers, sandbox });
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.ok ? 0 : 1);
    });

  program.parseAsync().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
