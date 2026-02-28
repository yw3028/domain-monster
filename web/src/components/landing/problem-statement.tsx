import { MonitorPlay, Rocket } from "lucide-react"
import { motion } from "motion/react"
import { Container, Divider } from "./container"
import { CornerDots } from "./corner-dots"
import { lazy, Suspense } from "react"

const Background = lazy(() => 
  import("@paper-design/shaders-react").then((mod) => ({ default: mod.Dithering }))
)

export function ProblemStatement() {
  return (
    <section>
      <Divider />
      <Container>
        <div className="grid text-foreground grid-cols-1 lg:grid-cols-2 gap-16 items-center py-24 px-8 lg:px-12 relative">
          <Suspense fallback={<div className="absolute inset-0" />}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-0 pointer-events-none">
              <Background
                className="size-full"
                speed={0.2}
                colorBack="#f6faffff" 
                colorFront="#c3dbffff" 
                shape="warp"
                type="4x4"
              />
            </motion.div>
          </Suspense>
          <CornerDots />
          <div className="space-y-8 relative z-10">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight"
            >
              Most "AI websites" are just mockups
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ delay: 0.1 }}
              className="text-lg text-foreground/70 leading-relaxed max-w-md"
            >
              Other builders give you a pretty draft that breaks at launch. 
              Domain Monster gives you a <span className="text-foreground font-medium">production-ready website</span> you can publish.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", delay: 0.2 }}
              className="p-6 rounded-3xl bg-background border border-border/60 backdrop-blur-md shadow-xl"
            >
              <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center mb-4 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                <MonitorPlay className="size-5" />
              </div>
              <h3 className="text-lg font-medium mb-2">The Prototype Trap</h3>
              <p className="text-sm text-muted-foreground">
                Looks good in a tweet, but lacks forms, SEO, and deployment setup. Stuck in "demo mode" forever.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", delay: 0.3 }}
              className="p-6 rounded-3xl bg-background border border-border/60 backdrop-blur-md shadow-xl"
            >
              <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center mb-4 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                <Rocket className="size-5" />
              </div>
              <h3 className="text-lg font-medium mb-2">Real Launch Workflow</h3>
              <p className="text-sm text-muted-foreground">
                Domain registration, generated website code, and Cloudflare Pages deployment wired end-to-end.
              </p>
            </motion.div>
          </div>
        </div>
      </Container>
    </section>
  )
}
