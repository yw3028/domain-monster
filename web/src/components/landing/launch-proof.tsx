import { Container, Divider } from "./container"
import { ExternalLink } from "lucide-react"

const proofLinks = [
  {
    label: "API Docs",
    href: "http://77.42.88.70/docs",
    detail: "Live Swagger documentation",
  },
  {
    label: "OpenAPI Spec",
    href: "http://77.42.88.70/openapi.json",
    detail: "Machine-readable contract",
  },
  {
    label: "Production deploy",
    href: "https://domain-monster-csj.pages.dev",
    detail: "Current stable Cloudflare Pages build",
  },
]

export function LaunchProof() {
  return (
    <section id="proof">
      <Divider />
      <Container className="px-4 py-16 md:px-8 bg-muted/5">
        <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-background/80 p-6 md:p-8">
          <p className="text-sm font-medium text-primary">Proof & status</p>
          <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">
            Real endpoints, real deploys, alpha roadmap
          </h2>
          <p className="mt-3 text-sm md:text-base text-muted-foreground leading-relaxed">
            Domain Monster is live in alpha: planning, x402 checkout, provisioning jobs, and Cloudflare deployment are available now. We’re continuously tightening production defaults.
          </p>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {proofLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border px-4 py-3 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">{item.label}</span>
                  <ExternalLink className="size-4 text-muted-foreground" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
              </a>
            ))}
          </div>
        </div>
      </Container>
      <Divider />
    </section>
  )
}
