import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useWalletClient,
  useSwitchChain,
} from "wagmi";
import { injected, coinbaseWallet } from "wagmi/connectors";
import { wagmiConfig } from "@/lib/wagmi";
import { createX402Fetch } from "@/lib/x402-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Container } from "@/components/landing/container";
import {
  Globe,
  Wallet,
  Check,
  AlertCircle,
  Loader2,
  ArrowLeft,
  FileCode,
  Sparkles,
  Server,
  ExternalLink,
  Clock,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://77.42.88.70";

const queryClient = new QueryClient();

type OrderQuote = {
  registrarCostUsd: number;
  commissionRate: number;
  commissionUsd: number;
  deployFeeUsd: number;
  generateFeeUsd: number;
  totalUsd: number;
};

type Order = {
  id: string;
  status: string;
  input: {
    domain: string;
    projectName?: string;
    prompt?: string;
    branch?: string;
    includeWww?: boolean;
    skipDomainPurchase?: boolean;
    files?: Record<string, string>;
  };
  quote: OrderQuote;
  payTo: string;
  network: string;
  chainId: number;
  provisionUrl: string;
  jobId?: string;
  pagesUrl?: string;
  error?: string;
  createdAt: string;
  expiresAt: string;
};

export function meta() {
  return [
    { title: "Pay | Domain Monster" },
    {
      name: "description",
      content: "Complete your Domain Monster order with crypto.",
    },
  ];
}

export default function PayPage() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <PayContent />
      </QueryClientProvider>
    </WagmiProvider>
  );
}

