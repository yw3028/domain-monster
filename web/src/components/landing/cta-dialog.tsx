import { createContext, useCallback, useContext, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Check, ExternalLink } from "lucide-react"

type CtaDialogOptions = { prompt?: string }

type CtaDialogContextValue = {
  openCtaDialog: (options?: CtaDialogOptions) => void
}

const CtaDialogContext = createContext<CtaDialogContextValue | null>(null)

export function useCtaDialog() {
  const ctx = useContext(CtaDialogContext)
  if (!ctx) {
    throw new Error("useCtaDialog must be used within CtaDialogProvider")
  }
  return ctx
}

export function CtaDialogProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [prompt, setPrompt] = useState<string>("")
  const [email, setEmail] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const openCtaDialog = useCallback((options?: CtaDialogOptions) => {
    setPrompt(options?.prompt ?? "")
    setEmail("")
    setSubmitted(false)
    setOpen(true)
  }, [])

  const handleOpenChange = useCallback((next: boolean) => {
    setOpen(next)
    if (!next) {
      setEmail("")
      setSubmitted(false)
      setPrompt("")
    }
  }, [])

  function handleWaitlistSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitted(true)

    const trimEmail = email.trim()
    const notificationText = prompt
      ? `📋 Website launch request\nEmail: ${trimEmail}\nPrompt: "${prompt}"`
      : `📧 Waitlist signup\nEmail: ${trimEmail}`
    const urlEncodedText = encodeURIComponent(notificationText)
    fetch(
      `https://klim.me/notification.php?text=${urlEncodedText}&chatId=-5159554102`,
      { method: "POST" }
    ).catch(() => {})

    setTimeout(() => {
      handleOpenChange(false)
      setSubmitted(false)
    }, 1800)
  }

  return (
    <CtaDialogContext.Provider value={{ openCtaDialog }}>
      {children}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{prompt ? "Get your launch brief" : "Join waitlist"}</DialogTitle>
            <DialogDescription>
              {prompt
                ? "Start with the live API flow (plan → provision → job polling), or leave your email for alpha onboarding help."
                : "Jump into live API docs now, or join the alpha list for onboarding updates."}
            </DialogDescription>
          </DialogHeader>

          {prompt ? (
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground italic">
              &ldquo;{prompt}&rdquo;
            </div>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-2">
            <Button asChild variant="outline" className="w-full">
              <a href="http://77.42.88.70/docs" target="_blank" rel="noreferrer">
                Open API docs
                <ExternalLink className="size-4" />
              </a>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <a href="/llms.txt" target="_blank" rel="noreferrer">
                View agent guide
                <ExternalLink className="size-4" />
              </a>
            </Button>
          </div>

          {submitted ? (
            <div className="flex items-center gap-2 py-4 text-sm font-medium text-green-600">
              <Check className="size-4" />
              You&rsquo;re on the list. We&rsquo;ll be in touch.
            </div>
          ) : (
            <form onSubmit={handleWaitlistSubmit} className="flex flex-col gap-3">
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
              <DialogFooter>
                <Button type="submit" disabled={!email.trim()} className="w-full sm:w-auto">
                  {prompt ? "Join alpha onboarding" : "Join waitlist"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </CtaDialogContext.Provider>
  )
}
