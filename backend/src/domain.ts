const DOMAIN_REGEX = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/i;

/**
 * Accepts either a bare domain (`example.com`) or a URL (`https://example.com/path`)
 * and returns a normalized bare domain.
 */
export function normalizeDomainInput(input: string): string {
  const trimmed = input.trim().toLowerCase();

  if (!trimmed) return "";

  let domain = trimmed;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      domain = new URL(trimmed).hostname.toLowerCase();
    } catch {
      // Fall back to best-effort cleanup below.
    }
  }

  // Best-effort cleanup in case the caller still sent host/path fragments.
  domain = domain.split("/")[0] ?? domain;
  domain = domain.split(":")[0] ?? domain;
  domain = domain.replace(/\.$/, "");

  return domain;
}

export function isValidDomain(domain: string): boolean {
  return DOMAIN_REGEX.test(domain);
}
