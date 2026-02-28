import "dotenv/config";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Command } from "commander";

const execFileAsync = promisify(execFile);

export type DeployStaticToPagesOptions = {
  directory: string;
  projectName: string;
  branch?: string;
  cwd?: string;
};

export type DeployStaticToPagesResult = {
  deploymentUrl?: string;
  stdout: string;
  stderr: string;
};

const PAGES_URL_REGEX = /https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev/gi;

export async function deployStaticToPages(
  options: DeployStaticToPagesOptions,
): Promise<DeployStaticToPagesResult> {
  const branch = options.branch ?? "main";

  const args = [
    "--yes",
    "wrangler",
    "pages",
    "deploy",
    options.directory,
    "--project-name",
    options.projectName,
    "--branch",
    branch,
    "--commit-dirty=true",
  ];

  try {
    const { stdout, stderr } = await execFileAsync("npx", args, {
      cwd: options.cwd,
      env: process.env,
      maxBuffer: 10 * 1024 * 1024,
    });

    const combined = `${stdout}\n${stderr}`;
    const matches = [...combined.matchAll(PAGES_URL_REGEX)];
    const deploymentUrl = matches.length
      ? matches[matches.length - 1]?.[0]
      : undefined;

    return {
      deploymentUrl,
      stdout,
      stderr,
    };
  } catch (error) {
    if (error && typeof error === "object" && "stdout" in error && "stderr" in error) {
      const withIo = error as { stdout?: string; stderr?: string; message?: string };
      const details = [withIo.message, withIo.stdout, withIo.stderr]
        .filter(Boolean)
        .join("\n");
      throw new Error(`Wrangler pages deploy failed:\n${details}`);
    }

    throw error;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const program = new Command()
    .name("deploy-static")
    .description("Deploy a static directory to an existing Cloudflare Pages project")
    .requiredOption("--project <name>", "Pages project name")
    .requiredOption("--dir <path>", "Directory containing static files")
    .option("--branch <name>", "Deployment branch", "main")
    .action(async (opts: { project: string; dir: string; branch: string }) => {
      const result = await deployStaticToPages({
        directory: opts.dir,
        projectName: opts.project,
        branch: opts.branch,
      });

      console.log(
        JSON.stringify(
          {
            ok: true,
            deploymentUrl: result.deploymentUrl,
          },
          null,
          2,
        ),
      );
    });

  program.parseAsync().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
