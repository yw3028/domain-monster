
import { BarChart3, Globe, Search, Target } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"

const INSIGHTS = [
  { label: "Message Clarity", score: 91, note: "Headline + promise" },
  { label: "Offer Positioning", score: 86, note: "Single CTA flow" },
  { label: "Lead Capture UX", score: 94, note: "2-step form pattern" },
  { label: "SEO Readiness", score: 88, note: "Schema + sitemap" },
]

export function MarketAnalysisVisualization() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [revealed, setRevealed] = useState(() => INSIGHTS.map(() => false))

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % INSIGHTS.length)
    }, 2200)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setRevealed((prev) => {
      if (prev[activeIndex]) {
        return prev
      }
      const next = [...prev]
      next[activeIndex] = true
      return next
    })
  }, [activeIndex])

  return (
    <div className="w-full h-full flex items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-xl rounded-2xl border border-border/60 bg-background/80 backdrop-blur-sm shadow-xl">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 md:px-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <BarChart3 className="size-3.5" />
            Market Signals
          </div>
          <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-600">
            Live analysis
          </div>
        </div>

        <div className="space-y-3 p-4 md:p-5">
          {INSIGHTS.map((item, i) => {
            const isActive = i === activeIndex
            const isRevealed = revealed[i]
            const shownScore = isRevealed ? item.score : 0

            return (
              <motion.div
                key={item.label}
                layout
                transition={{ duration: 0.3, ease: "easeOut" }}
                className={`rounded-xl border px-3 py-2 transition-colors ${
                  isActive ? "border-blue-500/30 bg-blue-500/5" : "border-border/70 bg-muted/20"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <motion.span
                    animate={{ x: isActive ? 1.5 : 0 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                    className="font-medium text-foreground"
                  >
                    {item.label}
                  </motion.span>
                  <motion.span
                    animate={{ opacity: isActive ? 1 : 0.78 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="tabular-nums text-muted-foreground"
                  >
                    {shownScore}%
                  </motion.span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-border/70">
                  <motion.div
                    className="relative h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    animate={{
                      width: `${shownScore}%`,
                      filter: isActive ? "saturate(1.12)" : "saturate(0.9)",
                    }}
                    transition={{ width: { duration: 0.42, ease: "easeOut" }, filter: { duration: 0.24, ease: "easeOut" } }}
                  >
                    <motion.span
                      aria-hidden
                      className="absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                      animate={isActive ? { x: ["-140%", "420%"], opacity: [0, 0.9, 0] } : { x: "-140%", opacity: 0 }}
                      transition={
                        isActive
                          ? { duration: 1.6, repeat: Infinity, ease: "linear" }
                          : { duration: 0.2, ease: "easeOut" }
                      }
                    />
                  </motion.div>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={item.label}
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="mt-1.5 text-[11px] text-muted-foreground"
                  >
                    {item.note}
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border/60 px-4 py-3 md:px-5">
          <motion.span
            whileHover={{ y: -1 }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground"
          >
            <Search className="size-3" /> Competitor scan
          </motion.span>
          <motion.span
            whileHover={{ y: -1 }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground"
          >
            <Target className="size-3" /> Conversion focus
          </motion.span>
          <motion.span
            whileHover={{ y: -1 }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground"
          >
            <Globe className="size-3" /> Website benchmarks
          </motion.span>
        </div>
      </div>
    </div>
  )
}
