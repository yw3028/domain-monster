import "dotenv/config";
import { Command } from "commander";
import { generateAndDeployStaticSite } from "./pipeline.js";

function mustGet(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

async function run() {
  const program = new Command()
    .name("site-smoke-test")
    .description("Smoke test prompt -> Codex -> build -> Cloudflare Pages deployment")
    .requiredOption("--project <name>", "Cloudflare Pages project name")
    .option("--prompt <text>", "Landing page brief", "Landing page for an AI-native service that registers domains, generates websites from prompts, configures DNS/SSL, and deploys to Cloudflare Pages.")
    .option("--branch <name>", "Pages branch", "main")
    .option("--storage-root <path>", "Artifact storage root", process.env.SITE_JOBS_ROOT || "./data/site-jobs")
    .option("--skill-path <path>", "Frontend skill file path", process.env.FRONTEND_DESIGN_SKILL_PATH || "./skills/frontend-design/SKILL.md")
    .option("--model <name>", "Codex model override", process.env.CODEX_MODEL)
    .action(async (opts) => {
      const jobId = `smoke-${Date.now()}`;

      const result = await generateAndDeployStaticSite({
        jobId,
        prompt: opts.prompt,
        projectName: opts.project,
        branch: opts.branch,
        storageRoot: opts.storageRoot,
        codexModel: opts.model,
        frontendDesignSkillPath: opts.skillPath,
        cloudflareApiToken: mustGet("CLOUDFLARE_API_TOKEN"),
        cloudflareAccountId: mustGet("CLOUDFLARE_ACCOUNT_ID"),
      });

      console.log(JSON.stringify(result, null, 2));
    });

  await program.parseAsync();
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
