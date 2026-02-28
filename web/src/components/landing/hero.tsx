import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router"
import { motion } from "motion/react"
import { Container } from "./container"
import { ArrowUp, Check } from "lucide-react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { useCtaDialog } from "./cta-dialog"
import { Badge } from "../ui/badge"

const PLACEHOLDER_PREFIX = "Ask Domain Monster to create "
const PLACEHOLDER_SUFFIXES = [
  "a website for my bookkeeping service...",
  "a landing website for my SaaS...",
  "a local roofing website with lead forms...",
  "an ecommerce website for one product...",
  "a consulting website with calendar booking...",
  "a website for my travel brand...",
]

function useDynamicPlaceholder() {
  const [suffixIndex, setSuffixIndex] = useState(0)
  const [typed, setTyped] = useState("")
  const isDeleting = useRef(false)

  useEffect(() => {
    const full = PLACEHOLDER_SUFFIXES[suffixIndex]

    if (typed.length === 0) {
      if (isDeleting.current) {
        isDeleting.current = false
        const t = setTimeout(
          () => setSuffixIndex((i) => (i + 1) % PLACEHOLDER_SUFFIXES.length),
          0
        )
        return () => clearTimeout(t)
      }
      const t = setTimeout(
        () => setTyped(full.slice(0, 1)),
        20
      )
      return () => clearTimeout(t)
    }

    if (typed.length < full.length && !isDeleting.current) {
      const t = setTimeout(
        () => setTyped(full.slice(0, typed.length + 1)),
        50
      )
      return () => clearTimeout(t)
    }

    if (typed.length === full.length) {
      isDeleting.current = true
      const t = setTimeout(
        () => setTyped((prev) => prev.slice(0, -1)),
        3000
      )
      return () => clearTimeout(t)
    }

    // Deleting
    const t = setTimeout(() => setTyped((prev) => prev.slice(0, -1)), 50)
    return () => clearTimeout(t)
  }, [suffixIndex, typed])

  return PLACEHOLDER_PREFIX + typed
}

export function Hero() {
  const [prompt, setPrompt] = useState("")
  const navigate = useNavigate()
  const { openCtaDialog } = useCtaDialog()
  const placeholder = useDynamicPlaceholder()

  function handleSubmit() {
    const trimmedPrompt = prompt.trim()
    if (!trimmedPrompt) return
    navigate(`/generate?prompt=${encodeURIComponent(trimmedPrompt)}`)
  }

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 h-full w-full bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-size-[24px_24px] bg-position-[calc(50%-12px)_0] mask-[radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      <div className="absolute inset-0 -z-10 h-full w-full bg-[linear-gradient(to_right,#8080800E_1px,transparent_1px),linear-gradient(to_bottom,#8080800E_1px,transparent_1px)] bg-size-[120px_120px] bg-position-[calc(50%-60px)_0] mask-[radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      
      <Container className="relative flex flex-col items-center justify-center pt-28 pb-20 px-4 md:px-8">
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex flex-col items-center text-center"
        >
            <Badge variant="outline" onClick={() => openCtaDialog()} className="border-blue-500/10 bg-blue-50 gap-2 px-2 pr-3 py-1 text-xs font-medium text-blue-500 mb-8">
            <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            Alpha Release • Join the Waitlist
            </Badge>

            <h1 className="max-w-4xl text-5xl font-semibold tracking-tight md:text-7xl lg:text-8xl bg-linear-to-b from-foreground to-foreground/70 bg-clip-text text-transparent pb-2">
            From{" "}idea to{" "}live{" "}business
            </h1>

            <p className="mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl leading-relaxed">
            From prompt to live domain: domain decision, Namecheap registration, site generation, Cloudflare deploy, and x402 + Openfort payments.
            </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          className="mt-12 w-full max-w-xl relative group"
        >
            <div className="absolute -inset-1 bg-linear-to-r from-primary/20 via-primary/10 to-primary/20 rounded-3xl blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-500" />
            <InputGroup className="relative rounded-[24px] bg-background/80 backdrop-blur-xl p-2 shadow-2xl border border-border/50 ring-1 ring-white/10">
            <InputGroupTextarea
              placeholder={placeholder}
              rows={1}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              className="min-h-[60px] resize-none border-none bg-transparent px-4 py-4 text-base placeholder:text-muted-foreground/50 focus-visible:ring-0"
            />
            <InputGroupAddon align="block-end" className="flex justify-end pl-2 pb-0 pr-0">
              <InputGroupButton
                size="icon-sm"
                onClick={handleSubmit}
                disabled={!prompt.trim()}
                className="size-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-sm"
              >
                <ArrowUp className="size-5" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>

          <div className="mt-6 flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Check className="size-4 text-primary" />
              Built for OpenClaw bots
            </span>
            <span className="flex items-center gap-2">
              <Check className="size-4 text-primary" />
              x402 payments
            </span>
            <span className="flex items-center gap-2">
              <Check className="size-4 text-primary" />
              Openfort signing
            </span>
          </div>
        </motion.div>
      </Container>
    </section>
  )
}
