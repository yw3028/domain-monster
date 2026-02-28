// ── Domain registration commission ──────────────────────────────────
// Percentage of registrar cost, bounded by floor and cap.

export const DOMAIN_COMMISSION_RATE = 0.015;
export const DOMAIN_COMMISSION_FLOOR_USD = 0.2;
export const DOMAIN_COMMISSION_CAP_USD = 2.5;

// Additional fees for optional paid operations.
export const DEPLOY_FEE_USD = 0.15;
export const GENERATE_FEE_USD = 0.5;


function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function domainCommissionUsd(registrarCostUsd: number): number {
  const raw = registrarCostUsd * DOMAIN_COMMISSION_RATE;
  return round2(
    Math.min(Math.max(raw, DOMAIN_COMMISSION_FLOOR_USD), DOMAIN_COMMISSION_CAP_USD),
  );
}

export type DomainFeeBreakdown = {
  registrarCostUsd: number;
  commissionRate: number;
  commissionUsd: number;
  totalUsd: number;
};

export function domainFeeBreakdown(registrarCostUsd: number): DomainFeeBreakdown {
  const commission = domainCommissionUsd(registrarCostUsd);

  return {
    registrarCostUsd: round2(registrarCostUsd),
    commissionRate: DOMAIN_COMMISSION_RATE,
    commissionUsd: commission,
    totalUsd: round2(registrarCostUsd + commission),
  };
}

export type ProvisionQuote = {
  registrarCostUsd: number;
  commissionRate: number;
  commissionUsd: number;
  deployFeeUsd: number;
  generateFeeUsd: number;
  totalUsd: number;
};

export function provisionQuote(
  registrarCostUsd: number,
  opts: { hasFiles: boolean; hasPrompt: boolean },
): ProvisionQuote {
  const domain = domainFeeBreakdown(registrarCostUsd);
  const deployFee = opts.hasFiles ? DEPLOY_FEE_USD : 0;
  const generateFee = opts.hasPrompt ? GENERATE_FEE_USD : 0;

  return {
    registrarCostUsd: domain.registrarCostUsd,
    commissionRate: domain.commissionRate,
    commissionUsd: domain.commissionUsd,
    deployFeeUsd: round2(deployFee),
    generateFeeUsd: round2(generateFee),
    totalUsd: round2(domain.totalUsd + deployFee + generateFee),
  };
}

/**
 * Quote when domain is already owned and managed externally.
 * Registration and commission are skipped; only optional content fees apply.
 */
export function existingDomainProvisionQuote(opts: {
  hasFiles: boolean;
  hasPrompt: boolean;
}): ProvisionQuote {
  const deployFee = opts.hasFiles ? DEPLOY_FEE_USD : 0;
  const generateFee = opts.hasPrompt ? GENERATE_FEE_USD : 0;

  return {
    registrarCostUsd: 0,
    commissionRate: 0,
    commissionUsd: 0,
    deployFeeUsd: round2(deployFee),
    generateFeeUsd: round2(generateFee),
    totalUsd: round2(deployFee + generateFee),
  };
}

// Keep legacy keys for capabilities rendering compatibility.
export type FeeSchedule = {
  domainRegistration: {
    model: "percentage";
    rate: number;
    floorUsd: number;
    capUsd: number;
    description: string;
  };
  siteDeploy: {
    model: "flat";
    feeUsd: number;
    description: string;
  };
  siteGenerate: {
    model: "flat";
    feeUsd: number;
    description: string;
  };
};

export function getFeeSchedule(): FeeSchedule {
  return {
    domainRegistration: {
      model: "percentage",
      rate: DOMAIN_COMMISSION_RATE,
      floorUsd: DOMAIN_COMMISSION_FLOOR_USD,
      capUsd: DOMAIN_COMMISSION_CAP_USD,
      description: `${DOMAIN_COMMISSION_RATE * 100}% of registrar cost (min $${DOMAIN_COMMISSION_FLOOR_USD.toFixed(2)}, max $${DOMAIN_COMMISSION_CAP_USD.toFixed(2)})`,
    },
    siteDeploy: {
      model: "flat",
      feeUsd: DEPLOY_FEE_USD,
      description: `+$${DEPLOY_FEE_USD.toFixed(2)} when providing static files`,
    },
    siteGenerate: {
      model: "flat",
      feeUsd: GENERATE_FEE_USD,
      description: `+$${GENERATE_FEE_USD.toFixed(2)} when requesting AI site generation`,
    },
  };
}