function PayContent() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE}/orders/${id}`);
      if (!res.ok) {
        setFetchError(res.status === 404 ? "Order not found." : "Failed to load order.");
        return;
      }
      setOrder(await res.json());
    } catch {
      setFetchError("Could not reach the server.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!order || order.status === "pending_payment") return;
    const interval = setInterval(fetchOrder, 4000);
    return () => clearInterval(interval);
  }, [order?.status, fetchOrder]);

  if (loading) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center gap-4 py-32">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">Loading order...</p>
        </div>
      </Shell>
    );
  }

  if (fetchError || !order) {
    return (
      <Shell>
        <ErrorState message={fetchError ?? "Order not found."} />
      </Shell>
    );
  }

  if (order.status === "expired") {
    return (
      <Shell>
        <ErrorState message="This order has expired. Please ask your agent to create a new one." />
      </Shell>
    );
  }

  if (order.status === "completed") {
    return (
      <Shell>
        <SuccessState order={order} />
      </Shell>
    );
  }

  if (order.status === "provisioning") {
    return (
      <Shell>
        <ProvisioningState order={order} />
      </Shell>
    );
  }

  if (order.status === "failed") {
    return (
      <Shell>
        <ErrorState message={order.error ?? "Order failed."} />
      </Shell>
    );
  }

  return (
    <Shell>
      <PaymentView order={order} onPaid={fetchOrder} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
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
            x402 Payment
          </Badge>
        </Container>
      </header>
      <main className="pt-28 pb-20 px-4">
        <div className="max-w-lg mx-auto">{children}</div>
      </main>
    </div>
  );
}

function PaymentView({ order, onPaid }: { order: Order; onPaid: () => void }) {
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: walletClient } = useWalletClient();
  const { switchChain } = useSwitchChain();

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const wrongChain = isConnected && walletChainId !== order.chainId;
  const q = order.quote;

  const handlePay = async () => {
    if (!walletClient) return;
    setPaying(true);
    setPayError(null);
    try {
      const fetchWithPayment = createX402Fetch(walletClient, order.network as `${string}:${string}`);
      const res = await fetchWithPayment(order.provisionUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order.input, orderId: order.id }),
      });
      if (res.ok || res.status === 202) {
        onPaid();
      } else {
        const body = await res.json().catch(() => null);
        setPayError(body?.message ?? body?.error ?? `Payment failed (${res.status})`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Payment failed";
      if (msg.includes("User rejected") || msg.includes("denied")) {
        setPayError("Transaction cancelled.");
      } else {
        setPayError(msg);
      }
    } finally {
      setPaying(false);
    }
  };

  const expiresIn = Math.max(
    0,
    Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 60_000),
  );

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <Globe className="size-7 text-primary" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {order.input.domain}
        </h1>
        <p className="text-sm text-muted-foreground">
          Review your order and pay with USDC
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order Summary</CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <Clock className="size-3.5" />
            Expires in {expiresIn} min
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <LineItem
              icon={<Globe className="size-4" />}
              label="Domain registration"
              sublabel={order.input.domain}
              amount={q.registrarCostUsd}
            />
            {q.commissionUsd > 0 && (
              <LineItem
                icon={<Server className="size-4" />}
                label="Platform fee"
                sublabel={`${(q.commissionRate * 100).toFixed(0)}% commission`}
                amount={q.commissionUsd}
              />
            )}
            {q.deployFeeUsd > 0 && (
              <LineItem
                icon={<FileCode className="size-4" />}
                label="Static site deployment"
                amount={q.deployFeeUsd}
              />
            )}
            {q.generateFeeUsd > 0 && (
              <LineItem
                icon={<Sparkles className="size-4" />}
                label="AI site generation"
                sublabel={
                  order.input.prompt
                    ? `"${order.input.prompt.slice(0, 60)}${order.input.prompt.length > 60 ? "..." : ""}"`
                    : undefined
                }
                amount={q.generateFeeUsd}
              />
            )}
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Total</span>
            <span className="text-lg font-bold">
              ${q.totalUsd.toFixed(2)}{" "}
              <span className="text-xs font-normal text-muted-foreground">USDC</span>
            </span>
          </div>

          {order.input.skipDomainPurchase && (
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
              Domain purchase skipped — using an existing domain.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex-col gap-3">
          {!isConnected ? (
            <div className="w-full space-y-2">
              <Button
                className="w-full"
                onClick={() => connect({ connector: injected() })}
              >
                <Wallet className="size-4" />
                Connect Wallet
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  connect({ connector: coinbaseWallet({ appName: "Domain Monster" }) })
                }
              >
                Coinbase Wallet
              </Button>
            </div>
          ) : wrongChain ? (
            <Button
              className="w-full"
              variant="destructive"
              onClick={() => switchChain({ chainId: order.chainId })}
            >
              <AlertCircle className="size-4" />
              Switch to {order.chainId === 84532 ? "Base Sepolia" : "Base"}
            </Button>
          ) : (
            <div className="w-full space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono">
                  {address?.slice(0, 6)}...{address?.slice(-4)}
                </span>
                <button
                  onClick={() => disconnect()}
                  className="underline hover:text-foreground transition-colors"
                >
                  Disconnect
                </button>
              </div>
              <Button
                className="w-full text-base h-12"
                onClick={handlePay}
                disabled={paying}
              >
                {paying ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Signing...
                  </>
                ) : (
                  <>Pay ${q.totalUsd.toFixed(2)} USDC</>
                )}
              </Button>
            </div>
          )}

          {payError && (
            <div className="w-full rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {payError}
            </div>
          )}
        </CardFooter>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        Payment is settled via{" "}
        <a
          href="https://x402.org"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          x402
        </a>{" "}
        on{" "}
        {order.chainId === 84532 ? "Base Sepolia (testnet)" : "Base"}.
      </p>
    </div>
  );
}

function LineItem({
  icon,
  label,
  sublabel,
  amount,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  amount: number;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-muted-foreground">{icon}</div>
        <div>
          <p className="text-sm font-medium">{label}</p>
          {sublabel && (
            <p className="text-xs text-muted-foreground mt-0.5">{sublabel}</p>
          )}
        </div>
      </div>
      <span className="text-sm font-medium tabular-nums shrink-0">
        ${amount.toFixed(2)}
      </span>
    </div>
  );
}

function ProvisioningState({ order }: { order: Order }) {
  return (
    <div className="text-center space-y-6">
      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Payment received</h1>
        <p className="text-muted-foreground">
          Setting up <span className="font-medium text-foreground">{order.input.domain}</span>...
        </p>
      </div>
      {order.jobId && (
        <p className="text-xs text-muted-foreground">
          Job ID: <span className="font-mono">{order.jobId}</span>
        </p>
      )}
    </div>
  );
}

function SuccessState({ order }: { order: Order }) {
  const pagesUrl = order.pagesUrl;

  return (
    <div className="text-center space-y-6">
      <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
        <Check className="size-8 text-green-500" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">You're live!</h1>
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">{order.input.domain}</span>{" "}
          has been registered and deployed.
        </p>
      </div>

      {pagesUrl && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-left space-y-1">
          <p className="font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <Clock className="size-3.5" /> DNS propagation in progress
          </p>
          <p className="text-muted-foreground">
            Your custom domain <span className="font-medium text-foreground">{order.input.domain}</span> will
            start working in 1–2 hours. In the meantime, your site is already live at the link below.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {pagesUrl ? (
          <>
            <Button asChild>
              <a href={pagesUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" />
                Visit site now
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a
                href={`https://${order.input.domain}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe className="size-4" />
                {order.input.domain} (available soon)
              </a>
            </Button>
          </>
        ) : (
          <Button asChild>
            <a
              href={`https://${order.input.domain}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="size-4" />
              Visit {order.input.domain}
            </a>
          </Button>
        )}
        <Button variant="ghost" asChild>
          <Link to="/">Back to Domain Monster</Link>
        </Button>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="text-center space-y-6">
      <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
        <AlertCircle className="size-8 text-destructive" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground">{message}</p>
      </div>
      <Button variant="outline" asChild>
        <Link to="/">Back to Domain Monster</Link>
      </Button>
    </div>
  );
}
