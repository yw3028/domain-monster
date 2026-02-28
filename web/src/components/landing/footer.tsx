import { Button } from "@/components/ui/button"
import {
  BarChart3,
  Layout,
  Rocket,
  Smartphone,
  Sparkles,
  Users,
  Zap
} from "lucide-react"
import { Container, Divider } from "./container"
import { useCtaDialog } from "./cta-dialog"
import { Logo } from "./navigation"

const ORBIT_CONFIG = [
  { radius: 144, duration: 18, fill: "oklch(0.88 0 0)" },
  { radius: 256, duration: 24, fill: "oklch(0.93 0 0)" },
  { radius: 400, duration: 32, fill: "oklch(0.97 0 0)" },
] as const

const ORBIT_CENTER_OFFSET = 100

const ORBIT_ICONS = [
  { Icon: Sparkles, orbitIndex: 0, phase: 0.65 },
  { Icon: Zap, orbitIndex: 0, phase: 0.35 },
  { Icon: Rocket, orbitIndex: 1, phase: 0 },
  { Icon: Layout, orbitIndex: 1, phase: 0.5 },
  { Icon: Smartphone, orbitIndex: 2, phase: 0.11 },
  { Icon: BarChart3, orbitIndex: 2, phase: 0.44 },
  { Icon: Users, orbitIndex: 2, phase: 0.77 },
] as const

