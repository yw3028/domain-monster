import "dotenv/config";
import { privateKeyToAccount } from "viem/accounts";
import {
  createPublicClient,
  formatEther,
  formatUnits,
  http,
  parseAbi,
} from "viem";
import { base, baseSepolia } from "viem/chains";

type PaymentRequired = {
  error?: string;
  accepts?: Array<{
    scheme?: string;
    network?: string;
    amount?: string;
    asset?: `0x${string}`;
    payTo?: `0x${string}`;
    extra?: Record<string, unknown>;
  }>;
};

function mustEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function getWalletAddress(): `0x${string}` {
  if (process.env.PAYER_PRIVATE_KEY) {
    return privateKeyToAccount(process.env.PAYER_PRIVATE_KEY as `0x${string}`)
      .address;
  }

  if (process.env.PAYER_ADDRESS) {
    return process.env.PAYER_ADDRESS as `0x${string}`;
  }

  throw new Error("Set PAYER_PRIVATE_KEY or PAYER_ADDRESS in .env");
}

function getEndpointAndBody() {
  const url =
    process.env.WALLET_CHECK_URL ||
    process.env.PAID_TEST_URL ||
    process.env.PROVISION_URL ||
    "http://localhost:4021/provision";

  if (process.env.TEST_BODY_JSON) {
    return {
      url,
      body: JSON.parse(process.env.TEST_BODY_JSON) as Record<string, unknown>,
    };
  }

  const domain = process.env.TEST_DOMAIN || "paid-mvp-test.xyz";

  return {
    url,
    body: process.env.TEST_DOMAIN
      ? {
          domain,
          prompt:
            "Generate a simple one-page landing site for wallet check quote validation",
          projectName: "wallet-check-site",
          branch: "main",
          includeWww: true,
        }
      : { domain },
  };
}

function decodePaymentRequired(headerValue: string | null): PaymentRequired | null {
  if (!headerValue) return null;

  try {
    const decoded = Buffer.from(headerValue, "base64").toString("utf8");
    return JSON.parse(decoded) as PaymentRequired;
  } catch {
    return null;
  }
}

async function main() {
  const network = process.env.X402_NETWORK || "eip155:84532";
  const rpcUrl = mustEnv("RPC_URL");
  const address = getWalletAddress();

  const chain = network === "eip155:8453" ? base : baseSepolia;
  const client = createPublicClient({ chain, transport: http(rpcUrl) });

  console.log("=== Wallet Check ===");
  console.log(`network: ${network}`);
  console.log(`rpc: ${rpcUrl}`);
  console.log(`wallet: ${address}`);

  const nativeBalance = await client.getBalance({ address });
  console.log(`native balance: ${formatEther(nativeBalance)} ETH`);
  if (nativeBalance === 0n) {
    console.log("warning: native gas balance is zero");
  }

  const { url, body } = getEndpointAndBody();
  console.log(`\nchecking payment requirement from: ${url}`);

  const unpaidResponse = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  console.log(`unpaid status: ${unpaidResponse.status}`);

  if (unpaidResponse.status !== 402) {
    const text = await unpaidResponse.text();
    console.log("expected 402; got response:", text);
    process.exit(1);
  }

  const paymentRequired = decodePaymentRequired(
    unpaidResponse.headers.get("payment-required"),
  );

  const req = paymentRequired?.accepts?.[0];
  if (!req?.asset || !req?.amount) {
    console.log("Could not parse payment requirement details from header.");
    process.exit(1);
  }

  if (req.network && req.network !== network) {
    console.log(
      `warning: env network (${network}) differs from requirement (${req.network})`,
    );
  }

  const erc20 = parseAbi([
    "function balanceOf(address) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
  ]);

  const [rawBalance, decimals, symbol] = await Promise.all([
    client.readContract({
      address: req.asset,
      abi: erc20,
      functionName: "balanceOf",
      args: [address],
    }) as Promise<bigint>,
    client.readContract({
      address: req.asset,
      abi: erc20,
      functionName: "decimals",
    }) as Promise<number>,
    client.readContract({
      address: req.asset,
      abi: erc20,
      functionName: "symbol",
    }) as Promise<string>,
  ]);

  const requiredRaw = BigInt(req.amount);

  console.log(`\nasset: ${symbol} (${req.asset})`);
  console.log(`required: ${formatUnits(requiredRaw, decimals)} ${symbol} (${requiredRaw})`);
  console.log(`balance:  ${formatUnits(rawBalance, decimals)} ${symbol} (${rawBalance})`);
  console.log(`payTo:    ${req.payTo ?? "(n/a)"}`);

  if (rawBalance >= requiredRaw) {
    console.log("\n✅ token balance looks sufficient for this payment");
  } else {
    console.log("\n❌ insufficient token balance for this payment");
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("wallet:check failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
