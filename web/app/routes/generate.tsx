import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Container } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, XCircle, ExternalLink, ArrowLeft, Sparkles } from "lucide-react";
import type { Route } from "./+types/generate";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "http://77.42.88.70").replace(/\/$/, "");
const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 10 * 60 * 1000;

type Phase = "idle" | "planning" | "submitting" | "polling" | "completed" | "failed";

type AgentPlanResponse = {
  intent?: {
    businessIdea?: string;
  };
  selectedDomain?: string | null;
  candidates?: Array<{
    domain: string;
    available: boolean;
  }>;
  testMode?: {
    enabled: boolean;
  };
  provisionPayloadPreview?: {
    domain: string;
    prompt: string;
    projectName: string;
    includeWww: boolean;
    skipDomainPurchase: boolean;
  } | null;
};

type ProvisionAcceptedResponse = {
  jobId: string;
  poll?: string;
};

type JobStep = {
  name: string;
  status: "done" | "failed" | "skipped";
  detail?: string;
};

type JobResponse = {
  status: "processing" | "completed" | "failed";
  error?: string;
  steps?: JobStep[];
  result?: {
    deploymentUrl?: string;
    pagesUrl?: string;
  };
};

type ProvisionPayload = {
  domain: string;
  prompt: string;
  projectName: string;
  includeWww: boolean;
  skipDomainPurchase: boolean;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function toProjectName(domain: string) {
  return domain
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "")
    .replace(/\./g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 58);
}

function buildProvisionPayload(plan: AgentPlanResponse, prompt: string): ProvisionPayload {
  const preview = plan.provisionPayloadPreview;

  if (preview?.domain) {
    return {
      domain: preview.domain,
      prompt,
      projectName: preview.projectName || toProjectName(preview.domain),
      includeWww: preview.includeWww ?? true,
      skipDomainPurchase: preview.skipDomainPurchase ?? Boolean(plan.testMode?.enabled),
    };
  }

  const fallbackDomain =
    plan.selectedDomain ??
    plan.candidates?.find((candidate) => candidate.available)?.domain ??
    plan.candidates?.[0]?.domain;

  if (!fallbackDomain) {
    throw new Error("Could not pick a domain for generation.");
  }

  return {
    domain: fallbackDomain,
    prompt: plan.intent?.businessIdea?.trim() || prompt,
    projectName: toProjectName(fallbackDomain),
    includeWww: true,
    skipDomainPurchase: Boolean(plan.testMode?.enabled),
  };
}

