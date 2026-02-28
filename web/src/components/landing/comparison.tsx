import { motion } from "motion/react"
import { Container, Divider } from "./container"
import { X, Check } from "lucide-react"
import { Logo } from "./navigation"

const rows = [
  { feature: "Market Research", theirs: "None (templates)", ours: "Deep niche analysis" },
  { feature: "Website Quality", theirs: "Generic template output", ours: "Production-grade, modular" },
  { feature: "Domain Setup", theirs: "Manual and confusing", ours: "Namecheap-ready guidance" },
  { feature: "Deployment", theirs: "You're on your own", ours: "Cloudflare Pages workflow" },
  { feature: "Agent Payments", theirs: "Not supported", ours: "x402 + Openfort ready" },
  { feature: "OpenClaw-ready agent API", theirs: "No", ours: "Yes" },
  { feature: "SEO & Analytics", theirs: "Missing basics", ours: "Included in generated output" },
  { feature: "Visuals", theirs: "Generic SaaS look", ours: "Brand-ready conversion focus" },
]

export function Comparison() {
  return (
    <section>
      <Divider />
      <Container className="flex flex-col items-center px-4 py-24 md:px-8 bg-muted/5">
        <p className="text-sm font-medium text-primary">Comparison</p>
        <h2 className="mt-4 text-center text-3xl font-medium tracking-tight md:text-5xl">
          Built to{" "}ship, not{" "}to{" "}screenshot
        </h2>
        <p className="mt-4 text-center text-lg text-muted-foreground max-w-lg">
          Most{" "}AI builders stop at UI. Domain Monster takes you from idea to live website
        </p>
      </Container>
      <Divider />
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4 }}
          className="bg-background"
        >
          {/* Table header */}
          <div className="grid grid-cols-3 divide-x divide-border border-b border-border bg-muted/30">
            <div className="p-6 md:p-8 text-sm font-medium text-muted-foreground">Feature</div>
            <div className="p-6 md:p-8 text-sm font-medium text-muted-foreground">Other AI builders</div>
            <div className="p-6 md:p-8 text-sm font-medium text-foreground font-semibold flex items-center bg-emerald-500/5"><Logo className="size-6 mr-2 inline-block" /> Domain Monster</div>
          </div>

          {/* Table rows */}
          <div className="divide-y divide-border">
            {rows.map((row) => (
              <div
                key={row.feature}
                className="grid grid-cols-3 divide-x divide-border group hover:bg-muted/5 transition-colors"
              >
                <div className="p-6 md:p-8 text-base font-medium">{row.feature}</div>
                <div className="p-6 md:p-8 text-base text-muted-foreground flex items-center gap-2 transition-colors">
                  <X className="size-4 shrink-0" />
                  <span className="hidden sm:inline">{row.theirs}</span>
                </div>
                <div className="p-6 md:p-8 text-base text-foreground font-medium flex items-center gap-2 bg-emerald-500/5">
                  <Check className="size-4 shrink-0 text-emerald-500" />
                  <span className="hidden sm:inline">{row.ours}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </Container>
    </section>
  )
}
