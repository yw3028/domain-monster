import React from "react";
import { cn } from "@/lib/utils";
import defaultFrame from "@/assets/iphone-frame@3x.png";

type PhoneFrameProps = {
  children?: React.ReactNode;
  className?: string;
  frameSrc?: string;
  frameClassName?: string;
  /** Optional: image to render as the inner screen */
  screenSrc?: string;
  /** Tailwind classes for the inner screen container */
  screenClassName?: string;
  /** Alt text for the frame image */
  alt?: string;
};

/**
 * PhoneFrame renders a device frame PNG with a transparent center and positions an inner screen.
 * Based on @3x asset with transparent screen inset of ~5.03% (horizontal) and ~1.92% (vertical).
 */
export function PhoneFrame({
  children,
  className,
  frameSrc = defaultFrame,
  frameClassName,
  screenSrc,
  screenClassName,
  alt = "iPhone frame",
}: PhoneFrameProps) {
  return (
    <div
      className={cn(
        "relative w-full aspect-[0.4932]",
        className
      )}
    >
      {/* Inner screen area - positioned by percentage insets computed from asset margins */}
      <div
        className={cn(
          "absolute inset-[1.92%_5.03%] rounded-[8%] overflow-hidden bg-white",
          screenClassName
        )}
      >
        {screenSrc ? (
          <img
            fetchPriority="high"
            src={screenSrc}
            alt="App screen"
            className="w-full h-full object-cover"
          />
        ) : (
          children
        )}
      </div>

      {/* Frame */}
      <img
        fetchPriority="high"
        src={frameSrc}
        alt={alt}
        className={cn("block w-full h-auto select-none pointer-events-none relative z-30", frameClassName)}
        draggable={false}
      />
    </div>
  );
}

export default PhoneFrame;
