import { isValidDomain } from "../domain.js";
import { existingDomainProvisionQuote, provisionQuote } from "../fees.js";
import { checkDomainAvailability } from "../namecheap/check-domain.js";
import { getRegistrarPrice } from "../namecheap/get-pricing.js";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "for",
  "the",
  "to",
  "of",
  "website",
  "site",
  "build",
  "create",
  "launch",
]);

const TLD_POOL = [".com", ".co", ".site", ".io"] as const;

export type ParsedIntent = {
  rawMessage: string;
  businessIdea: string;
  keywords: string[];
};

export type DomainQuotePreview = {
  domain: string;
  available: boolean;
  score: number;
  rationale: string;
  quotes?: {
    domainOnly: ReturnType<typeof provisionQuote>;
    withGenerate: ReturnType<typeof provisionQuote>;
  };
  error?: string;
};

export type AgentPlan = {
  intent: ParsedIntent;
  candidates: DomainQuotePreview[];
  selectedDomain: string | null;
  testMode: {
    enabled: boolean;
    domain?: string;
  };
  provisionPayloadPreview: {
    domain: string;
    prompt: string;
    projectName: string;
    includeWww: boolean;
    skipDomainPurchase: boolean;
  } | null;
};

export function parseIntent(message: string): ParsedIntent {
  const raw = message.trim();

  const normalized = raw
    .replace(/^\s*(please\s+)?(create|build|launch|make)\s+(a\s+)?(website|site)\s+(for|about)?\s*/i, "")
    .replace(/^\s*(i\s+want\s+to\s+)?(create|build|launch)\s*/i, "")
    .trim();

  const businessIdea = normalized.length > 0 ? normalized : raw;

  const keywords = Array.from(
    new Set(
      businessIdea
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 3)
        .filter((t) => !STOP_WORDS.has(t)),
    ),
  ).slice(0, 5);

  return {
    rawMessage: raw,
    businessIdea,
    keywords,
  };
}

function makeBaseTokens(keywords: string[]): string[] {
  const tokens = keywords.length > 0 ? keywords : ["startup", "brand"];

  const first = tokens[0] ?? "brand";
  const second = tokens[1] ?? "hub";

  const merged = [
    `${first}${second}`,
    `${first}labs`,
    `${first}co`,
    `${first}hq`,
    `${first}now`,
    `${first}studio`,
    `${first}works`,
    `${second}${first}`,
  ];

  const cleaned = merged
    .map((b) => b.toLowerCase().replace(/[^a-z0-9-]/g, ""))
    .filter((b) => b.length >= 5 && b.length <= 18);

  return Array.from(new Set(cleaned));
}

export function generateDomainCandidates(
  intent: ParsedIntent,
  limit = 12,
): string[] {
  const bases = makeBaseTokens(intent.keywords);
  const candidates: string[] = [];

  for (const base of bases) {
    for (const tld of TLD_POOL) {
      const domain = `${base}${tld}`;
      if (isValidDomain(domain)) candidates.push(domain);
      if (candidates.length >= limit) return candidates;
    }
  }

  return Array.from(new Set(candidates)).slice(0, limit);
}

function scoreCandidate(params: {
  domain: string;
  available: boolean;
  idea: string;
}): { score: number; rationale: string } {
  const { domain, available, idea } = params;
  const sld = domain.split(".")[0] ?? domain;

  let score = 0;
  score += available ? 45 : 10;

  if (sld.length <= 12) score += 20;
  else if (sld.length <= 16) score += 12;

  const ideaTokens = idea
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const overlap = ideaTokens.filter((t) => sld.includes(t)).length;
  score += Math.min(overlap * 10, 20);

  if (domain.endsWith(".com")) score += 10;
  else if (domain.endsWith(".co") || domain.endsWith(".site")) score += 6;

  const rationale = available
    ? "available + strong brand fit"
    : "currently unavailable, shown for brand reference";

  return { score: Math.min(score, 100), rationale };
}

export async function buildAgentPlan(params: {
  userMessage: string;
  topK?: number;
  testDomain?: string;
}): Promise<AgentPlan> {
  const { userMessage, topK = 5, testDomain } = params;

  const intent = parseIntent(userMessage);
  const candidateDomains = generateDomainCandidates(intent, 12);

  const previews = await Promise.all(
    candidateDomains.map(async (domain): Promise<DomainQuotePreview> => {
      try {
        const [availability, registrar] = await Promise.all([
          checkDomainAvailability(domain),
          getRegistrarPrice(domain),
        ]);

        const quotes = {
          domainOnly: provisionQuote(registrar.usd, {
            hasFiles: false,
            hasPrompt: false,
          }),
          withGenerate: provisionQuote(registrar.usd, {
            hasFiles: false,
            hasPrompt: true,
          }),
        };

        const { score, rationale } = scoreCandidate({
          domain,
          available: availability.available,
          idea: intent.businessIdea,
        });

        return {
          domain,
          available: availability.available,
          score,
          rationale,
          quotes,
        };
      } catch (error) {
        return {
          domain,
          available: false,
          score: 0,
          rationale: "quote unavailable",
          error: error instanceof Error ? error.message : "Quote failed",
        };
      }
    }),
  );

  const ranked = previews
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, topK));

  const selected = ranked.find((r) => r.available) ?? ranked[0] ?? null;

  const effectiveDomain = testDomain || selected?.domain || null;

  const provisionPayloadPreview = effectiveDomain
    ? {
        domain: effectiveDomain,
        prompt: `Build a clean, modern landing page for: ${intent.businessIdea}. Include hero, value props, social proof, and CTA.`,
        projectName: effectiveDomain.replace(/\./g, "-"),
        includeWww: true,
        skipDomainPurchase: Boolean(testDomain),
      }
    : null;

  if (testDomain && provisionPayloadPreview) {
    // reflect actual test-mode pricing in shortlist when forced domain mode is active
    const existingQuote = existingDomainProvisionQuote({
      hasFiles: false,
      hasPrompt: true,
    });

    provisionPayloadPreview.projectName = testDomain.replace(/\./g, "-");

    ranked.unshift({
      domain: testDomain,
      available: true,
      score: 100,
      rationale: "forced test mode domain",
      quotes: {
        domainOnly: existingDomainProvisionQuote({
          hasFiles: false,
          hasPrompt: false,
        }),
        withGenerate: existingQuote,
      },
    });
  }

  return {
    intent,
    candidates: ranked,
    selectedDomain: selected?.domain ?? null,
    testMode: testDomain ? { enabled: true, domain: testDomain } : { enabled: false },
    provisionPayloadPreview,
  };
}
