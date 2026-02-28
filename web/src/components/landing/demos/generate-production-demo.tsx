import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { Cloud, Globe } from "lucide-react"

const FILES = ["index.tsx", "content.json", "sitemap.xml", "styles.css", "contact-form.ts", "wrangler.toml"]

type NodeStatus = "idle" | "active" | "building" | "submitting" | "done"

function ConnectionLine({
  direction,
  active,
  className = "",
}: {
  direction: "down" | "down-left" | "down-right"
  active: boolean
  className?: string
}) {
  const paths: Record<string, string> = {
    down: "M20 0 L20 40",
    "down-left": "M30 0 Q30 20 6 40",
    "down-right": "M10 0 Q10 20 34 40",
  }
  return (
    <svg
      width="40"
      height="30"
      viewBox="0 0 40 40"
      className={`${className}`}
      fill="none"
    >
      <motion.path
        d={paths[direction]}
        className={active ? "stroke-emerald-500 dark:stroke-emerald-500" : "stroke-border"}
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: active ? 1 : 0 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
    </svg>
  )
}

function PipelineNode({
  label,
  icon,
  status,
  statusLabel,
}: {
  label: string
  icon?: React.ReactNode
  status: NodeStatus
  statusLabel?: string
}) {
  const borderColor =
    status === "done"
      ? "border-emerald-500/40"
      : status === "active" || status === "building" || status === "submitting"
        ? "border-amber-500/30 dark:border-amber-400/30"
        : "border-border"

  const bgColor =
    status === "done"
      ? "bg-emerald-500/[0.06]"
      : status === "active" || status === "building" || status === "submitting"
        ? "bg-amber-500/[0.06] dark:bg-amber-400/[0.04]"
        : "bg-background/60 dark:bg-white/[0.02]"

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={`rounded-lg border ${borderColor} ${bgColor} px-3 py-2 flex flex-col items-center gap-0.5 transition-colors duration-500 min-w-[90px]`}
    >
      <div className="flex items-center gap-1.5 shrink-0">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <span className="text-foreground/70 text-[10px] md:text-[11px] font-medium whitespace-nowrap">
          {label}
        </span>
      </div>
      {/* Fixed height so layout doesn't jump when status appears/changes */}
      <div className="h-4 min-h-4 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={statusLabel ?? "idle"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className={`text-[9px] md:text-[10px] font-medium ${
              status === "done"
                ? "text-emerald-600 dark:text-emerald-400/80"
                : status === "submitting" || status === "building"
                  ? "text-amber-600 dark:text-amber-400/70"
                  : "text-muted-foreground/50"
            }`}
          >
            {statusLabel ?? "Waiting…"}
          </motion.span>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export function GenerateProductionDemo() {
  const [phase, setPhase] = useState(0)
  const [fileIndex, setFileIndex] = useState(0)
  const [codegenStatus, setCodegenStatus] = useState<NodeStatus>("idle")
  const [domainStatus, setDomainStatus] = useState<NodeStatus>("idle")
  const [cloudflareStatus, setCloudflareStatus] = useState<NodeStatus>("idle")
  const [dnsStatus, setDnsStatus] = useState<NodeStatus>("idle")

  useEffect(() => {
    let cancelled = false
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

    async function run() {
      while (!cancelled) {
        setPhase(0)
        setFileIndex(0)
        setCodegenStatus("idle")
        setDomainStatus("idle")
        setCloudflareStatus("idle")
        setDnsStatus("idle")

        await wait(500)
        if (cancelled) return

        setCodegenStatus("active")
        for (let i = 0; i < FILES.length; i++) {
          if (cancelled) return
          setFileIndex(i)
          await wait(400)
        }
        setCodegenStatus("done")
        await wait(500)
        if (cancelled) return

        setPhase(1)
        setDomainStatus("building")
        await wait(1800)
        if (cancelled) return
        setDomainStatus("done")
        await wait(400)
        if (cancelled) return

        setPhase(2)
        setCloudflareStatus("submitting")
        setDnsStatus("submitting")
        await wait(1200)
        if (cancelled) return
        setCloudflareStatus("done")
        await wait(400)
        if (cancelled) return
        setDnsStatus("done")
        setPhase(3)
        await wait(2500)
        if (cancelled) return
      }
    }

    run()
    return () => { cancelled = true }
  }, [])

  const codegenLabel =
    codegenStatus === "done"
      ? "Complete ✓"
      : codegenStatus === "active"
        ? "Generating…"
        : "Waiting…"

  const domainLabel =
    domainStatus === "done"
      ? "Registered ✓"
      : domainStatus === "building"
        ? "Registering…"
        : "Waiting…"

  const cloudflareLabel =
    cloudflareStatus === "done"
      ? "Live ✓"
      : cloudflareStatus === "submitting"
        ? "Deploying…"
        : "Waiting…"

  const dnsLabel =
    dnsStatus === "done"
      ? "Configured ✓"
      : dnsStatus === "submitting"
        ? "Configuring…"
        : "Waiting…"

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-background font-sans text-xs shadow-xl"
      style={{ aspectRatio: "4/3" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border/60 p-5 pt-4">
        <div className="size-2 rounded-full bg-emerald-500" />
        <span className="text-muted-foreground text-[10px] font-medium">Launch Pipeline</span>
      </div>

      {/* Pipeline */}
      <div className="flex flex-col items-center gap-0">
        <PipelineNode
          label="Website Generation"
          status={codegenStatus}
          statusLabel={codegenLabel}
        />

        {/* Fixed-height slot so layout doesn't jump when FILES appear */}
        <div className="h-6 min-h-6 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {codegenStatus === "active" && (
              <motion.div
                key="files"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-4 overflow-hidden flex items-center"
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={fileIndex}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="text-muted-foreground/50 text-[9px] font-mono block"
                  >
                    {FILES[fileIndex]}
                  </motion.span>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <ConnectionLine direction="down" active={phase >= 1} className="-mt-6" />

        <PipelineNode
          label="Namecheap Domain"
          status={domainStatus}
          statusLabel={domainLabel}
          icon={
            domainStatus === "building" ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="size-3 border border-amber-500/50 dark:border-amber-400/50 border-t-transparent rounded-full"
              />
            ) : (
              <Globe size={12} />
            )
          }
        />

        <div className="flex items-start gap-0">
          <ConnectionLine direction="down-left" active={phase >= 2} />
          <ConnectionLine direction="down-right" active={phase >= 2} />
        </div>

        <div className="flex items-start gap-3 md:gap-4">
          <PipelineNode
            label="Cloudflare Pages"
            status={cloudflareStatus}
            statusLabel={cloudflareLabel}
            icon={<Cloud size={12} />}
          />
          <PipelineNode
            label="DNS + SSL"
            status={dnsStatus}
            statusLabel={dnsLabel}
            icon={<Globe size={12} />}
          />
        </div>
      </div>
    </div>
  )
}
