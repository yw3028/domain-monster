const CLOUDFLARE_API_BASE_URL = "https://api.cloudflare.com/client/v4";

type CloudflareEnvelope<T> = {
  success: boolean;
  errors: Array<{
    code: number;
    message: string;
    documentation_url?: string;
    source?: { pointer?: string };
  }>;
  messages: Array<{
    code: number;
    message: string;
  }>;
  result: T;
};

export type CloudflareTokenVerifyResult = {
  id: string;
  status: "active" | "disabled" | string;
  not_before?: string;
  expires_on?: string;
};

export type CloudflareAccount = {
  id: string;
  name: string;
  settings?: Record<string, unknown>;
};

export type CloudflareZone = {
  id: string;
  name: string;
  status: string;
  name_servers: string[];
};

export type CloudflareDnsRecord = {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied?: boolean;
  ttl?: number;
  comment?: string;
};

export type CloudflarePagesProject = {
  id: string;
  name: string;
  subdomain?: string;
  production_branch?: string;
};

export type CloudflarePagesDomain = {
  id: string;
  name: string;
  status?: string;
};

export type CloudflarePagesDeployment = {
  id: string;
  url?: string;
  environment?: string;
  latest_stage?: {
    name: string;
    status: string;
  };
};

export class CloudflareApiError extends Error {
  readonly statusCode: number;
  readonly method: string;
  readonly path: string;
  readonly errors: Array<{ code: number; message: string }>;

  constructor(input: {
    statusCode: number;
    method: string;
    path: string;
    errors: Array<{ code: number; message: string }>;
    message?: string;
  }) {
    super(
      input.message ??
        `Cloudflare API request failed (${input.method} ${input.path})`,
    );
    this.name = "CloudflareApiError";
    this.statusCode = input.statusCode;
    this.method = input.method;
    this.path = input.path;
    this.errors = input.errors;
  }
}

export type CloudflareClientOptions = {
  apiToken: string;
  accountId: string;
  apiBaseUrl?: string;
};

export class CloudflareClient {
  private readonly apiToken: string;
  private readonly accountId: string;
  private readonly apiBaseUrl: string;

  constructor(options: CloudflareClientOptions) {
    this.apiToken = options.apiToken;
    this.accountId = options.accountId;
    this.apiBaseUrl = options.apiBaseUrl ?? CLOUDFLARE_API_BASE_URL;
  }

  async verifyToken(): Promise<CloudflareTokenVerifyResult> {
    return this.request<CloudflareTokenVerifyResult>("/user/tokens/verify", {
      method: "GET",
    });
  }

  async getAccount(): Promise<CloudflareAccount> {
    return this.request<CloudflareAccount>(`/accounts/${this.accountId}`, {
      method: "GET",
    });
  }

  async getZoneByName(zoneName: string): Promise<CloudflareZone | null> {
    const zones = await this.request<CloudflareZone[]>("/zones", {
      method: "GET",
      query: {
        name: zoneName,
        account: { id: this.accountId },
      },
    });

    return (
      zones.find((zone) => zone.name.toLowerCase() === zoneName.toLowerCase()) ??
      null
    );
  }

  async createZone(zoneName: string): Promise<CloudflareZone> {
    return this.request<CloudflareZone>("/zones", {
      method: "POST",
      body: {
        account: { id: this.accountId },
        name: zoneName,
        type: "full",
      },
    });
  }

  async ensureZone(
    zoneName: string,
  ): Promise<{ zone: CloudflareZone; created: boolean }> {
    const existing = await this.getZoneByName(zoneName);

    if (existing) {
      return { zone: existing, created: false };
    }

    const zone = await this.createZone(zoneName);
    return { zone, created: true };
  }

  async listDnsRecords(params: {
    zoneId: string;
    type?: string;
    name?: string;
  }): Promise<CloudflareDnsRecord[]> {
    return this.request<CloudflareDnsRecord[]>(
      `/zones/${params.zoneId}/dns_records`,
      {
        method: "GET",
        query: {
          type: params.type,
          name: params.name,
          per_page: 100,
        },
      },
    );
  }

  async createDnsRecord(input: {
    zoneId: string;
    type: "A" | "AAAA" | "CNAME" | "TXT";
    name: string;
    content: string;
    proxied?: boolean;
    ttl?: number;
    comment?: string;
  }): Promise<CloudflareDnsRecord> {
    return this.request<CloudflareDnsRecord>(
      `/zones/${input.zoneId}/dns_records`,
      {
        method: "POST",
        body: {
          type: input.type,
          name: input.name,
          content: input.content,
          proxied: input.proxied,
          ttl: input.ttl,
          comment: input.comment,
        },
      },
    );
  }

  async updateDnsRecord(input: {
    zoneId: string;
    recordId: string;
    type: "A" | "AAAA" | "CNAME" | "TXT";
    name: string;
    content: string;
    proxied?: boolean;
    ttl?: number;
    comment?: string;
  }): Promise<CloudflareDnsRecord> {
    return this.request<CloudflareDnsRecord>(
      `/zones/${input.zoneId}/dns_records/${input.recordId}`,
      {
        method: "PUT",
        body: {
          type: input.type,
          name: input.name,
          content: input.content,
          proxied: input.proxied,
          ttl: input.ttl,
          comment: input.comment,
        },
      },
    );
  }

