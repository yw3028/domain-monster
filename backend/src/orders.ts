import { v4 as uuidv4 } from "uuid";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { ProvisionQuote } from "./fees.js";

export type OrderStatus =
  | "pending_payment"
  | "provisioning"
  | "completed"
  | "failed"
  | "expired";

export type OrderInput = {
  domain: string;
  projectName?: string;
  files?: Record<string, string>;
  prompt?: string;
  branch?: string;
  includeWww?: boolean;
  skipDomainPurchase?: boolean;
};

export type Order = {
  id: string;
  status: OrderStatus;
  input: OrderInput;
  quote: ProvisionQuote;
  payTo: string;
  network: string;
  chainId: number;
  jobId?: string;
  /** Immediate .pages.dev URL, populated on completion. */
  pagesUrl?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
};

const DATA_DIR = process.env.ORDERS_DIR || "./data";
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

class OrderStore {
  private orders = new Map<string, Order>();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = readFileSync(ORDERS_FILE, "utf-8");
      const entries: Order[] = JSON.parse(raw);
      for (const order of entries) {
        this.orders.set(order.id, order);
      }
    } catch {
      // File doesn't exist yet or is invalid — start empty
    }
  }

  private save(): void {
    mkdirSync(DATA_DIR, { recursive: true });
    const entries = Array.from(this.orders.values());
    writeFileSync(ORDERS_FILE, JSON.stringify(entries, null, 2));
  }

  create(params: {
    input: OrderInput;
    quote: ProvisionQuote;
    payTo: string;
    network: string;
    chainId: number;
    ttlSeconds: number;
  }): Order {
    const now = new Date();
    const order: Order = {
      id: uuidv4(),
      status: "pending_payment",
      input: params.input,
      quote: params.quote,
      payTo: params.payTo,
      network: params.network,
      chainId: params.chainId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + params.ttlSeconds * 1000).toISOString(),
    };
    this.orders.set(order.id, order);
    this.save();
    return order;
  }

  get(id: string): Order | undefined {
    const order = this.orders.get(id);
    if (!order) return undefined;

    if (
      order.status === "pending_payment" &&
      new Date(order.expiresAt) < new Date()
    ) {
      order.status = "expired";
      order.updatedAt = new Date().toISOString();
      this.save();
    }
    return order;
  }

  setProvisioning(id: string, jobId: string): void {
    const order = this.orders.get(id);
    if (!order) return;
    order.status = "provisioning";
    order.jobId = jobId;
    order.updatedAt = new Date().toISOString();
    this.save();
  }

  setCompleted(id: string, opts?: { pagesUrl?: string }): void {
    const order = this.orders.get(id);
    if (!order) return;
    order.status = "completed";
    if (opts?.pagesUrl) order.pagesUrl = opts.pagesUrl;
    order.updatedAt = new Date().toISOString();
    this.save();
  }

  setFailed(id: string, error: string): void {
    const order = this.orders.get(id);
    if (!order) return;
    order.status = "failed";
    order.error = error;
    order.updatedAt = new Date().toISOString();
    this.save();
  }
}

export const orderStore = new OrderStore();
