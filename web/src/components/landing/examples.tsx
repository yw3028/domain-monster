import { motion } from "motion/react"
import { Container, Divider } from "./container"
import { ImagePlaceholder } from "./image-placeholder"

const cases = [
  {
    title: "Fitness Coach",
    category: "Health & Fitness",
    description:
      "Personalized coaching website with lead capture and booking. The first fold qualifies goals, then routes visitors into a consultation funnel.",
    keyFlows: ["Goal quiz section", "Offer and proof blocks", "Booking flow", "Lead magnet form"],
    topAppsReference: "Patterns pulled from leading Health & Fitness websites",
    screens: [
      "Screenshot: Onboarding - goal selection",
      "Screenshot: Workout in progress",
      "Screenshot: Paywall with trial offer",
    ],
  },
  {
    title: "Finance Tracker",
    category: "Finance",
    description:
      "Finance services website with clear offer tiers and trust signals. Content guides visitors from problem awareness to a high-intent demo request.",
    keyFlows: ["Problem-first hero", "Trust and case studies", "Offer comparison", "Demo request form"],
    topAppsReference: "Monetization and conversion patterns pulled from leading Finance websites",
    screens: [
      "Screenshot: Onboarding - account connect",
      "Screenshot: Transaction list",
      "Screenshot: Budget overview with paywall",
    ],
  },
]

export function Examples() {
  return (
    <section id="examples">
      <Divider />
      <Container className="flex flex-col items-center px-4 pt-12 pb-10 md:px-8">
        <p className="text-sm text-muted-foreground">Examples</p>
        <h2 className="mt-4 text-center text-2xl font-medium tracking-tight md:text-3xl lg:text-4xl">
          See what Domain Monster builds
        </h2>
        <p className="mt-4 text-center text-sm text-muted-foreground max-w-lg">
          Examples of how Domain Monster structures website sections, offers, and conversion flows.
        </p>
      </Container>
      <Divider />
      <Container>
        <div className="divide-y divide-border">
          {cases.map((item) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4 }}
            >
              {/* Header row */}
              <div className="grid grid-cols-1 md:grid-cols-3 md:divide-x md:divide-border">
                <div className="p-4 md:p-8 md:col-span-1">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {item.category}
                  </span>
                  <h3 className="mt-1 text-2xl font-medium">{item.title}</h3>
                </div>
                <div className="p-4 md:p-8 md:col-span-2">
                  <p className="text-sm text-muted-foreground leading-relaxed mt-1">{item.description}</p>
                </div>
              </div>

              {/* Screens row */}
              <div className="border-t border-border grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                {item.screens.map((screen) => (
                  <div key={screen} className="p-4 md:p-8">
                    <ImagePlaceholder
                      label={screen}
                      aspectRatio="aspect-[9/16]"
                      className="rounded-none"
                    />
                  </div>
                ))}
              </div>

              {/* Flows + reference row */}
              <div className="border-t border-border grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-border">
                <div className="p-4 md:p-8">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Key flows</h4>
                  <div className="flex flex-col gap-2">
                    {item.keyFlows.map((flow) => (
                      <div key={flow} className="flex items-center gap-2 text-sm">
                        <span className="size-1 rounded-full bg-foreground/30" />
                        {flow}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-4 md:p-8">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Market reference</h4>
                  <p className="text-sm text-muted-foreground">{item.topAppsReference}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  )
}
