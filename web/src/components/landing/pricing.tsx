import { motion } from "motion/react"
import { Container, Divider } from "./container"
import { Button } from "@/components/ui/button"
import { useCtaDialog } from "./cta-dialog"
import { Check } from "lucide-react"

const pricingHighlights = [
  "Live quote before payment",
  "Domain price pulled from registrar",
  "x402 checkout for users and agents",
  "Optional generation/deploy fees shown upfront",
]

export function Pricing() {
  const { openCtaDialog } = useCtaDialog()

  return (
    <section id="pricing">
      <Divider />
      <Container className="bg-muted/5 px-4 py-20 md:px-8 md:py-24 bg-gradient-to-b from-primary/5 to-transparent">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.4 }}
            className="space-y-8 p-6 md:p-10"
          >
            <div className="flex flex-col items-center text-center">
              <p className="text-sm font-medium text-primary">Pricing</p>
              <h2 className="mt-4 text-3xl font-medium tracking-tight md:text-5xl">
                Quote-based pricing
              </h2>
              <p className="mt-4 max-w-xl text-lg text-muted-foreground">
                Total depends on domain + selected actions. You always see the exact quote before paying.
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <div className="rounded-xl border border-border/70 bg-background/80 p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">How it works</p>
                <p className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
                  Domain quote + transparent service fees
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  Domain pricing comes from the registrar. Platform, deploy, and generation fees are shown in the same quote before x402 checkout.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {pricingHighlights.map((highlight) => (
                    <div key={highlight} className="flex items-start gap-2 rounded-md border border-border/80 bg-muted/20 px-3 py-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span className="text-sm text-muted-foreground">{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button size="lg" className="mt-7 w-full shadow-xl shadow-primary/20" onClick={() => openCtaDialog()}>
                Start with a live quote
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Alpha status: APIs are live; capability set may evolve as we move from test to full production defaults.
              </p>
            </div>
          </motion.div>
      </Container>
      <Divider />
    </section>
  )
}
