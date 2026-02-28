import { Comparison } from "@/components/landing/comparison";
import { CtaDialogProvider } from "@/components/landing/cta-dialog";
import { FAQ } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Navigation } from "@/components/landing/navigation";
import { Pricing } from "@/components/landing/pricing";
import { ProblemStatement } from "@/components/landing/problem-statement";
import { SocialProof } from "@/components/landing/social-proof";
import { LaunchProof } from "@/components/landing/launch-proof";
import type { Route } from "./+types/home";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function meta(_: Route.MetaArgs) {
  return [
    { title: "Domain Monster — AI Website Operator for Agents | x402 + Openfort" },
    {
      name: "description",
      content:
        "Domain Monster helps humans and agents launch websites: asks questions, handles research, suggests Namecheap domains, generates sites, deploys to Cloudflare Pages, and supports x402 + Openfort payments.",
    },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Domain Monster — Agent-Powered Website Launches" },
    {
      property: "og:description",
      content:
        "AI website operator for humans and agents with x402 + Openfort payments, Namecheap domain flow, and Cloudflare Pages deployment.",
    },
    { property: "og:url", content: "https://domain.any.monster" },
    { property: "og:image", content: "https://domain.any.monster/web-app-manifest-512x512.png" },
    { property: "og:image:alt", content: "Domain Monster logo" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: "Domain Monster — Agent-Powered Website Launches" },
    {
      name: "twitter:description",
      content:
        "AI website operator for humans and agents with x402 + Openfort payments, Namecheap domain flow, and Cloudflare Pages deployment.",
    },
    { name: "twitter:image", content: "https://domain.any.monster/web-app-manifest-512x512.png" },
  ];
}

export default function Home() {
  return (
    <CtaDialogProvider>
      <div className="min-h-svh">
        <Navigation />
        <main>
          <Hero />
          <ProblemStatement />
          <SocialProof />
          <LaunchProof />
          <Features />
          <HowItWorks />
          <Comparison />
          <Pricing />
          <FAQ />
        </main>
        <Footer />
      </div>
    </CtaDialogProvider>
  );
}
