import "dotenv/config";
import { parseNamecheapXml, getResultAttr } from "./xml.js";

const SANDBOX_API_URL = "https://api.sandbox.namecheap.com/xml.response";
const PROD_API_URL = "https://api.namecheap.com/xml.response";

function env(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing env var: ${name}`);
  return val;
}

export type CheckDomainResult = {
  ok: boolean;
  domain: string;
  available: boolean;
  sandbox: boolean;
  errors: string[];
};

export async function checkDomainAvailability(
  domain: string,
  sandbox?: boolean,
): Promise<CheckDomainResult> {
  const useSandbox = sandbox ?? process.env.NAMECHEAP_SANDBOX !== "false";
  const apiUrl = useSandbox ? SANDBOX_API_URL : PROD_API_URL;

  const p = new URLSearchParams();
  p.set("ApiUser", env("NAMECHEAP_API_USER"));
  p.set(
    "ApiKey",
    useSandbox ? env("NAMECHEAP_SANDBOX_API_KEY") : env("NAMECHEAP_API_KEY"),
  );
  p.set("UserName", env("NAMECHEAP_USER_NAME"));
  p.set("ClientIp", env("NAMECHEAP_CLIENT_IP"));
  p.set("Command", "namecheap.domains.check");
  p.set("DomainList", domain);

  const res = await fetch(`${apiUrl}?${p.toString()}`);
  const xml = await res.text();
  const parsed = parseNamecheapXml(xml);

  return {
    ok: parsed.ok,
    domain,
    available:
      getResultAttr(parsed, "DomainCheckResult", "Available") === "true",
    sandbox: useSandbox,
    errors: parsed.errors.map((e) => e.message),
  };
}
