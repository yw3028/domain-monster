import "dotenv/config";
import { Command } from "commander";
import { buyDomain } from "./buy-domain.js";
import { setCustomDns } from "./set-dns.js";
import { parseNamecheapXml, getResultAttr } from "./xml.js";

const SANDBOX_API_URL = "https://api.sandbox.namecheap.com/xml.response";

function env(name: string): string {
  const val = process.env[name];
  if (!val) { console.error(`Missing env var: ${name}`); process.exit(1); }
  return val;
}

function sandboxParams(): URLSearchParams {
  const p = new URLSearchParams();
  p.set("ApiUser", env("NAMECHEAP_API_USER"));
  p.set("ApiKey", env("NAMECHEAP_SANDBOX_API_KEY"));
  p.set("UserName", env("NAMECHEAP_USER_NAME"));
  p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
  return p;
}

async function callSandbox(params: URLSearchParams): Promise<string> {
  const res = await fetch(`${SANDBOX_API_URL}?${params.toString()}`);
  return res.text();
}

// ── Helpers not covered by existing modules ─────────────────────────

async function checkDomain(domain: string) {
  const p = sandboxParams();
  p.set("Command", "namecheap.domains.check");
  p.set("DomainList", domain);
  const xml = await callSandbox(p);
  const parsed = parseNamecheapXml(xml);
  return {
    ok: parsed.ok,
    available: getResultAttr(parsed, "DomainCheckResult", "Available") === "true",
    errors: parsed.errors.map((e) => e.message),
  };
}

async function getDnsList(domain: string) {
  const parts = domain.split(".");
  const p = sandboxParams();
  p.set("Command", "namecheap.domains.dns.getList");
  p.set("SLD", parts[0]);
  p.set("TLD", parts.slice(1).join("."));
  const xml = await callSandbox(p);
  const parsed = parseNamecheapXml(xml);
  const usingCustom = getResultAttr(parsed, "DomainDNSGetListResult", "IsUsingOurDNS") === "false";

  const result = parsed.commandResponse.DomainDNSGetListResult as Record<string, unknown> | undefined;
  let nameservers: string[] = [];
  if (result?.Nameserver) {
    const ns = result.Nameserver;
    nameservers = Array.isArray(ns) ? ns.map(String) : [String(ns)];
  }

  return { ok: parsed.ok, nameservers, usingCustom };
}

// ── Runner ──────────────────────────────────────────────────────────

function step(label: string, ok: boolean, detail?: string) {
  const icon = ok ? "✓" : "✗";
  console.log(`  ${icon} ${label}${detail ? `  (${detail})` : ""}`);
  if (!ok) process.exitCode = 1;
}

async function run(domain: string, nameservers: string[]) {
  console.log(`\nNamecheap sandbox smoke test`);
  console.log(`domain: ${domain}`);
  console.log(`ns:     ${nameservers.join(", ")}\n`);

  // 1. Check availability
  const check = await checkDomain(domain);
  step("domains.check", check.ok, check.available ? "available" : "taken");
  if (!check.available) {
    if (check.errors.length) console.error("    errors:", check.errors);
    console.error("    Domain not available on sandbox. Try a different name.");
    process.exit(1);
  }

  // 2. Register via buyDomain()
  const buy = await buyDomain({ domain, years: 1, sandbox: true });
  step("buyDomain()", buy.ok && !!buy.registered, buy.chargedAmount ? `$${buy.chargedAmount}` : undefined);
  if (!buy.ok || !buy.registered) {
    console.error("    errors:", buy.errors);
    if (buy.rawXml) console.error("    rawXml:", buy.rawXml);
    process.exit(1);
  }

  // 3. Set custom nameservers via setCustomDns()
  const dns = await setCustomDns({ domain, nameservers, sandbox: true });
  step("setCustomDns()", dns.ok && !!dns.updated);
  if (!dns.ok) {
    console.error("    errors:", dns.errors);
  }

  // 4. Verify nameservers
  const list = await getDnsList(domain);
  step("domains.dns.getList (verify)", list.ok && list.usingCustom, list.nameservers.join(", "));

  // Namecheap has no delete API — sandbox domains expire on their own
  console.log(`\n  — No delete API available. Sandbox domains expire automatically.\n`);

  const passed = (process.exitCode ?? 0) === 0;
  console.log(passed ? "All steps passed." : "Some steps failed.");
}

// ── CLI ─────────────────────────────────────────────────────────────

const program = new Command()
  .name("smoke-test")
  .description("Sandbox smoke test: register domain → set Cloudflare NS → verify")
  .argument("[domain]", "Domain to register (default: random .com)")
  .option("--ns <servers...>", "Nameservers to set", ["ada.ns.cloudflare.com", "bob.ns.cloudflare.com"])
  .action(async (domain: string | undefined, opts: { ns: string[] }) => {
    const testDomain = domain ?? `smoketest-${Date.now()}.com`;

    if (process.env.NAMECHEAP_SANDBOX === "false") {
      console.error("Refusing to run smoke test against production. Set NAMECHEAP_SANDBOX=true.");
      process.exit(1);
    }

    await run(testDomain, opts.ns);
  });

program.parseAsync().catch((err) => {
  console.error(err);
  process.exit(1);
});
