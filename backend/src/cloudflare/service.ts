import {
  CloudflareClient,
  type CloudflareDnsRecord,
  type CloudflarePagesDeployment,
  type CloudflarePagesDomain,
  type CloudflarePagesProject,
  type CloudflareZone,
} from "./client.js";

export type OnboardDomainToPagesInput = {
  domain: string;
  projectName?: string;
  productionBranch?: string;
  includeWww?: boolean;
  triggerDeployment?: boolean;
};

export type UpsertedRecordSummary = {
  action: "created" | "updated" | "unchanged";
  record: Pick<CloudflareDnsRecord, "id" | "type" | "name" | "content" | "proxied" | "ttl">;
};

export type EnsuredDomainSummary = {
  action: "created" | "unchanged";
  domain: Pick<CloudflarePagesDomain, "id" | "name" | "status">;
};

export type OnboardDomainToPagesResult = {
  zone: {
    created: boolean;
    value: Pick<CloudflareZone, "id" | "name" | "status" | "name_servers">;
  };
  project: {
    created: boolean;
    value: Pick<CloudflarePagesProject, "id" | "name" | "subdomain" | "production_branch">;
  };
  pagesDomains: {
    apex: EnsuredDomainSummary;
    www?: EnsuredDomainSummary;
  };
  dnsRecords: {
    apex: UpsertedRecordSummary;
    www?: UpsertedRecordSummary;
  };
  deployment?: Pick<CloudflarePagesDeployment, "id" | "url" | "environment" | "latest_stage">;
  steps: string[];
  notes: string[];
};

const DOMAIN_REGEX = /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/i;

function normalizeDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/\.$/, "");
}

function defaultProjectNameFromDomain(domain: string): string {
  return domain.replace(/\./g, "-");
}

function sanitizeProjectName(name: string): string {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!normalized) {
    throw new Error("Cloudflare Pages project name is empty after normalization");
  }

  return normalized.slice(0, 58);
}

export class CloudflareProvisioningService {
  constructor(private readonly cloudflare: CloudflareClient) {}

  async onboardDomainToPages(
    input: OnboardDomainToPagesInput,
  ): Promise<OnboardDomainToPagesResult> {
    const domain = normalizeDomain(input.domain);

    if (!DOMAIN_REGEX.test(domain)) {
      throw new Error(`Invalid domain: ${input.domain}`);
    }

    const includeWww = input.includeWww !== false;
    const projectName = sanitizeProjectName(
      input.projectName ?? defaultProjectNameFromDomain(domain),
    );
    const productionBranch = input.productionBranch ?? "main";

    const ensuredZone = await this.cloudflare.ensureZone(domain);
    const ensuredProject = await this.cloudflare.ensurePagesProject({
      name: projectName,
      productionBranch,
    });

    const pagesHostname =
      ensuredProject.project.subdomain ?? `${ensuredProject.project.name}.pages.dev`;

    const apexPagesDomain = await this.cloudflare.ensurePagesDomain({
      projectName,
      domain,
    });

    const apexRecord = await this.cloudflare.upsertDnsRecord({
      zoneId: ensuredZone.zone.id,
      type: "CNAME",
      name: domain,
      content: pagesHostname,
      proxied: true,
      ttl: 1,
      comment: "Managed by ai-site-agent",
    });

    let wwwPagesDomain: Awaited<
      ReturnType<CloudflareClient["ensurePagesDomain"]>
    > | null = null;
    let wwwRecord: Awaited<
      ReturnType<CloudflareClient["upsertDnsRecord"]>
    > | null = null;

    if (includeWww) {
      wwwPagesDomain = await this.cloudflare.ensurePagesDomain({
        projectName,
        domain: `www.${domain}`,
      });

      wwwRecord = await this.cloudflare.upsertDnsRecord({
        zoneId: ensuredZone.zone.id,
        type: "CNAME",
        name: `www.${domain}`,
        content: pagesHostname,
        proxied: true,
        ttl: 1,
        comment: "Managed by ai-site-agent",
      });
    }

    let deployment: CloudflarePagesDeployment | undefined;

    if (input.triggerDeployment) {
      deployment = await this.cloudflare.createPagesDeployment(projectName);
    }

    const steps = [
      ensuredZone.created ? "cloudflare_zone_created" : "cloudflare_zone_reused",
      ensuredProject.created
        ? "cloudflare_pages_project_created"
        : "cloudflare_pages_project_reused",
      `pages_domain_apex_${apexPagesDomain.action}`,
      `dns_apex_${apexRecord.action}`,
    ];

    if (includeWww && wwwPagesDomain && wwwRecord) {
      steps.push(`pages_domain_www_${wwwPagesDomain.action}`);
      steps.push(`dns_www_${wwwRecord.action}`);
    }

    if (deployment) {
      steps.push("pages_deployment_triggered");
    }

    const notes: string[] = [];
    if (ensuredZone.zone.status !== "active") {
      notes.push(
        `Set registrar nameservers to: ${ensuredZone.zone.name_servers.join(", ")}`,
      );
    }

    return {
      zone: {
        created: ensuredZone.created,
        value: {
          id: ensuredZone.zone.id,
          name: ensuredZone.zone.name,
          status: ensuredZone.zone.status,
          name_servers: ensuredZone.zone.name_servers,
        },
      },
      project: {
        created: ensuredProject.created,
        value: {
          id: ensuredProject.project.id,
          name: ensuredProject.project.name,
          subdomain: ensuredProject.project.subdomain,
          production_branch: ensuredProject.project.production_branch,
        },
      },
      pagesDomains: {
        apex: {
          action: apexPagesDomain.action,
          domain: {
            id: apexPagesDomain.domain.id,
            name: apexPagesDomain.domain.name,
            status: apexPagesDomain.domain.status,
          },
        },
        www:
          includeWww && wwwPagesDomain
            ? {
                action: wwwPagesDomain.action,
                domain: {
                  id: wwwPagesDomain.domain.id,
                  name: wwwPagesDomain.domain.name,
                  status: wwwPagesDomain.domain.status,
                },
              }
            : undefined,
      },
      dnsRecords: {
        apex: {
          action: apexRecord.action,
          record: {
            id: apexRecord.record.id,
            type: apexRecord.record.type,
            name: apexRecord.record.name,
            content: apexRecord.record.content,
            proxied: apexRecord.record.proxied,
            ttl: apexRecord.record.ttl,
          },
        },
        www:
          includeWww && wwwRecord
            ? {
                action: wwwRecord.action,
                record: {
                  id: wwwRecord.record.id,
                  type: wwwRecord.record.type,
                  name: wwwRecord.record.name,
                  content: wwwRecord.record.content,
                  proxied: wwwRecord.record.proxied,
                  ttl: wwwRecord.record.ttl,
                },
              }
            : undefined,
      },
      deployment: deployment
        ? {
            id: deployment.id,
            url: deployment.url,
            environment: deployment.environment,
            latest_stage: deployment.latest_stage,
          }
        : undefined,
      steps,
      notes,
    };
  }
}
