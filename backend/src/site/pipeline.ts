import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { CloudflareClient } from "../cloudflare/client.js";
import { CloudflareProvisioningService } from "../cloudflare/service.js";
import { deployStaticToPages } from "../pages/deploy-static.js";

const execFileAsync = promisify(execFile);

type CommandResult = {
  stdout: string;
  stderr: string;
};

export type GenerateStaticSiteInput = {
  jobId: string;
  prompt: string;
  projectName: string;
  domain?: string;
  branch?: string;
  includeWww?: boolean;
  storageRoot: string;
  codexModel?: string;
  frontendDesignSkillPath?: string;
  cloudflareApiToken: string;
  cloudflareAccountId: string;
};

export type GenerateStaticSiteResult = {
  jobId: string;
  sourceDir: string;
  projectName: string;
  branch: string;
  deploymentUrl?: string;
  domain?: string;
  cloudflare?: {
    steps: string[];
    notes: string[];
    zoneStatus: string;
    nameservers: string[];
    apexStatus: string;
    wwwStatus?: string;
  };
  logs: {
    codex: string;
    pagesDeploy: string;
  };
};

function sanitizeProjectName(raw: string): string {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!normalized) {
    throw new Error("projectName is empty after normalization");
  }

  return normalized.slice(0, 58);
}

