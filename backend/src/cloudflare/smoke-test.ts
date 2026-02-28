import "dotenv/config";
import { CloudflareClient } from "./client.js";

function mustGet(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

async function main() {
  const client = new CloudflareClient({
    apiToken: mustGet("CLOUDFLARE_API_TOKEN"),
    accountId: mustGet("CLOUDFLARE_ACCOUNT_ID"),
  });

  const token = await client.verifyToken();
  const account = await client.getAccount();

  console.log(
    JSON.stringify(
      {
        ok: true,
        token: {
          id: token.id,
          status: token.status,
          expiresOn: token.expires_on,
        },
        account: {
          id: account.id,
          name: account.name,
        },
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
