"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SeparatorProps
  extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
  className?: string;
}

export const Separator = React.forwardRef<
  HTMLHRElement,
  SeparatorProps
>(({ className, orientation = "horizontal", decorative = true, ...props }, ref) => (
  <hr
    ref={ref}
    className={cn(
      "relative w-full flex-shrink-0 bg-border border-0",
      orientation === "horizontal" ? "h-[1px]" : "w-[1px] h-full",
      className
    )}
    aria-orientation={orientation}
    aria-hidden={decorative}
    {...props}
  />
));
Separator.displayName = "Separator";
