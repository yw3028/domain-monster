import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Container, Divider } from "./container"
import { DescribeIdeaDemo } from "./demos/describe-idea-demo"
import { GenerateProductionDemo } from "./demos/generate-production-demo"
import { MarketBlueprintDemo } from "./demos/market-blueprint-demo"


const steps = [
  {
    number: "01",
    title: "Describe your idea",
    description:
      "Tell us who it's for, what it does, and how you plan to make money. We turn that into a clear website plan: pages, offer structure, and conversion events.",
    demo: DescribeIdeaDemo,
    duration: 10500,
  },
  {
    number: "02",
    title: "Get your market blueprint",
    description:
      "We analyze top websites in your niche: messaging, offers, and conversion patterns. You get a research report and website flow preview.",
    demo: MarketBlueprintDemo,
    duration: 16000,
  },
  {
    number: "03",
    title: "Launch your production website",
    description:
      "Get domain suggestions, register on Namecheap, generate your website codebase, deploy on Cloudflare Pages, and charge through x402 + Openfort.",
    demo: GenerateProductionDemo,
    duration: 10000,
  },
]

function BottomProgressBar({ active, duration, onComplete }: { active: boolean; duration: number; onComplete: () => void }) {
  const [progress, setProgress] = useState(0)
  const startRef = useRef<number>(0)
  const frameRef = useRef<number>(0)
  const onCompleteRef = useRef(onComplete)
  // eslint-disable-next-line react-hooks/refs
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!active) {
      setProgress(0)
      return
    }
    startRef.current = performance.now()

    function tick(now: number) {
      const elapsed = now - startRef.current
      const p = Math.min(elapsed / duration, 1)
      setProgress(p)
      if (p < 1) {
        frameRef.current = requestAnimationFrame(tick)
      } else {
        onCompleteRef.current()
      }
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [active, duration])

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent">
      <div
        className="h-full bg-foreground transition-none"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  )
}

const DEMO_BASE_WIDTH = 460

function ScaledDemoPanel({ activeIndex, demoKey, ActiveDemo }: { activeIndex: number; demoKey: number; ActiveDemo: React.ComponentType }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      setScale(Math.min(Math.max(w / DEMO_BASE_WIDTH, 0.5), 1.4))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={containerRef} className="relative w-full max-w-full aspect-4/3 max-h-[480px] mx-auto flex items-center justify-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeIndex}-${demoKey}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="p-5 md:p-8 lg:p-10"
          style={{
            minWidth: DEMO_BASE_WIDTH,
            width: DEMO_BASE_WIDTH,
            transform: `scale(${scale})`,
            ["--demo-scale" as string]: scale,
          }}
        >
          <ActiveDemo />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export function HowItWorks() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [demoKey, setDemoKey] = useState(0)

  const handleComplete = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % steps.length)
    setDemoKey((k) => k + 1)
  }, [])

  const handleStepClick = useCallback((index: number) => {
    setActiveIndex(index)
    setDemoKey((k) => k + 1)
  }, [])

  const ActiveDemo = steps[activeIndex].demo

  return (
    <section id="how-it-works">
      <Divider />
      <Container className="flex flex-col items-center px-4 py-24 md:px-8 bg-muted/5">
        <p className="text-sm font-medium text-primary">How it works</p>
        <h2 className="mt-4 text-center text-3xl font-medium tracking-tight md:text-5xl">
          Three steps to a real product
        </h2>
        <p className="mt-4 text-center text-lg text-muted-foreground max-w-xl">
          Not{" "}a{" "}prototype. Not{" "}a{" "}template. A{" "}production-grade website{" "}informed by{" "}market{" "}data
        </p>
      </Container>
      <Divider />
      
      <Container>
        {/* Mobile: stacked blocks */}
        <div className="lg:hidden divide-y divide-border">
          {steps.map((step, i) => {
            const DemoComponent = step.demo
            return (
              <div key={step.number} className="bg-background">
                <div className="px-6 pt-8">
                  <div className="flex items-start gap-4">
                    <span className="text-sm font-medium tabular-nums text-primary mt-0.5 bg-primary/10 px-2 py-0.5 rounded-full">
                      {step.number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xl font-medium tracking-tight text-foreground">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="pb-8">
                  <ScaledDemoPanel activeIndex={i} demoKey={i} ActiveDemo={DemoComponent} />
                </div>
              </div>
            )
          })}
        </div>

        {/* Desktop: steps list + single demo */}
        <div className="hidden lg:grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] divide-x divide-border bg-background">
          <div className="divide-y divide-border">
            {steps.map((step, i) => {
              const isActive = i === activeIndex
              return (
                <button
                  key={step.number}
                  onClick={() => handleStepClick(i)}
                  className={`group relative text-left p-8 md:p-10 w-full transition-all duration-300 cursor-pointer hover:bg-muted/30 ${
                    isActive ? "bg-muted/50" : "bg-transparent"
                  }`}
                >
                  <div className="flex items-start gap-6">
                    <span
                      className={`text-sm font-medium tabular-nums transition-colors duration-300 mt-1 px-2 py-0.5 rounded-full ${
                        isActive 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                      }`}
                    >
                      {step.number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3
                        className={`text-xl font-medium tracking-tight transition-colors duration-300 ${
                          isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-3 text-base leading-relaxed transition-colors duration-300 text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  <BottomProgressBar
                    active={isActive}
                    duration={step.duration}
                    onComplete={handleComplete}
                  />
                </button>
              )
            })}
          </div>
          <div className="relative flex flex-col justify-center bg-muted/5">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
              <div className="p-10 sticky top-0">
                  <ScaledDemoPanel activeIndex={activeIndex} demoKey={demoKey} ActiveDemo={ActiveDemo} />
              </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
