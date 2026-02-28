import { Button } from "@/components/ui/button"
import { Container } from "./container"
import { useCtaDialog } from "./cta-dialog"
import { cn } from "@/lib/utils"

export function Navigation() {
  const { openCtaDialog } = useCtaDialog()
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md">
      <Container className="flex h-14 items-center justify-between px-4 md:px-8">
        <a href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
          <Logo />
          <span className="text-lg font-bold tracking-tight">Domain Monster</span>
        </a>
        <div className="hidden md:flex items-center gap-10">
          <a href="#features" className="text-sm font-medium text-muted-foreground transition duration-200 hover:text-foreground">
            Features
          </a>
          <a href="#how-it-works" className="text-sm font-medium text-muted-foreground transition duration-200 hover:text-foreground">
            How it works
          </a>
          <a href="#pricing" className="text-sm font-medium text-muted-foreground transition duration-200 hover:text-foreground">
            Pricing
          </a>
          <a href="#faq" className="text-sm font-medium text-muted-foreground transition duration-200 hover:text-foreground">
            FAQ
          </a>
        </div>
        <Button size="sm" onClick={() => openCtaDialog()}>
          Start launch
        </Button>
      </Container>
      <div className="h-px w-full bg-border" />
    </nav>
  )
}

export function Logo(props: React.ComponentProps<"div">) {
  return (
    <div 
      {...props}
      className={cn("size-8 bg-cover bg-center bg-no-repeat", props.className)}
      style={{ backgroundImage: "url(/web-app-manifest-192x192.png)" }} 
    />
  )
}
