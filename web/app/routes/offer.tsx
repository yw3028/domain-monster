import { Container, Divider } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, ShieldCheck, Star, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router";

export function meta() {
  return [
    { title: "Join the Alpha | Domain Monster" },
    { name: "description", content: "Get early access to Domain Monster and launch your website." },
  ];
}

export default function Offer() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    // Mock submission
    setTimeout(() => setSubmitted(true), 1000);
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full text-center space-y-6"
        >
            <div className="h-20 w-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto">
                <Check className="size-10" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">You're in.</h1>
            <p className="text-muted-foreground text-lg">
                We've added {email} to the priority alpha list. <br />
                Keep an eye on your inbox for your invite code.
            </p>
            <Button asChild variant="outline" className="mt-8">
                <Link to="/">Back to Home</Link>
            </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <Container className="max-w-[1200px] flex h-16 items-center justify-between px-4 md:px-8">
            <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">
                &larr; Back to Domain Monster 
            </Link>
            <div className="text-xs font-medium px-2 py-1 bg-amber-500/10 text-amber-500 rounded-full border border-amber-500/20">
                Alpha Access
            </div>
        </Container>
      </header>

      <main>
        <Container className="max-w-[1200px] pt-32 pb-24 px-4 md:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24">
                
                {/* Visual / Benefits Side */}
                <div className="space-y-12">
                     <div>
                        <motion.h1 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-4xl md:text-6xl font-semibold tracking-tight mb-6"
                        >
                            Ship first
                        </motion.h1>
                        <motion.p 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-xl text-muted-foreground leading-relaxed"
                        >
                            Secure your spot in the Domain Monster Alpha. <br />
                            Get early access to our market intelligence engine and website launch pipeline.
                        </motion.p>
                     </div>

                     <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="space-y-6"
                     >
                        <div className="flex gap-4 items-start">
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                <Zap className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-lg font-medium">Priority Generation Queue</h3>
                                <p className="text-muted-foreground">Skip the waitlist for website generation. Your launches run first.</p>
                            </div>
                        </div>

                        <div className="flex gap-4 items-start">
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                <ShieldCheck className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-lg font-medium">Founder Support</h3>
                                <p className="text-muted-foreground">Direct slack channel with our engineering team to help you ship.</p>
                            </div>
                        </div>

                         <div className="flex gap-4 items-start">
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                <Star className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-lg font-medium">Early Adopter Pricing</h3>
                                <p className="text-muted-foreground">Get priority access to quote-based launch pricing as we expand production coverage.</p>
                            </div>
                        </div>
                     </motion.div>
                </div>

                {/* Form Side */}
                <div className="lg:pt-8">
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="rounded-3xl border border-border bg-card p-8 shadow-2xl relative overflow-hidden"
                    >
                        {/* Glow effect */}
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-primary/20 blur-3xl opacity-50 pointer-events-none" />

                        <div className="relative">
                            <h2 className="text-2xl font-semibold mb-2">Alpha Application</h2>
                            <p className="text-sm text-muted-foreground mb-8">Limited spots available for this batch.</p>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input 
                                        id="email" 
                                        type="email" 
                                        placeholder="you@company.com" 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required 
                                        className="h-12 bg-background/50"
                                    />
                                </div>

                                <div className="space-y-4 pt-2">
                                    <div className="flex items-start space-x-3">
                                        <Checkbox id="terms" required className="mt-1" />
                                        <Label htmlFor="terms" className="text-sm font-normal text-muted-foreground leading-snug">
                                            I understand this is an Alpha product. Features may change and occasional bugs are expected.
                                        </Label>
                                    </div>
                                     <div className="flex items-start space-x-3">
                                        <Checkbox id="marketing" className="mt-1" />
                                        <Label htmlFor="marketing" className="text-sm font-normal text-muted-foreground leading-snug">
                                            Send me product updates and website market trends.
                                        </Label>
                                    </div>
                                </div>

                                <Button type="submit" size="lg" className="w-full text-base h-12" disabled={!email}>
                                    Join Waitlist &rarr;
                                </Button>
                                
                                <p className="text-xs text-center text-muted-foreground pt-4">
                                    We respect your inbox. Unsubscribe at any time.
                                </p>
                            </form>
                        </div>
                    </motion.div>
                </div>

            </div>
        </Container>
        <Divider />
      </main>
    </div>
  );
}
