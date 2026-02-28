import "dotenv/config";
import { Command } from "commander";
import { CloudflareClient } from "./client.js";
import { CloudflareProvisioningService } from "./service.js";

function mustGet(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

const program = new Command();

program
  .requiredOption("--domain <domain>", "Registered domain to onboard")
  .option("--project <name>", "Cloudflare Pages project name")
  .option("--branch <branch>", "Pages production branch", "main")
  .option("--no-www", "Do not configure www subdomain")
  .option("--trigger-deployment", "Trigger a Pages deployment after setup", false)
  .parse(process.argv);

const options = program.opts<{
  domain: string;
  project?: string;
  branch: string;
  www: boolean;
  triggerDeployment: boolean;
}>();

async function main() {
  const client = new CloudflareClient({
    apiToken: mustGet("CLOUDFLARE_API_TOKEN"),
    accountId: mustGet("CLOUDFLARE_ACCOUNT_ID"),
  });
  const service = new CloudflareProvisioningService(client);

  const result = await service.onboardDomainToPages({
    domain: options.domain,
    projectName: options.project,
    productionBranch: options.branch,
    includeWww: options.www,
    triggerDeployment: options.triggerDeployment,
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