function OrbitIcon({
  Icon,
  radius,
  duration,
  phase,
}: {
  Icon: typeof Sparkles
  radius: number
  duration: number
  phase: number
}) {
  return (
    <div
      className="absolute left-1/2 top-0 w-0 origin-center -translate-x-1/2"
      style={{
        animation: `footer-orbit ${duration}s linear infinite`,
        animationDelay: `${-phase * duration}s`,
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 flex size-12 md:size-14 items-center justify-center rounded-2xl bg-background/90 md:bg-background/80 backdrop-blur-sm text-muted-foreground border border-border/50 shadow-xl transition-colors hover:border-primary/20 hover:text-primary group/icon"
        style={{
          "--orbit-r": `-${radius}px`,
          transformOrigin: "center center",
          animation: `footer-counterorbit ${duration}s linear infinite`,
          animationDelay: `${-phase * duration}s`,
        } as React.CSSProperties}
      >
        <Icon className="size-6 md:size-8 transition-transform group-hover/icon:scale-110" strokeWidth={1.5} />
      </div>
    </div>
  )
}

export function Footer() {
  const { openCtaDialog } = useCtaDialog()
  return (
    <footer>
      <Divider />
      <Container className="relative overflow-hidden px-0">
        <div className="relative flex min-h-60 flex-col items-center justify-center px-4 pt-[8rem] pb-16 md:min-h-80 md:pt-[10rem] md:pb-24">
          {/* Orbit circles: concentric, single center, only bottom third visible */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-0 scale-75 md:scale-100"
            aria-hidden
          >
            {[...ORBIT_CONFIG].reverse().map(({ radius, fill }, i) => (
              <div
                key={ORBIT_CONFIG.length - 1 - i}
                className="absolute rounded-full"
                style={{
                  width: radius * 2,
                  height: radius * 2,
                  left: "50%",
                  top: -ORBIT_CENTER_OFFSET,
                  marginLeft: -radius,
                  marginTop: -radius,
                  background: fill,
                }}
              />
            ))}
          </div>
          {/* Icons orbiting along the circles (same concentric center) */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 scale-75 md:scale-100"
            style={{ top: -ORBIT_CENTER_OFFSET }}
            aria-hidden
          >
            {ORBIT_ICONS.map(({ Icon, orbitIndex, phase }, i) => (
              <OrbitIcon
                key={i}
                Icon={Icon}
                radius={ORBIT_CONFIG[orbitIndex].radius}
                duration={ORBIT_CONFIG[orbitIndex].duration}
                phase={phase}
              />
            ))}
          </div>
          {/* Gradient: white at bottom to transparent at top */}
          <div
            className="pointer-events-none absolute inset-0 z-[5]"
            style={{
              background: "linear-gradient(to top, var(--background), transparent)",
            }}
            aria-hidden
          />
          <h2 className="relative z-10 text-center text-3xl font-semibold tracking-tight md:text-5xl lg:text-7xl">
            Ready to launch?
          </h2>
          <p className="relative z-10 mt-6 text-center text-base md:text-lg text-muted-foreground max-w-lg leading-relaxed">
            Turn your spark into a production website <br className="hidden md:block" />
            Domain, website, deployment, and agent payments handled end-to-end
          </p>
          <div className="relative z-10 mt-10">
            <Button size="lg" className="h-12 px-8 text-base shadow-xl shadow-primary/20" onClick={() => openCtaDialog()}>
              Get started
            </Button>
          </div>
        </div>
      </Container>
      <Divider />

      
      <div className="bg-background">
        <Container className="px-4 py-16 md:px-8">
          <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-4 lg:grid-cols-5">
            <div className="col-span-2 lg:col-span-2">
              <a href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
                <Logo className="size-8" />
                <span className="text-xl font-bold tracking-tight">Domain Monster</span>
              </a>
              <p className="mt-6 text-sm leading-relaxed text-muted-foreground max-w-xs">
                The intelligence-first website operator. We help humans and agents launch businesses with x402 + Openfort payment flows.
              </p>
              {/* <div className="mt-8 flex items-center gap-4">
                <a href="https://twitter.com/Domain Monster " target="_blank" rel="noreferrer" className="size-9 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                  <Twitter className="size-4" />
                </a>
                <a href="https://github.com/Domain Monster " target="_blank" rel="noreferrer" className="size-9 flex items-center justify-center rounded-full border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                  <Github className="size-4" />
                </a>
              </div> */}
              <p className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-wider mt-6">
                &copy; {new Date().getFullYear()} Domain Monster. All rights reserved.
              </p>
            </div>
            
            <div className="flex flex-col gap-4">
              <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">Product</p>
              <ul className="flex flex-col gap-3">
                <li><a href="#features" className="text-sm font-medium transition-colors hover:text-primary">Features</a></li>
                <li><a href="#how-it-works" className="text-sm font-medium transition-colors hover:text-primary">How it works</a></li>
                <li><a href="#pricing" className="text-sm font-medium transition-colors hover:text-primary">Pricing</a></li>
                <li><a href="/offer" className="text-sm font-medium transition-colors hover:text-primary">Alpha Program</a></li>
              </ul>
            </div>

            <div className="flex flex-col gap-4">
              <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">Resources</p>
              <ul className="flex flex-col gap-3">
                <li><a href="http://77.42.88.70/docs" target="_blank" rel="noreferrer" className="text-sm font-medium transition-colors hover:text-primary">Documentation</a></li>
                <li><a href="http://77.42.88.70/openapi.json" target="_blank" rel="noreferrer" className="text-sm font-medium transition-colors hover:text-primary">OpenAPI Spec</a></li>
                <li><a href="/llms.txt" className="text-sm font-medium transition-colors hover:text-primary">Agent Guide (llms.txt)</a></li>
              </ul>
            </div>

            <div className="flex flex-col gap-4">
              <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">Legal</p>
              <ul className="flex flex-col gap-3">
                <li><a href="/privacy" className="text-sm font-medium transition-colors hover:text-primary">Privacy</a></li>
                <li><a href="/terms" className="text-sm font-medium transition-colors hover:text-primary">Terms</a></li>
                <li><a href="mailto:hello@domain.any.monster" className="text-sm font-medium transition-colors hover:text-primary">Support</a></li>
              </ul>
            </div>
          </div>
        </Container>
      </div>
    </footer>
  )
}