async function runCommand(
  file: string,
  args: string[],
  cwd: string,
  stage: string,
): Promise<CommandResult> {
  try {
    const { stdout, stderr } = await execFileAsync(file, args, {
      cwd,
      env: process.env,
      maxBuffer: 20 * 1024 * 1024,
    });

    return { stdout, stderr };
  } catch (error) {
    if (error && typeof error === "object" && "stdout" in error && "stderr" in error) {
      const withIo = error as { message?: string; stdout?: string; stderr?: string };
      const details = [withIo.message, withIo.stdout, withIo.stderr]
        .filter(Boolean)
        .join("\n");
      throw new Error(`${stage} failed:\n${details}`);
    }

    throw new Error(`${stage} failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function readFrontendDesignSkill(
  skillPath: string | undefined,
): Promise<string | undefined> {
  const resolved = path.resolve(skillPath ?? "./skills/frontend-design/SKILL.md");

  try {
    const content = await readFile(resolved, "utf8");
    return content.trim();
  } catch {
    return undefined;
  }
}

function buildCodexPrompt(userPrompt: string, frontendDesignSkill?: string): string {
  const lines = [
    "Create a static website in the current directory.",
    "",
    "HARD CONSTRAINTS — violating any of these is a failure:",
    "- Output ONLY plain HTML, CSS, and vanilla JavaScript files.",
    "- Do NOT create a package.json, node_modules, or any npm/Node.js artifacts.",
    "- Do NOT use any build tools (Vite, Webpack, Parcel, esbuild, Rollup, etc.).",
    "- Do NOT use any frameworks (React, Vue, Svelte, Angular, Next.js, etc.).",
    "- Do NOT use TypeScript. Plain JavaScript only.",
    "- Every file must be serveable as-is by a static file server with no compile step.",
    "- The root must contain an index.html file.",
    "- Use CDN-hosted libraries when needed (Google Fonts, unpkg, cdnjs, etc.).",
    "",
    "Keep the file structure simple:",
    "  index.html       (required entry point)",
    "  styles.css       (if separating styles)",
    "  script.js        (if separating scripts)",
    "  assets/          (images, icons, etc.)",
    "",
    "A single index.html with inline <style> and <script> is fine for simple sites.",
    "Use modern, responsive design.",
    "Do not ask follow-up questions; infer reasonable defaults.",
  ];

  if (frontendDesignSkill) {
    lines.push(
      "",
      "Apply this frontend design skill guidance while implementing the site:",
      "<frontend_design_skill>",
      frontendDesignSkill,
      "</frontend_design_skill>",
    );
  }

  lines.push("", "Website brief:", userPrompt.trim());

  return lines.join("\n");
}

export async function generateAndDeployStaticSite(
  input: GenerateStaticSiteInput,
): Promise<GenerateStaticSiteResult> {
  const branch = input.branch ?? "main";
  const includeWww = input.includeWww !== false;
  const projectName = sanitizeProjectName(input.projectName);

  const jobRoot = path.resolve(input.storageRoot, input.jobId);
  const sourceDir = path.join(jobRoot, "source");
  const logsDir = path.join(jobRoot, "logs");

  await mkdir(sourceDir, { recursive: true });
  await mkdir(logsDir, { recursive: true });

  const frontendDesignSkill = await readFrontendDesignSkill(
    input.frontendDesignSkillPath,
  );
  const codexInstruction = buildCodexPrompt(input.prompt, frontendDesignSkill);

  // ── 1. Run Codex to generate static files ───────────────────────

  const codexArgs = [
    "-y",
    "@openai/codex",
    "exec",
    "--full-auto",
    "--sandbox",
    "workspace-write",
    "--skip-git-repo-check",
    "--cd",
    sourceDir,
  ];

  if (input.codexModel) {
    codexArgs.push("--model", input.codexModel);
  }

  const codex = await runCommand(
    "npx",
    [...codexArgs, codexInstruction],
    sourceDir,
    "codex generation",
  );
  await writeFile(path.join(logsDir, "01-codex.log"), `${codex.stdout}\n${codex.stderr}`, "utf8");

  // ── 2. Validate output ──────────────────────────────────────────

  const indexPath = path.join(sourceDir, "index.html");
  try {
    const indexStat = await stat(indexPath);
    if (!indexStat.isFile()) {
      throw new Error("index.html exists but is not a file");
    }
  } catch (err) {
    if (err instanceof Error && "code" in err && (err as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error("Codex did not produce an index.html in the output directory");
    }
    throw err;
  }

  // ── 3. Deploy source directory directly to Cloudflare Pages ─────

  const cloudflareClient = new CloudflareClient({
    apiToken: input.cloudflareApiToken,
    accountId: input.cloudflareAccountId,
  });
  await cloudflareClient.ensurePagesProject({
    name: projectName,
    productionBranch: branch,
  });

  const pagesDeploy = await deployStaticToPages({
    directory: sourceDir,
    projectName,
    branch,
    cwd: sourceDir,
  });
  await writeFile(
    path.join(logsDir, "02-pages-deploy.log"),
    `${pagesDeploy.stdout}\n${pagesDeploy.stderr}`,
    "utf8",
  );

  // ── 4. Domain setup (optional) ──────────────────────────────────

  let cloudflareResult: GenerateStaticSiteResult["cloudflare"];

  if (input.domain) {
    const cloudflareService = new CloudflareProvisioningService(cloudflareClient);
    const onboarding = await cloudflareService.onboardDomainToPages({
      domain: input.domain,
      projectName,
      productionBranch: branch,
      includeWww,
      triggerDeployment: false,
    });

    cloudflareResult = {
      steps: onboarding.steps,
      notes: onboarding.notes,
      zoneStatus: onboarding.zone.value.status,
      nameservers: onboarding.zone.value.name_servers,
      apexStatus: onboarding.pagesDomains.apex.domain.status ?? "unknown",
      wwwStatus: onboarding.pagesDomains.www?.domain.status,
    };
  }

  const result: GenerateStaticSiteResult = {
    jobId: input.jobId,
    sourceDir,
    projectName,
    branch,
    deploymentUrl: pagesDeploy.deploymentUrl,
    domain: input.domain,
    cloudflare: cloudflareResult,
    logs: {
      codex: path.join(logsDir, "01-codex.log"),
      pagesDeploy: path.join(logsDir, "02-pages-deploy.log"),
    },
  };

  await writeFile(path.join(jobRoot, "result.json"), JSON.stringify(result, null, 2), "utf8");

  return result;
}
