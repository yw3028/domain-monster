import { useEffect, useState, useRef } from "react"
import { motion, AnimatePresence } from "motion/react"

const USER_QUERY = "create me a website for my fitness coaching business"
const FULL_QUESTION = "Should this website focus on leads, bookings, or both?"
const OPTIONS = ["Leads only", "Bookings only", "Both"]
const SELECTED_INDEX = 0
const TYPING_MS_PER_CHAR = 18

const SOURCES = [
  "Stripe — Pricing page strategy",
  "Webflow showcases — Layout patterns",
  "Notion — Product messaging",
  "Linear — Conversion structure",
  "Ahrefs — SEO content model",
  "Framer — CTA positioning",
]

function FakeCursor({ x, y, visible }: { x: number; y: number; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1, x, y }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
          className="pointer-events-none absolute z-20"
          style={{ left: 0, top: 0 }}
        >
          <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
            <path
              d="M1 1L1 14.5L4.5 11.5L7.5 18L10 17L7 10.5L11.5 10L1 1Z"
              className="fill-foreground stroke-background"
              strokeWidth="1.2"
            />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
      className="flex justify-end"
    >
      <span className="inline-block max-w-[85%] rounded-2xl rounded-br-md border border-border bg-white px-3 py-2 text-left font-sans text-[11px] md:text-xs text-foreground dark:bg-white/10">
        {children}
      </span>
    </motion.div>
  )
}

export function DescribeIdeaDemo() {
  const [phase, setPhase] = useState(0)
  const [typedLength, setTypedLength] = useState(0)
  const [progress, setProgress] = useState(0)
  const [sourceIndex, setSourceIndex] = useState(0)
  const [cursorPos, setCursorPos] = useState({ x: 120, y: 40 })
  const [showCursor, setShowCursor] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])

  const questionComplete = typedLength >= FULL_QUESTION.length

  useEffect(() => {
    let cancelled = false
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

    async function run() {
      while (!cancelled) {
        setPhase(0)
        setTypedLength(0)
        setProgress(0)
        setSourceIndex(0)
        setShowCursor(false)
        await wait(1500)
        if (cancelled) return

        setPhase(1)
        for (let i = 1; i <= FULL_QUESTION.length; i++) {
          if (cancelled) return
          setTypedLength(i)
          await wait(TYPING_MS_PER_CHAR)
        }
        await wait(800)
        if (cancelled) return

        setShowCursor(true)
        setCursorPos({ x: 120, y: 40 })
        await wait(500)
        if (cancelled) return

        const optionEl = optionRefs.current[SELECTED_INDEX]
        const containerEl = containerRef.current
        if (optionEl && containerEl) {
          const optionRect = optionEl.getBoundingClientRect()
          const containerRect = containerEl.getBoundingClientRect()
          const scale = parseFloat(getComputedStyle(containerEl).getPropertyValue("--demo-scale")) || 1
          setCursorPos({
            x: (optionRect.left - containerRect.left + optionRect.width / 2) / scale - 4,
            y: (optionRect.top - containerRect.top + optionRect.height / 2) / scale - 2,
          })
        } else {
          setCursorPos({ x: 50, y: 128 })
        }
        await wait(900)
        if (cancelled) return

        setPhase(2)
        await wait(400)
        if (cancelled) return
        setShowCursor(false)

        setPhase(3)
        await wait(400)
        if (cancelled) return

        for (let p = 0; p <= 100; p += 2) {
          if (cancelled) return
          setProgress(p)
          await wait(55)
        }

        setPhase(4)
        await wait(2600)
        if (cancelled) return
      }
    }

    run()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (phase !== 3) return
    const interval = setInterval(() => {
      setSourceIndex((i) => (i + 1) % SOURCES.length)
    }, 700)
    return () => clearInterval(interval)
  }, [phase])

  return (
    
    <div
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-background font-sans text-xs shadow-xl"
      style={{ aspectRatio: "4/3" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border/60 p-5 pt-4">
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-emerald-500" />
          <span className="text-muted-foreground text-[10px] font-sans font-medium">Domain Monster AI</span>
        </div>
        <AnimatePresence mode="wait">
          {phase < 3 && (
            <motion.span
              key="waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-muted-foreground/50 text-[10px] font-sans"
            >
              Waiting…
            </motion.span>
          )}
          {phase === 3 && (
            <motion.span
              key="research"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-muted-foreground/60 text-[10px] font-sans"
            >
              Researching…
            </motion.span>
          )}
          {phase >= 4 && (
            <motion.span
              key="done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-emerald-600 dark:text-emerald-400/60 text-[10px] font-sans"
            >
              Ready
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-3 relative px-5">
        {/* User query bubble */}
        <UserBubble>{USER_QUERY}</UserBubble>

        {/* Bot: clarifying question + options */}
        <div className="space-y-2">
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{
              opacity: phase >= 1 ? 1 : 0,
              y: phase >= 1 ? 0 : 4,
            }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            className="text-foreground/70 font-sans text-[11px] md:text-xs"
          >
            {FULL_QUESTION.slice(0, typedLength)}
          </motion.p>
          {phase >= 1 && questionComplete && (
            <motion.div
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="flex flex-wrap gap-1.5"
            >
              {OPTIONS.map((opt, i) => {
                const isSelected = i === SELECTED_INDEX && phase >= 2
                return (
                  <button
                    key={opt}
                    ref={(el) => { optionRefs.current[i] = el }}
                    className={`
                      px-3 py-1.5 rounded-full border text-[10px] md:text-[11px] font-sans font-medium
                      transition-all duration-300
                      ${isSelected
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "border-border bg-background/60 dark:bg-white/3 text-muted-foreground"
                      }
                    `}
                  >
                    {isSelected && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2 }}
                        className="inline-block mr-1"
                      >
                        ✓
                      </motion.span>
                    )}
                    {opt}
                  </button>
                )
              })}
            </motion.div>
          )}
        </div>

        {/* Research */}
        <AnimatePresence>
          {phase >= 3 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
              className="pt-1"
            >
              <p className="text-foreground/70 font-sans text-[11px] md:text-xs mb-2">
                Researching fitness websites…
              </p>
              <div className="h-1 w-full rounded-full bg-border overflow-hidden mb-2.5">
                <motion.div
                  className="h-full w-full rounded-full bg-emerald-500/70 origin-left"
                  animate={{ scaleX: progress / 100 }}
                  transition={{ duration: 0.04, ease: "linear" }}
                />
              </div>
              <div className="h-4 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={sourceIndex}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                    className="text-muted-foreground/60 text-[10px] font-sans"
                  >
                    {SOURCES[sourceIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Done */}
        <AnimatePresence>
          {phase >= 4 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="flex items-center gap-2 pt-1"
            >
              <div className="size-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1.5 4L3.2 5.7L6.5 2.3" stroke="oklch(0.45 0.17 162)" className="dark:stroke-[oklch(0.7_0.17_162)]" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="text-emerald-600 dark:text-emerald-400/80 font-sans text-[11px] md:text-xs font-medium">
                Website brief ready
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <FakeCursor x={cursorPos.x} y={cursorPos.y} visible={showCursor} />
    </div>
  )
}
