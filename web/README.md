# Domain Monster Web

Landing app for Domain Monster, built with React Router + Vite + TypeScript + Tailwind.

## Quick start

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Static output is generated in:

- `build/client` (Cloudflare Pages deploy target)

## Cloudflare Pages deploy (fixed `.pages.dev`)

This project now includes a deploy script that always targets a fixed Pages project name.

### 1) Set env vars

```bash
export CLOUDFLARE_API_TOKEN=...                    # required
export CLOUDFLARE_ACCOUNT_ID=2ae66e9b342b87f780ffb39100a4ef69  # required
export CF_PAGES_PROJECT=domain-monster             # optional, default: domain-monster
export CF_PAGES_BRANCH=main                        # optional, default: main
```

You can also create a local `.env.cloudflare` file (auto-loaded by deploy script):

```bash
cp .env.cloudflare.example .env.cloudflare
# then fill in CLOUDFLARE_API_TOKEN
```

### 2) Build + deploy

```bash
npm run release:cloudflare
```

Or deploy an already-built artifact:

```bash
npm run deploy:cloudflare
```

After deployment, the script prints your stable Pages URL (derived from the deployment output), e.g.:

- `https://domain.any.monster` (production)

Note: Cloudflare may assign a suffix in the `.pages.dev` hostname even when your project name is `domain-monster`.

## Scripts

- `npm run dev` — local dev server
- `npm run build` — production build
- `npm run preview` — preview built app
- `npm run deploy:cloudflare` — deploy `build/client` to Pages
- `npm run release:cloudflare` — build + deploy to Pages
