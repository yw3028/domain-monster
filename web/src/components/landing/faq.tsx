import { Container, Divider } from "./container"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const faqs = [
  {
    question: "How much does it cost?",
    answer:
      "Pricing is quote-based. You see the exact domain + service fees before payment, including optional generation/deploy charges when selected.",
  },
  {
    question: "What is included in the quote?",
    answer:
      "Registrar domain cost, platform fee, and optional deployment/generation fees are shown transparently in one checkout summary before you pay.",
  },
  {
    question: "How does x402 payment work for agents?",
    answer:
      "Agents request a protected endpoint and receive an HTTP 402 payment requirement. They pay, retry with the x-payment header, and then receive access plus an x-payment-response proof.",
  },
  {
    question: "Where does Openfort fit in?",
    answer:
      "Openfort provides wallet infrastructure plus policy controls (allowlists, limits, approvals) so agent payments are signed safely and remain auditable.",
  },
  {
    question: "Which agents are supported?",
    answer:
      "Domain Monster is designed for external agents such as Clawdbot and OpenClaw, plus any MCP-compatible client that can execute the x402 payment flow.",
  },
  {
    question: "Can my OpenClaw bot call this directly?",
    answer: "Yes, via API workflow.",
  },
  {
    question: "Can I modify the code myself?",
    answer:
      "Yes. You get a clean website codebase your team can edit, extend, and deploy independently.",
  },
  {
    question: "How long does generation take?",
    answer:
      "Market research is available in minutes. Website generation and launch setup typically take a few minutes, depending on complexity.",
  },
  {
    question: "Who is Domain Monster built for?",
    answer:
      "Entrepreneurs, indie makers, teams, and AI operators who want to launch websites fast with production-quality output and programmatic payments.",
  },
  {
    question: "What if I already have a design?",
    answer:
      "That works. We can use your existing design direction and focus on implementation, domain setup, and deployment. Market research still helps validate your decisions against real data.",
  },
]

export function FAQ() {
  return (
    <section id="faq">
      <Divider />
      <Container className="flex flex-col items-center px-4 py-24 md:px-8 bg-muted/5">
        <p className="text-sm font-medium text-primary">FAQ</p>
        <h2 className="mt-4 text-center text-3xl font-medium tracking-tight md:text-5xl">
          Common questions
        </h2>
        <p className="mt-4 text-center text-lg text-muted-foreground max-w-lg">
          Everything you need to know about Domain Monster
        </p>
      </Container>
      <Divider />
      <Container>
        <div className="bg-background">
            <Accordion type="single" collapsible className="w-full divide-y divide-border">
            {faqs.map((faq, i) => (
                <AccordionItem key={i} value={`item-${i}`} >
                <AccordionTrigger className="px-6 py-6 md:px-8 md:py-8 text-left text-lg font-medium hover:no-underline hover:bg-muted/30 transition-colors">
                    {faq.question}
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6 md:px-8 md:pb-8 text-base text-muted-foreground leading-relaxed max-w-3xl">
                    {faq.answer}
                </AccordionContent>
                </AccordionItem>
            ))}
            </Accordion>
        </div>
      </Container>
    </section>
  )
}
