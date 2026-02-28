import { motion } from "motion/react"
import { Container, Divider } from "./container"

const stats = [
  { value: "Live quote", label: "Pricing shown before payment" },
  { value: "Namecheap + Cloudflare", label: "Domain + deployment stack" },
  { value: "x402 + Openfort", label: "Agent payment and wallet controls" },
]

export function SocialProof() {
  return (
    <section>
      <Divider />
      <Container>
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.06 }}
              className="flex flex-col items-center py-8 px-4 md:py-10"
            >
              <span className="text-2xl font-semibold tracking-tight md:text-3xl">{stat.value}</span>
              <span className="mt-1.5 text-sm text-muted-foreground">{stat.label}</span>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  )
}
