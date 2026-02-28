import { cn } from "@/lib/utils"

interface ImagePlaceholderProps {
  label: string
  className?: string
  aspectRatio?: string
}

export function ImagePlaceholder({ label, className, aspectRatio = "aspect-video" }: ImagePlaceholderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center border border-dashed border-border bg-muted/30 p-6 text-center",
        aspectRatio,
        className,
      )}
    >
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  )
}
