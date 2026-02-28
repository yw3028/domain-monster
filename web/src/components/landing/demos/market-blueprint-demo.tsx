import { useEffect, useState, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "motion/react"
import radarSweep from "@/assets/radar.png"

const SITES = [
  { abbr: "STR", name: "Stripe", hue: 24, angle: 30 },
  { abbr: "WBF", name: "Webflow", hue: 145, angle: 90 },
  { abbr: "NTN", name: "Notion", hue: 35, angle: 150 },
  { abbr: "LNR", name: "Linear", hue: 0, angle: 210 },
  { abbr: "AHR", name: "Ahrefs", hue: 190, angle: 270 },
  { abbr: "FRM", name: "Framer", hue: 270, angle: 330 },
]

const INSIGHTS = [
  { label: "Hero structure", value: "Promise + clear CTA above fold", confidence: 94 },
  { label: "Offer placement", value: "After first proof block", confidence: 87 },
  { label: "Capture hook", value: "Lead magnet + simple form", confidence: 91 },
]

const STATS = [
  { label: "Websites analyzed", target: 10 },
  { label: "Flows mapped", target: 47 },
  { label: "Patterns found", target: 12 },
]

// Full rotation duration in ms — sweep completes one 360° turn
const ROTATION_DURATION = 4000

function AnimatedNumber({ target, active }: { target: number; active: boolean }) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!active) { setValue(0); return; }
    let frame: number
    const duration = 800
    const start = performance.now()
    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(eased * target))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, target])

  return <span className="tabular-nums">{value}</span>
}

