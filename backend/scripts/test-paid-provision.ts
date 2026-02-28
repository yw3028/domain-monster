import "dotenv/config";
import { privateKeyToAccount } from "viem/accounts";
import { createPublicClient, http } from "viem";
import { base, baseSepolia } from "viem/chains";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import type { Network } from "@x402/core/types";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";

function mustEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function buildRequestBody(url: string, domain: string): Record<string, unknown> {
  const existingDomainMode = Boolean(process.env.TEST_DOMAIN);
  const explicitBody = process.env.TEST_BODY_JSON;
  if (explicitBody) {
    return JSON.parse(explicitBody) as Record<string, unknown>;
  }

  if (url.endsWith("/sites/deploy")) {
    return {
      projectName: "paid-test-site",
      files: {
        "index.html": "<html><body><h1>Paid test deploy</h1></body></html>",
      },
      branch: "main",
    };
  }

  if (url.endsWith("/sites/generate")) {
    return {
      prompt: "Generate a simple one-page landing site for a test business.",
      projectName: "paid-test-generate",
      branch: "main",
    };
  }

  if (existingDomainMode) {
    return {
      domain,
      prompt: "Generate a simple one-page landing site for testdomain4000.site",
      projectName: "testdomain4000-site",
      branch: "main",
      includeWww: true,
    };
  }

  return { domain };
}

async function main() {
  const network = (process.env.X402_NETWORK || "eip155:84532") as Network;
  const rpcUrl = mustEnv("RPC_URL");
  const privateKey = mustEnv("PAYER_PRIVATE_KEY") as `0x${string}`;
  const domain = process.env.TEST_DOMAIN || "paid-mvp-test.xyz";

  const configuredUrl = process.env.PAID_TEST_URL || process.env.PROVISION_URL;
  const candidateUrls = configuredUrl
    ? [configuredUrl]
    : ["http://localhost:4021/provision", "http://localhost:4021/domains/register"];

  const chain = network === "eip155:8453" ? base : baseSepolia;
  const account = privateKeyToAccount(privateKey);

  if (
    process.env.PAYER_ADDRESS &&
    account.address.toLowerCase() !== process.env.PAYER_ADDRESS.toLowerCase()
  ) {
    throw new Error(
      `PAYER_ADDRESS mismatch (derived=${account.address}, expected=${process.env.PAYER_ADDRESS})`,
    );
  }

  const publicClient = createPublicClient({
    chain,
    transport: http(rpcUrl),
  });

  const signer = toClientEvmSigner(
    {
      address: account.address,
      signTypedData: account.signTypedData,
      signTransaction: account.signTransaction,
    },
    publicClient,
  );

  const client = new x402Client().register(network, new ExactEvmScheme(signer));
  const httpClient = new x402HTTPClient(client);

  let chosenUrl: string | null = null;
  let requestBody: Record<string, unknown> = {};
  let unpaidResponse: Response | null = null;
  let unpaidBody: unknown;

  for (const url of candidateUrls) {
    const body = buildRequestBody(url, domain);

    console.log(`[probe] url=${url}`);
    console.log("[probe] body=", body);

    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // keep text
    }

    console.log(`[unpaid] status=${response.status}`);

    if (response.status === 402) {
      chosenUrl = url;
      requestBody = body;
      unpaidResponse = response;
      unpaidBody = parsed;
      break;
    }

    console.log("[unpaid] unexpected body:", parsed);

    if (response.status !== 404 && configuredUrl) {
      throw new Error(
        `Expected 402 from unpaid request at ${url}, got ${response.status}`,
      );
    }
  }

  if (!chosenUrl || !unpaidResponse) {
    throw new Error(
      `No x402 endpoint returned 402. Checked: ${candidateUrls.join(", ")}`,
    );
  }

  const paymentRequired = httpClient.getPaymentRequiredResponse(
    (headerName) => unpaidResponse!.headers.get(headerName),
    unpaidBody,
  );

  const paymentPayload = await httpClient.createPaymentPayload(paymentRequired);
  const paymentHeaders = httpClient.encodePaymentSignatureHeader(paymentPayload);

  const paidResponse = await fetch(chosenUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...paymentHeaders,
    },
    body: JSON.stringify(requestBody),
  });

  console.log(`[paid] url=${chosenUrl}`);
  console.log(`[paid] status=${paidResponse.status}`);

  const paidText = await paidResponse.text();
  let paidBody: unknown = paidText;
  try {
    paidBody = JSON.parse(paidText);
  } catch {
    // keep text
  }
  console.log("[paid] body:", paidBody);

  if (paidResponse.status === 402) {
    const paymentRequiredHeader = paidResponse.headers.get("payment-required");

    if (paymentRequiredHeader) {
      try {
        const decoded = JSON.parse(
          Buffer.from(paymentRequiredHeader, "base64").toString("utf8"),
        ) as {
          error?: string;
          accepts?: Array<{ amount?: string; asset?: string; network?: string }>;
        };
        console.error("[paid] 402 reason:", decoded.error ?? "unknown");
        console.error("[paid] 402 accepts:", decoded.accepts?.[0] ?? null);
      } catch {
        // ignore decode errors
      }
    }

    throw new Error(
      "Paid retry still returned 402. Check payer USDC/ETH balances, chain mismatch, and X402_PAY_TO/network config.",
    );
  }

  if (paidResponse.status >= 400) {
    throw new Error(`Paid retry failed with status ${paidResponse.status}`);
  }

  try {
    const settle = httpClient.getPaymentSettleResponse((headerName) =>
      paidResponse.headers.get(headerName),
    );
    console.log("[paid] settle:", settle);
  } catch {
    console.log("[paid] no settle headers present");
  }
}

main().catch((error) => {
  console.error("test:paid failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
