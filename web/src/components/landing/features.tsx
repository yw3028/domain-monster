import { motion } from "motion/react"
import { Container, Divider } from "./container"
import { TrendingUp, Palette, Bot, Search, Database, Lock, Zap, Cloud, Layers } from "lucide-react"
import { MarketAnalysisVisualization } from "./features/market-analysis-visualization"

const stack = [
  {
    title: "Domain Registration",
    icon: Lock,
    desc: "Namecheap-ready domain suggestions and registration guidance",
    color: "bg-emerald-500/10 text-emerald-500",
  },
  {
    title: "Content & Forms",
    icon: Database,
    desc: "Structured pages, editable sections, and lead-capture forms",
    color: "bg-emerald-500/10 text-emerald-500",
  },
  {
    title: "SEO & Analytics",
    icon: Bot,
    desc: "Meta tags, sitemap, schema, and analytics hooks preconfigured",
    color: "bg-blue-500/10 text-blue-500",
  },
  {
    title: "Agent Payments",
    icon: Zap,
    desc: "x402 payment-required flow for machine-to-machine checkout",
    color: "bg-blue-500/10 text-blue-500",
  },
  {
    title: "Deploy Automation",
    icon: Cloud,
    desc: "Publish and preview changes with a Cloudflare Pages pipeline",
    color: "bg-orange-500/10 text-orange-500",
  },
  {
    title: "Operations Setup",
    icon: Lock,
    desc: "Openfort wallet support for secure USDC payment execution",
    color: "bg-orange-500/10 text-orange-500",
  },
]

const apiExampleSnippet = `POST /agent/plan
{ "message": "Launch a site for my AI bookkeeping startup" }

POST /provision
{ "domain": "bookkeepflow.com", "prompt": "...", "payment": "x402" }

GET /jobs/:id
{ "status": "completed", "result": { "liveUrl": "https://example.pages.dev" } }`

function ApiExampleCard() {
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-background">
      <div className="border-b border-border px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        API example
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed text-foreground">
        {apiExampleSnippet}
      </pre>
    </div>
  )
}

export function Features() {
  return (
    <section id="features">
        <Divider /> 
        {/* Feature 1: Market Intelligence */}
        <Container>
            <div className="bg-background overflow-hidden relative z-10">
                <div className="grid lg:grid-cols-2 lg:divide-x divide-border">
                    <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="p-8 md:p-12 flex flex-col justify-center"
                    >
                        <div className="self-start inline-flex items-center gap-2 rounded-full border border-blue-500/10 bg-blue-500/5 px-3 py-1 text-xs font-medium text-blue-500 mb-6">
                            <TrendingUp className="size-3" />
                            Market Intelligence
                        </div>
                        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6">
                            Don't guess<br />
                            <span className="text-muted-foreground">Copy what works</span>
                        </h2>
                        <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-lg">
                            The top websites in your niche spent years iterating on messaging, offers, and conversion funnels.
                            We analyzed them for you.
                        </p>
                        
                        <ul className="space-y-4">
                            {[
                                "Niche-specific homepage structure",
                                "High-conversion CTA placement",
                                "Proven lead capture patterns"
                            ].map((item) => (
                                <li key={item} className="flex items-center gap-3">
                                    <div className="h-6 w-6 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                                        <Search className="size-3" />
                                    </div>
                                    <span className="font-medium text-sm">{item}</span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        className="bg-muted/5 flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-blue-500/5 to-transparent"
                    >
                         <MarketAnalysisVisualization />
                    </motion.div>
                </div>
            </div>
        </Container>

        <Divider />

        {/* Feature 2: Agent Commerce */}
        <Container>
            <div className="bg-background overflow-hidden relative z-10">
                <div className="grid lg:grid-cols-2 lg:divide-x divide-border">
                    
                    <motion.div 
                         initial={{ opacity: 0, scale: 0.95 }}
                         whileInView={{ opacity: 1, scale: 1 }}
                         viewport={{ once: true }}
                         className="order-last lg:order-first bg-muted/5 flex items-center justify-center bg-gradient-to-bl from-cyan-500/5 to-transparent px-8"
                    >
                        <ApiExampleCard />
                    </motion.div>

                    <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="p-8 md:p-12 flex flex-col justify-center"
                    >
                        <div className="self-start inline-flex items-center gap-2 rounded-full border border-cyan-500/10 bg-cyan-500/5 px-3 py-1 text-xs font-medium text-cyan-500 mb-6">
                            <Palette className="size-3" />
                            Agent Commerce
                        </div>
                        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight mb-6">
                            Built for{" "}
                            <span className="text-muted-foreground">agent-to-agent checkout</span>
                        </h2>
                        <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-lg">
                            Domain Monster can be called by external agents like Clawdbot and OpenClaw, with x402 payment handshakes and Openfort wallet signing for USDC.
                        </p>

                        <ul className="space-y-4">
                            {[
                                "Works with MCP-compatible clients and agent frameworks",
                                "x402 payment-required flow over standard HTTP",
                                "Openfort policy controls (allowlists, limits, approvals) with auditable payment trails"
                            ].map((item) => (
                                <li key={item} className="flex items-center gap-3">
                                    <div className="h-6 w-6 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-500 shrink-0">
                                        <Bot className="size-3" />
                                    </div>
                                    <span className="font-medium text-sm">{item}</span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                </div>
            </div>
        </Container>

        <Divider />

        {/* Feature 3: Last Mile */}
        <Container>
            <div className="bg-background overflow-hidden relative z-10">
            <div className="grid lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">
                
                {/* Left Column: Heading */}
                <div className="p-8 md:p-12 flex flex-col justify-between bg-muted/5">
                <div>
                    <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-500/10 bg-emerald-500/5 px-3 py-1 text-xs font-medium text-emerald-500 mb-6"
                    >
                    <Layers className="size-3" />
                    The Last Mile Problem
                    </motion.div>
                    
                    <motion.h2 
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 }}
                    className="text-3xl md:text-5xl font-semibold tracking-tight mb-6"
                    >
                    We handle the boring infrastructure
                    </motion.h2>
                    
                    <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                    className="text-lg text-muted-foreground leading-relaxed"
                    >
                    Most projects die before launch because domain setup, DNS, and deployment become a bottleneck.
                    <br /><br />
                    Domain Monster guides domain registration on <span className="text-foreground font-semibold">Namecheap</span>, generates a complete website codebase, and sets up deployment on <span className="text-foreground font-semibold">Cloudflare Pages</span>. It also supports <span className="text-foreground font-semibold">x402 + Openfort</span> so other agents can pay and trigger launches programmatically.
                    </motion.p>
                </div>
                </div>

                {/* Right Column: Stack List */}
                <div className="flex flex-col divide-y divide-border bg-background bg-gradient-to-br from-emerald-500/5 to-transparent">
                {stack.map((item, i) => (
                    <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="group flex items-start gap-6 p-6 md:p-8"
                    >
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 mt-1 ${item.color} bg-opacity-10`}>
                        <item.icon className="size-5" />
                    </div>
                    <div>
                        <h3 className="font-medium text-base text-foreground group-hover:text-primary transition-colors">{item.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                        {item.desc}
                        </p>
                    </div>
                    </motion.div>
                ))}
                </div>

            </div>
            </div>
        </Container>
    </section>
  )
}
