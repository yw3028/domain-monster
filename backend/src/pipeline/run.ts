import "dotenv/config";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Command } from "commander";
import { buyDomain } from "../namecheap/buy-domain.js";
import { setCustomDns } from "../namecheap/set-dns.js";
import { CloudflareClient } from "../cloudflare/client.js";
import { CloudflareProvisioningService } from "../cloudflare/service.js";
import { deployStaticToPages } from "../pages/deploy-static.js";

function mustGet(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function defaultProjectName(domain: string): string {
  return domain.replace(/\./g, "-");
}

function defaultHtml(domain: string): string {
  const nowIso = new Date().toISOString();

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI Site Agent • ${domain}</title>
    <style>
      body { font-family: Inter, system-ui, sans-serif; margin: 0; background: #0b1220; color: #e8eefc; }
      main { max-width: 720px; margin: 56px auto; padding: 0 20px; }
      .card { background: #111a2e; border: 1px solid #2a3655; border-radius: 14px; padding: 24px; }
      code { color: #93c5fd; }
    </style>
  </head>
  <body>
    <main>
      <div class="card">
        <h1>AI Site Agent pipeline test</h1>
        <p>Domain: <code>${domain}</code></p>
        <p>Deployed at: <code>${nowIso}</code></p>
      </div>
    </main>
  </body>
</html>`;
}

type RunPipelineOptions = {
  domain?: string;
  project?: string;
  branch: string;
  htmlFile?: string;
  buyDomain: boolean;
  namecheapProd: boolean;
  includeWww: boolean;
  keepTemp: boolean;
};

async function runPipeline(options: RunPipelineOptions) {
  const domain = options.domain ?? `smoketest-${Date.now()}.com`;
  const projectName = options.project ?? defaultProjectName(domain);
  const branch = options.branch;
  const namecheapSandbox = !options.namecheapProd;

  const cloudflareClient = new CloudflareClient({
    apiToken: mustGet("CLOUDFLARE_API_TOKEN"),
    accountId: mustGet("CLOUDFLARE_ACCOUNT_ID"),
  });
  const cloudflareService = new CloudflareProvisioningService(cloudflareClient);

  const summary: Record<string, unknown> = {
    domain,
    projectName,
    branch,
    mode: {
      buyDomain: options.buyDomain,
      namecheapSandbox,
      includeWww: options.includeWww,
    },
    steps: [] as Array<Record<string, unknown>>,
  };

  const steps = summary.steps as Array<Record<string, unknown>>;

  if (options.buyDomain) {
    const buy = await buyDomain({
      domain,
      years: 1,
      sandbox: namecheapSandbox,
    });

    steps.push({
      step: "namecheap.buyDomain",
      ok: buy.ok,
      registered: buy.registered,
      chargedAmount: buy.chargedAmount,
      errors: buy.errors,
    });

    if (!buy.ok || !buy.registered) {
      throw new Error(`Namecheap domain registration failed for ${domain}`);
    }
  } else {
    steps.push({
      step: "namecheap.buyDomain",
      skipped: true,
      reason: "--no-buy-domain set",
    });
  }

  const ensuredProject = await cloudflareClient.ensurePagesProject({
    name: projectName,
    productionBranch: branch,
  });

  steps.push({
    step: "cloudflare.ensurePagesProject",
    ok: true,
    created: ensuredProject.created,
    project: {
      id: ensuredProject.project.id,
      name: ensuredProject.project.name,
      subdomain: ensuredProject.project.subdomain,
      productionBranch: ensuredProject.project.production_branch,
    },
  });

  const tmpRoot = await mkdtemp(path.join(tmpdir(), "ai-site-agent-"));

  try {
    const html = options.htmlFile
      ? await readFile(path.resolve(options.htmlFile), "utf8")
      : defaultHtml(domain);

    await writeFile(path.join(tmpRoot, "index.html"), html, "utf8");

    const deploy = await deployStaticToPages({
      directory: tmpRoot,
      projectName,
      branch,
    });

    steps.push({
      step: "cloudflare.pagesDeploy",
      ok: true,
      deploymentUrl: deploy.deploymentUrl,
    });

    const onboarding = await cloudflareService.onboardDomainToPages({
      domain,
      projectName,
      productionBranch: branch,
      includeWww: options.includeWww,
      triggerDeployment: false,
    });

    steps.push({
      step: "cloudflare.onboardDomainToPages",
      ok: true,
      zone: onboarding.zone,
      pagesDomains: onboarding.pagesDomains,
      dnsRecords: onboarding.dnsRecords,
      notes: onboarding.notes,
    });

    const setDns = await setCustomDns({
      domain,
      nameservers: onboarding.zone.value.name_servers,
      sandbox: namecheapSandbox,
    });

    steps.push({
      step: "namecheap.setCustomDns",
      ok: setDns.ok,
      updated: setDns.updated,
      sandbox: setDns.sandbox,
      errors: setDns.errors,
      nameservers: onboarding.zone.value.name_servers,
    });

    if (!setDns.ok || !setDns.updated) {
      throw new Error(`Failed to set Namecheap nameservers for ${domain}`);
    }

    summary.result = {
      pagesDeploymentUrl: deploy.deploymentUrl,
      cloudflareZoneStatus: onboarding.zone.value.status,
      nameServers: onboarding.zone.value.name_servers,
      pagesDomainApexStatus: onboarding.pagesDomains.apex.domain.status,
      pagesDomainWwwStatus: onboarding.pagesDomains.www?.domain.status,
    };

    return summary;
  } finally {
    if (!options.keepTemp) {
      await rm(tmpRoot, { recursive: true, force: true });
    } else {
      steps.push({
        step: "tempDir",
        kept: true,
        path: tmpRoot,
      });
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const program = new Command()
    .name("pipeline-run")
    .description(
      "End-to-end smoke pipeline: register domain -> deploy Pages -> onboard Cloudflare -> set Namecheap nameservers",
    )
    .option("--domain <domain>", "Domain to use (default: autogenerated smoketest-<timestamp>.com)")
    .option("--project <name>", "Pages project name (default: domain with dots replaced by dashes)")
    .option("--branch <name>", "Pages branch", "main")
    .option("--html-file <path>", "Path to an HTML file used as index.html")
    .option("--no-buy-domain", "Skip Namecheap registration step")
    .option("--namecheap-prod", "Use Namecheap production API")
    .option("--no-www", "Do not configure www domain on Pages/Cloudflare")
    .option("--keep-temp", "Keep temporary build directory")
    .action(async (opts) => {
      const result = await runPipeline({
        domain: opts.domain,
        project: opts.project,
        branch: opts.branch,
        htmlFile: opts.htmlFile,
        buyDomain: opts.buyDomain,
        namecheapProd: opts.namecheapProd,
        includeWww: opts.www,
        keepTemp: opts.keepTemp,
      });

      console.log(JSON.stringify(result, null, 2));
    });

  program.parseAsync().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