  async upsertDnsRecord(input: {
    zoneId: string;
    type: "A" | "AAAA" | "CNAME" | "TXT";
    name: string;
    content: string;
    proxied?: boolean;
    ttl?: number;
    comment?: string;
  }): Promise<{ record: CloudflareDnsRecord; action: "created" | "updated" | "unchanged" }> {
    const existing = await this.listDnsRecords({
      zoneId: input.zoneId,
      type: input.type,
      name: input.name,
    });

    const record = existing.find((item) => item.name === input.name);

    if (!record) {
      const created = await this.createDnsRecord(input);
      return { record: created, action: "created" };
    }

    const unchanged =
      record.content === input.content &&
      (record.proxied ?? false) === (input.proxied ?? false) &&
      (record.ttl ?? 1) === (input.ttl ?? 1) &&
      (record.comment ?? "") === (input.comment ?? "");

    if (unchanged) {
      return { record, action: "unchanged" };
    }

    const updated = await this.updateDnsRecord({
      ...input,
      recordId: record.id,
    });

    return { record: updated, action: "updated" };
  }

  async getPagesProject(projectName: string): Promise<CloudflarePagesProject | null> {
    return this.requestMaybe<CloudflarePagesProject>(
      `/accounts/${this.accountId}/pages/projects/${projectName}`,
      {
        method: "GET",
      },
      [404],
    );
  }

  async createPagesProject(input: {
    name: string;
    productionBranch: string;
  }): Promise<CloudflarePagesProject> {
    return this.request<CloudflarePagesProject>(
      `/accounts/${this.accountId}/pages/projects`,
      {
        method: "POST",
        body: {
          name: input.name,
          production_branch: input.productionBranch,
        },
      },
    );
  }

  async ensurePagesProject(input: {
    name: string;
    productionBranch: string;
  }): Promise<{ project: CloudflarePagesProject; created: boolean }> {
    const existing = await this.getPagesProject(input.name);

    if (existing) {
      return { project: existing, created: false };
    }

    const project = await this.createPagesProject(input);
    return { project, created: true };
  }

  async listPagesDomains(projectName: string): Promise<CloudflarePagesDomain[]> {
    return this.request<CloudflarePagesDomain[]>(
      `/accounts/${this.accountId}/pages/projects/${projectName}/domains`,
      {
        method: "GET",
      },
    );
  }

  async addPagesDomain(input: {
    projectName: string;
    domain: string;
  }): Promise<CloudflarePagesDomain> {
    return this.request<CloudflarePagesDomain>(
      `/accounts/${this.accountId}/pages/projects/${input.projectName}/domains`,
      {
        method: "POST",
        body: {
          name: input.domain,
        },
      },
    );
  }

  async ensurePagesDomain(input: {
    projectName: string;
    domain: string;
  }): Promise<{ domain: CloudflarePagesDomain; action: "created" | "unchanged" }> {
    const existing = await this.listPagesDomains(input.projectName);
    const match = existing.find(
      (item) => item.name.toLowerCase() === input.domain.toLowerCase(),
    );

    if (match) {
      return { domain: match, action: "unchanged" };
    }

    const created = await this.addPagesDomain(input);
    return { domain: created, action: "created" };
  }

  async createPagesDeployment(projectName: string): Promise<CloudflarePagesDeployment> {
    return this.request<CloudflarePagesDeployment>(
      `/accounts/${this.accountId}/pages/projects/${projectName}/deployments`,
      {
        method: "POST",
      },
    );
  }

  private async requestMaybe<T>(
    path: string,
    init: RequestInitWithQuery,
    allowStatusCodes: number[],
  ): Promise<T | null> {
    try {
      return await this.request<T>(path, init);
    } catch (error) {
      if (
        error instanceof CloudflareApiError &&
        allowStatusCodes.includes(error.statusCode)
      ) {
        return null;
      }

      throw error;
    }
  }

  private async request<T>(
    path: string,
    init: RequestInitWithQuery,
  ): Promise<T> {
    const method = init.method ?? "GET";
    const url = new URL(`${this.apiBaseUrl}${path}`);

    if (init.query) {
      this.appendQuery(url, init.query);
    }

    const headers = new Headers({
      Authorization: `Bearer ${this.apiToken}`,
    });

    if (init.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(url, {
      method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

    const payload = (await response.json()) as CloudflareEnvelope<T>;

    if (!response.ok || !payload.success) {
      throw new CloudflareApiError({
        statusCode: response.status,
        method,
        path,
        errors: payload.errors?.map((item) => ({
          code: item.code,
          message: item.message,
        })) ?? [{ code: response.status, message: response.statusText }],
        message: payload.errors?.[0]?.message,
      });
    }

    return payload.result;
  }

  private appendQuery(url: URL, query: Record<string, unknown>) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) {
        continue;
      }

      if (typeof value === "object") {
        for (const [nestedKey, nestedValue] of Object.entries(value)) {
          if (nestedValue === undefined || nestedValue === null) {
            continue;
          }

          url.searchParams.set(`${key}.${nestedKey}`, String(nestedValue));
        }
        continue;
      }

      url.searchParams.set(key, String(value));
    }
  }
}

type RequestInitWithQuery = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, unknown>;
  body?: unknown;
};