export function MarketBlueprintDemo() {
  const [phase, setPhase] = useState(0)
  const [scanIndex, setScanIndex] = useState(-1)
  const [sweepDone, setSweepDone] = useState(false)
  const [convergeProgress, setConvergeProgress] = useState(0)
  const [insightIndex, setInsightIndex] = useState(-1)
  const rotationStartRef = useRef(0)

  const reset = useCallback(() => {
    setPhase(0)
    setScanIndex(-1)
    setSweepDone(false)
    setConvergeProgress(0)
    setInsightIndex(-1)
  }, [])

  // Continuous radar rotation — activates sites as sweep passes their angle
  useEffect(() => {
    if (phase !== 0) return

    let frame: number
    const startTime = performance.now()
    rotationStartRef.current = startTime
    let lastActivated = -1

    function tick(now: number) {
      const elapsed = now - startTime

      // Check which site should be activated — sweep passes each site's angle
      for (let i = 0; i < SITES.length; i++) {
        if (i <= lastActivated) continue
        // Site activates when the sweep leading edge passes its angle
        // Account for the sweep starting at 0 and going clockwise
        const siteAngle = SITES[i].angle
        const totalRotation = (elapsed / ROTATION_DURATION) * 360
        if (totalRotation >= siteAngle) {
          lastActivated = i
          setScanIndex(i)
        }
      }

      // Mark sweep as done after one full rotation
      if (elapsed >= ROTATION_DURATION && lastActivated >= SITES.length - 1) {
        setSweepDone(true)
        return
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    let cancelled = false
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

    async function run() {
      while (!cancelled) {
        reset()
        await wait(800)
        if (cancelled) return

        // Phase 0: Wait for radar scan to complete (driven by rAF above)
        // Wait for full rotation + buffer
        await wait(ROTATION_DURATION + 600)
        if (cancelled) return

        // Phase 1: Convergence — slower fill and longer hold so it stays on screen
        setPhase(1)
        for (let p = 0; p <= 100; p += 2) {
          if (cancelled) return
          setConvergeProgress(p)
          await wait(55)
        }
        await wait(1400)
        if (cancelled) return

        // Phase 2: Blueprint reveal
        setPhase(2)
        for (let i = 0; i < INSIGHTS.length; i++) {
          if (cancelled) return
          setInsightIndex(i)
          await wait(600)
        }
        await wait(4500)
        if (cancelled) return
      }
    }

    run()
    return () => { cancelled = true }
  }, [reset])

  const RADAR_SIZE = 190
  const CENTER = RADAR_SIZE / 2
  const SITE_RADIUS = 78

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-background font-sans text-xs shadow-xl"
      style={{ aspectRatio: "4/3" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border/60 p-5 pt-4">
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-emerald-500" />
          <span className="text-muted-foreground text-[10px] font-medium">Market Analysis</span>
        </div>
        <AnimatePresence mode="wait">
          {phase === 0 && scanIndex < 0 && (
            <motion.span
              key="waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-muted-foreground/50 text-[10px]"
            >
              Initializing…
            </motion.span>
          )}
          {phase === 0 && scanIndex >= 0 && (
            <motion.span
              key="scan"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-muted-foreground/60 text-[10px] tabular-nums"
            >
              Scanning {scanIndex + 1}/{SITES.length}
            </motion.span>
          )}
          {phase === 1 && (
            <motion.span
              key="converge"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-amber-600 dark:text-amber-400/70 text-[10px] tabular-nums"
            >
              Extracting patterns…
            </motion.span>
          )}
          {phase === 2 && (
            <motion.span
              key="done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-emerald-600 dark:text-emerald-400/60 text-[10px]"
            >
              Blueprint ready
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {/* Phase 0: Radar scan */}
        {phase === 0 && (
          <motion.div
            key="radar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center px-5"
          >
            <p className="text-muted-foreground text-[10px] mb-2 self-start">
              Scanning top websites in <span className="text-foreground/70 font-medium">Fitness</span>
            </p>

            {/* Radar container — centered */}
            <div
              className="relative mx-auto"
              style={{ width: RADAR_SIZE, height: RADAR_SIZE }}
            >
              {/* Radar rings — centered from center point */}
              {[28, 52, 78].map((r) => (
                <div
                  key={r}
                  className="absolute border border-border/30 dark:border-border/20 rounded-full"
                  style={{
                    width: r * 2,
                    height: r * 2,
                    left: CENTER - r,
                    top: CENTER - r,
                  }}
                />
              ))}

              {/* Cross hairs */}
              <div
                className="absolute bg-border/20 dark:bg-border/15"
                style={{ width: 1, height: RADAR_SIZE, left: CENTER, top: 0 }}
              />
              <div
                className="absolute bg-border/20 dark:bg-border/15"
                style={{ width: RADAR_SIZE, height: 1, left: 0, top: CENTER }}
              />

              {/* Center dot */}
              <div
                className="absolute size-2 rounded-full bg-emerald-500/70"
                style={{ left: CENTER - 4, top: CENTER - 4 }}
              />

              {/* Radar sweep — clipped to circle, with leading bright line */}
              {scanIndex >= 0 && (
                <motion.div
                  className="absolute rounded-full overflow-hidden pointer-events-none"
                  style={{
                    width: RADAR_SIZE,
                    height: RADAR_SIZE,
                    left: 0,
                    top: 0,
                    transformOrigin: `${CENTER}px ${CENTER}px`,
                  }}
                  initial={{ rotate: 0, opacity: 0 }}
                  animate={{
                    rotate: 360,
                    opacity: sweepDone ? 0 : 0.3,
                  }}
                  transition={{
                    rotate: {
                      duration: ROTATION_DURATION / 1000,
                      ease: "linear",
                    },
                    opacity: {
                      duration: sweepDone ? 0.5 : 0.4,
                      ease: "easeOut",
                    },
                  }}
                >
                  {/* Trail image */}
                  <img
                    src={radarSweep}
                    alt=""
                    className="absolute inset-0 w-full h-full"
                  />
                  {/* Bright leading line — at 0° (vertical from center up) */}
                  <div
                    className="absolute bg-emerald-500"
                    style={{
                      width: 2,
                      height: CENTER,
                      left: CENTER - 1,
                      top: 0,
                    }}
                  />
                </motion.div>
              )}

              {/* App nodes on radar */}
              {SITES.map((site, i) => {
                const isScanned = i <= scanIndex
                const isJustScanned = i === scanIndex
                const rad = (site.angle * Math.PI) / 180
                const x = CENTER + Math.sin(rad) * SITE_RADIUS
                const y = CENTER - Math.cos(rad) * SITE_RADIUS

                return (
                  <div
                    key={site.abbr}
                    className="absolute"
                    style={{
                      left: x,
                      top: y,
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <motion.div
                      className="flex flex-col items-center gap-0.5"
                      initial={{ opacity: 0.12, scale: 0.6 }}
                      animate={{
                        opacity: isScanned ? 1 : 0.12,
                        scale: isJustScanned ? 1.12 : isScanned ? 1 : 0.6,
                      }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                    >
                      {/* Ping ring on activation */}
                      {isJustScanned && (
                        <motion.div
                          className="absolute left-1/2 top-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-500/40"
                          initial={{ width: 24, height: 24, opacity: 0.8 }}
                          animate={{ width: 50, height: 50, opacity: 0 }}
                          transition={{ duration: 0.9, ease: "easeOut" }}
                        />
                      )}
                      <div
                        className="size-7 rounded-lg flex items-center justify-center text-[8px] font-bold relative z-10 dark:[background-color:var(--dark-bg)]"
                        style={{
                          backgroundColor: `oklch(0.92 0.04 ${site.hue})`,
                          color: `oklch(0.45 0.12 ${site.hue})`,
                          "--dark-color": `oklch(0.75 0.12 ${site.hue})`,
                          "--dark-bg": `oklch(0.35 0.08 ${site.hue})`,
                          boxShadow: isJustScanned
                            ? `0 0 14px oklch(0.65 0.15 ${site.hue} / 0.35)`
                            : "none",
                        } as React.CSSProperties}
                      >
                        <span className="dark:[color:var(--dark-color)]">{site.abbr}</span>
                      </div>
                      <span className="text-muted-foreground text-[8px] whitespace-nowrap">
                        {site.name}
                      </span>
                    </motion.div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* Phase 1: Convergence */}
        {phase === 1 && (
          <motion.div
            key="converge"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col px-5"
          >
            <p className="text-muted-foreground text-[10px] mb-3">
              Distilling competitive intelligence
            </p>

            {/* Convergence bar */}
            <div className="relative h-1.5 w-full rounded-full bg-border/50 overflow-hidden mb-4">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: "linear-gradient(90deg, oklch(0.65 0.2 162), oklch(0.7 0.15 162))",
                }}
                animate={{ width: `${convergeProgress}%` }}
                transition={{ duration: 0.05, ease: "linear" }}
              />
              {/* Shimmer */}
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{
                  background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)",
                  backgroundSize: "200% 100%",
                }}
                animate={{ backgroundPosition: ["200% 0", "-200% 0"] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              />
            </div>

            {/* Stats with animated numbers */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-border bg-background/60 dark:bg-white/[0.02] p-2.5 text-center"
                >
                  <div className="text-foreground/80 text-base md:text-lg font-semibold">
                    <AnimatedNumber target={stat.target} active={convergeProgress > 20} />
                  </div>
                  <div className="text-muted-foreground/50 text-[9px] mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Data points flowing in */}
            <div className="flex flex-wrap gap-1.5">
              {["Hero copy", "CTA blocks", "Lead forms", "Pricing", "SEO", "Conversion"].map(
                (tag, i) => (
                  <motion.span
                    key={tag}
                    initial={{ opacity: 0, scale: 0.8, y: 6 }}
                    animate={{
                      opacity: convergeProgress > i * 15 + 10 ? 1 : 0,
                      scale: convergeProgress > i * 15 + 10 ? 1 : 0.8,
                      y: 0,
                    }}
                    transition={{ duration: 0.3 }}
                    className="px-2 py-1 rounded-md border border-border bg-background/60 dark:bg-white/[0.03] text-muted-foreground/60 text-[9px]"
                  >
                    {tag}
                  </motion.span>
                ),
              )}
            </div>
          </motion.div>
        )}

        {/* Phase 2: Blueprint reveal */}
        {phase === 2 && (
          <motion.div
            key="blueprint"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="px-5"
          >
            <div className="space-y-1">
              {INSIGHTS.map((insight, i) => (
                <motion.div
                  key={insight.label}
                  initial={{ opacity: 0, x: -12, scale: 0.97 }}
                  animate={{
                    opacity: i <= insightIndex ? 1 : 0,
                    x: i <= insightIndex ? 0 : -12,
                    scale: i <= insightIndex ? 1 : 0.97,
                  }}
                  transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                  className="rounded-lg border border-border bg-background/60 dark:bg-white/[0.02] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-foreground/70 text-[10px] md:text-[11px] font-medium">
                      {insight.label}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400/70 text-[9px] font-medium tabular-nums">
                      {insight.confidence}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground/70 text-[10px]">{insight.value}</span>
                    <div className="flex-1" />
                    {/* Confidence bar */}
                    <div className="w-16 h-1 rounded-full bg-border/50 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-emerald-500/60"
                        initial={{ width: 0 }}
                        animate={{ width: i <= insightIndex ? `${insight.confidence}%` : 0 }}
                        transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Blueprint complete banner with glow */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: insightIndex >= INSIGHTS.length - 1 ? 1 : 0, y: insightIndex >= INSIGHTS.length - 1 ? 0 : 6 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="mt-3 relative"
            >
              {/* Glow pulse behind banner */}
              <motion.div
                className="absolute -inset-1 rounded-xl bg-emerald-500/10 blur-md"
                animate={{ opacity: [0.4, 0.7, 0.4] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
              <div className="relative flex items-center gap-2 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/25 px-3 py-2">
                <motion.div
                  className="size-1.5 rounded-full bg-emerald-500"
                  animate={{ scale: [1, 1.4, 1], opacity: [1, 0.6, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                />
                <span className="text-emerald-600 dark:text-emerald-400/80 text-[10px] font-medium">
                  Blueprint complete — ready to launch
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
