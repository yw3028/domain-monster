
import { Bot, CheckCircle2, CreditCard, ShieldCheck, Wallet } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"

const FLOW = [
  { label: "Agent Request", detail: "Clawdbot / OpenClaw asks for a website", icon: Bot },
  { label: "x402 Challenge", detail: "HTTP 402 + payment requirements", icon: ShieldCheck },
  { label: "Openfort Signing", detail: "Agent wallet signs USDC payment", icon: Wallet },
  { label: "Access Granted", detail: "HTTP 200 + payment response", icon: CheckCircle2 },
]
const STEP_DURATION_MS = 2200
const TICK_MS = 50

export function NativeQualityVisualization() {
  const [active, setActive] = useState(0)
  const [stepProgress, setStepProgress] = useState(0)
  const overallProgress = ((active + stepProgress / 100) / FLOW.length) * 100

  useEffect(() => {
    setStepProgress(0)
    const stepStartedAt = performance.now()

    const timer = setInterval(() => {
      const elapsed = performance.now() - stepStartedAt
      const next = Math.min((elapsed / STEP_DURATION_MS) * 100, 100)
      setStepProgress(next)

      if (elapsed >= STEP_DURATION_MS) {
        clearInterval(timer)
        setActive((current) => (current + 1) % FLOW.length)
      }
    }, TICK_MS)

    return () => clearInterval(timer)
  }, [active])

  return (
    <div className="w-full h-full flex items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-xl rounded-2xl border border-border/60 bg-background/80 backdrop-blur-sm shadow-xl">
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 md:px-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CreditCard className="size-3.5" />
            Agent Payment Flow
          </div>
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-600">
            x402 + Openfort
          </span>
        </div>

        <div className="relative p-4 md:p-5">
          <div className="absolute bottom-5 left-6 top-5 w-px overflow-hidden rounded-full bg-border/70 md:left-7">
            <motion.div
              className="absolute left-0 top-0 w-px bg-gradient-to-b from-cyan-400 to-blue-500"
              animate={{ height: `${overallProgress}%` }}
              transition={{ duration: TICK_MS / 1000, ease: "linear" }}
            />
            <motion.span
              aria-hidden
              className="absolute -left-[6px] h-3.5 w-3.5 rounded-full bg-cyan-400/40 blur-[2px]"
              animate={{ top: `${Math.max(0, overallProgress - 2)}%` }}
              transition={{ duration: TICK_MS / 1000, ease: "linear" }}
            />
          </div>
          <div className="space-y-3 pl-8 md:pl-9">
            {FLOW.map((step, i) => {
              const isReached = i <= active
              const isCurrent = i === active
              const localProgress = i < active ? 100 : i === active ? stepProgress : 0

              return (
                <motion.div
                  layout
                  key={step.label}
                  animate={{ opacity: isReached ? 1 : 0.72, y: isCurrent ? -1 : 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className={`relative flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                    isReached ? "border-cyan-500/30 bg-cyan-500/5" : "border-border/70 bg-muted/20"
                  }`}
                >
                  <motion.div
                    animate={{
                      scale: isCurrent ? [1, 1.06, 1] : 1,
                      rotate: isCurrent ? [0, 4, 0] : 0,
                    }}
                    transition={
                      isCurrent
                        ? { duration: 1.05, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0.24, ease: "easeOut" }
                    }
                    className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border ${
                      isReached
                        ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-600"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    <AnimatePresence>
                      {isCurrent && (
                        <motion.span
                          className="absolute inset-0 rounded-full border border-cyan-400/40"
                          initial={{ opacity: 0, scale: 0.75 }}
                          animate={{ opacity: [0.15, 0.55, 0.15], scale: [0.9, 1.25, 0.9] }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 1.05, repeat: Infinity, ease: "easeInOut" }}
                        />
                      )}
                    </AnimatePresence>
                    <step.icon className="size-3.5" />
                  </motion.div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{step.label}</p>
                    <p className="text-xs text-muted-foreground">{step.detail}</p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-border/70">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                        animate={{
                          width: `${Math.max(0, localProgress)}%`,
                          opacity: isReached ? 1 : 0.55,
                        }}
                        transition={
                          isCurrent
                            ? {
                                width: { duration: TICK_MS / 1000, ease: "linear" },
                                opacity: { duration: 0.24, ease: "easeOut" },
                              }
                            : {
                                width: { duration: 0.28, ease: "easeOut" },
                                opacity: { duration: 0.24, ease: "easeOut" },
                              }
                        }
                      />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="border-t border-border/60 px-4 py-3 md:px-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={FLOW[active].label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="space-y-1 text-[11px] text-muted-foreground"
            >
              <p className="text-foreground/90">
                Step {active + 1} of {FLOW.length}: {FLOW[active].label}
              </p>
              <p>{Math.round(stepProgress)}% complete</p>
              <p>Machine-to-machine checkout for MCP-compatible agents.</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