function toPollUrl(baseUrl: string, poll?: string, jobId?: string) {
  const fallbackPath = jobId ? `/jobs/${jobId}` : "/jobs";
  const value = poll || fallbackPath;

  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `${baseUrl}${value}`;
  return `${baseUrl}/${value}`;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function meta(_: Route.MetaArgs) {
  return [
    { title: "Generating website | Domain Monster" },
    {
      name: "description",
      content: "Live website generation status and preview.",
    },
  ];
}

export default function GenerateRoute() {
  const [searchParams] = useSearchParams();
  const prompt = useMemo(() => (searchParams.get("prompt") ?? "").trim(), [searchParams]);

  const [phase, setPhase] = useState<Phase>(prompt ? "planning" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [domain, setDomain] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [job, setJob] = useState<JobResponse | null>(null);
  const [runVersion, setRunVersion] = useState(0);

  const runRef = useRef(0);

  useEffect(() => {
    if (!prompt) {
      setPhase("idle");
      setError(null);
      setJobId(null);
      setDomain(null);
      setPreviewUrl(null);
      setJob(null);
      return;
    }

    const runId = runRef.current + 1;
    runRef.current = runId;
    let active = true;

    const run = async () => {
      setPhase("planning");
      setError(null);
      setJobId(null);
      setDomain(null);
      setPreviewUrl(null);
      setJob(null);

      try {
        const planRes = await fetch(`${API_BASE}/agent/plan`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: prompt, topK: 5 }),
        });
        const planBody = await parseJsonSafe<AgentPlanResponse & { message?: string; error?: string }>(planRes);

        if (!planRes.ok || !planBody) {
          throw new Error(
            planBody?.message ||
              planBody?.error ||
              `Planning failed (${planRes.status}).`,
          );
        }

        const payload = buildProvisionPayload(planBody, prompt);
        setDomain(payload.domain);

        if (!active || runRef.current !== runId) return;

        setPhase("submitting");

        const provisionRes = await fetch(`${API_BASE}/provision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const provisionBody = await parseJsonSafe<
          ProvisionAcceptedResponse & {
            message?: string;
            error?: string;
            hint?: string;
            quote?: { totalUsd?: number };
          }
        >(provisionRes);

        if (provisionRes.status === 402) {
          const quoted = provisionBody?.quote?.totalUsd;
          const quotedText =
            typeof quoted === "number" ? ` (quoted: $${quoted.toFixed(2)} USDC)` : "";
          throw new Error(
            `${provisionBody?.hint || "Payment required before generation can start."}${quotedText}`,
          );
        }

        if (!provisionRes.ok || !provisionBody?.jobId) {
          throw new Error(
            provisionBody?.message ||
              provisionBody?.error ||
              `Provision request failed (${provisionRes.status}).`,
          );
        }

        if (!active || runRef.current !== runId) return;

        setJobId(provisionBody.jobId);
        setPhase("polling");

        const pollUrl = toPollUrl(API_BASE, provisionBody.poll, provisionBody.jobId);
        const deadline = Date.now() + POLL_TIMEOUT_MS;

        while (Date.now() < deadline) {
          await sleep(POLL_INTERVAL_MS);
          if (!active || runRef.current !== runId) return;

          const pollRes = await fetch(pollUrl);
          const pollBody = await parseJsonSafe<JobResponse & { message?: string; error?: string }>(pollRes);

          if (!pollRes.ok || !pollBody) {
            throw new Error(
              pollBody?.message || pollBody?.error || `Failed to fetch job status (${pollRes.status}).`,
            );
          }

          setJob(pollBody);

          if (pollBody.status === "completed") {
            const resolvedPreviewUrl =
              pollBody.result?.deploymentUrl || pollBody.result?.pagesUrl || null;
            setPreviewUrl(resolvedPreviewUrl);
            setPhase("completed");
            return;
          }

          if (pollBody.status === "failed") {
            throw new Error(pollBody.error || "Generation failed.");
          }
        }

        throw new Error("Timed out while waiting for generation to complete.");
      } catch (err: unknown) {
        if (!active || runRef.current !== runId) return;
        const message = err instanceof Error ? err.message : "Generation failed.";
        setError(message);
        setPhase("failed");
      }
    };

    run();

    return () => {
      active = false;
    };
  }, [prompt, runVersion]);

  const isRunning = phase === "planning" || phase === "submitting" || phase === "polling";

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <Container className="max-w-[1200px] flex h-16 items-center justify-between px-4 md:px-8">
          <Link
            to="/"
            className="text-sm font-medium hover:text-primary transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="size-4" />
            Domain Monster
          </Link>
          <Badge variant="outline" className="text-xs">
            Live generation demo
          </Badge>
        </Container>
      </header>

      <main className="pt-28 pb-20 px-4">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                Generating your website
              </CardTitle>
              <CardDescription>
                {prompt
                  ? `Prompt: “${prompt}”`
                  : "No prompt provided. Go back and submit from the home form."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Badge variant={phase === "completed" ? "default" : "outline"}>
                  {phase === "idle" && "Waiting for prompt"}
                  {phase === "planning" && "Planning domain"}
                  {phase === "submitting" && "Starting generation"}
                  {phase === "polling" && "Generating website"}
                  {phase === "completed" && "Generated"}
                  {phase === "failed" && "Failed"}
                </Badge>

                {domain && (
                  <span className="text-muted-foreground">
                    Domain: <span className="font-medium text-foreground">{domain}</span>
                  </span>
                )}

                {jobId && (
                  <span className="text-muted-foreground">
                    Job ID: <span className="font-mono text-xs text-foreground">{jobId}</span>
                  </span>
                )}
              </div>

              {isRunning && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Working... this can take a few minutes.
                </div>
              )}

              {job?.steps && job.steps.length > 0 && (
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                    Job steps
                  </p>
                  <div className="space-y-2 text-sm">
                    {job.steps.map((step, index) => (
                      <div key={`${step.name}-${index}`} className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{step.name.replace(/_/g, " ")}</p>
                          {step.detail ? (
                            <p className="text-xs text-muted-foreground mt-0.5">{step.detail}</p>
                          ) : null}
                        </div>
                        <Badge variant="outline" className="capitalize">
                          {step.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {phase === "failed" && error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-start gap-2">
                  <XCircle className="size-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {phase === "failed" && prompt && (
                  <Button onClick={() => setRunVersion((value) => value + 1)}>Retry</Button>
                )}
                <Button variant="outline" asChild>
                  <Link to="/">Back to home</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {phase === "completed" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="size-5" />
                  Website preview
                </CardTitle>
                <CardDescription>
                  Your site is ready. Preview is embedded below.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {previewUrl ? (
                  <>
                    <div className="overflow-hidden rounded-lg border border-border bg-background">
                      <iframe
                        title="Generated website preview"
                        src={previewUrl}
                        className="h-[650px] w-full"
                        loading="lazy"
                      />
                    </div>
                    <Button asChild>
                      <a href={previewUrl} target="_blank" rel="noreferrer">
                        <ExternalLink className="size-4" />
                        Open preview in new tab
                      </a>
                    </Button>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Generation completed, but no preview URL was returned by the backend.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
