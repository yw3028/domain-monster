import { v4 as uuidv4 } from "uuid";

export type JobStatus = "processing" | "completed" | "failed";

export type JobStep = {
  name: string;
  status: "done" | "failed" | "skipped";
  detail?: string;
  at: string;
};

export type Job = {
  id: string;
  type: "provision";
  status: JobStatus;
  steps: JobStep[];
  input: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: string;
  createdAt: string;
  updatedAt: string;
};

// TODO: replace with Redis for persistence across restarts
class JobStore {
  private jobs = new Map<string, Job>();

  create(type: Job["type"], input: Record<string, unknown>): Job {
    const now = new Date().toISOString();
    const job: Job = {
      id: uuidv4(),
      type,
      status: "processing",
      steps: [],
      input,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(job.id, job);
    return job;
  }

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  addStep(id: string, step: Omit<JobStep, "at">): void {
    const job = this.jobs.get(id);
    if (!job) return;
    job.steps.push({ ...step, at: new Date().toISOString() });
    job.updatedAt = new Date().toISOString();
  }

  complete(id: string, result: Record<string, unknown>): void {
    const job = this.jobs.get(id);
    if (!job) return;
    job.status = "completed";
    job.result = result;
    job.updatedAt = new Date().toISOString();
  }

  fail(id: string, error: string): void {
    const job = this.jobs.get(id);
    if (!job) return;
    job.status = "failed";
    job.error = error;
    job.updatedAt = new Date().toISOString();
  }
}

export const jobStore = new JobStore();
