"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton = React.forwardRef<
  HTMLDivElement,
  SkeletonProps
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      "animate-pulse rounded-md bg-muted",
      className
    )}
    {...props}
  />
));
Skeleton.displayName = "Skeleton";
