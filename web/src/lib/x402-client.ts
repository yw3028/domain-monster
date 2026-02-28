import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";
import { createPublicClient, http } from "viem";
import { toAccount } from "viem/accounts";
import { baseSepolia, base } from "wagmi/chains";
import type { WalletClient } from "viem";

const chainById: Record<number, typeof baseSepolia | typeof base> = {
  [baseSepolia.id]: baseSepolia,
  [base.id]: base,
};

export function createX402Fetch(
  walletClient: WalletClient,
  network: `${string}:${string}`,
) {
  const wc = walletClient.account!;
  const chainId = Number(network.split(":")[1]);
  const chain = chainById[chainId] ?? baseSepolia;

  const publicClient = createPublicClient({
    chain,
    transport: http(),
  });

  const localAccount = toAccount({
    address: wc.address,
    signMessage: async ({ message }) =>
      walletClient.signMessage({ account: wc, message }),
    signTransaction: async (tx) =>
      walletClient.signTransaction({
        ...tx,
        account: wc,
        chain: walletClient.chain,
      } as Parameters<typeof walletClient.signTransaction>[0]),
    signTypedData: async (typedData) =>
      walletClient.signTypedData({ ...typedData, account: wc } as Parameters<typeof walletClient.signTypedData>[0]),
  });

  const signer = toClientEvmSigner(localAccount, publicClient);

  return wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network, client: new ExactEvmScheme(signer) }],
  });
}
