import type { SVGProps } from "react";

import { cn } from "@/shared/lib/cn";

export function BrandMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cn("size-5 shrink-0", className)}
      {...props}
    >
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M 35.5 8 H 45 A 11 11 0 0 1 56 19 V 19.1 A 3.5 3.5 0 0 1 52.5 22.6 H 35.5 A 3.5 3.5 0 0 1 32 19.1 V 11.5 A 3.5 3.5 0 0 1 35.5 8 Z"
      />
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M 35.5 28.1 H 52.5 A 3.5 3.5 0 0 1 56 31.6 V 45 A 11 11 0 0 1 45 56 H 35.5 A 3.5 3.5 0 0 1 32 52.5 V 31.6 A 3.5 3.5 0 0 1 35.5 28.1 Z"
      />
      <path
        fillRule="evenodd"
        fill="var(--accent)"
        d="M 19 8 H 23 A 3.5 3.5 0 0 1 26.5 11.5 V 52.5 A 3.5 3.5 0 0 1 23 56 H 19 A 11 11 0 0 1 8 45 V 19 A 11 11 0 0 1 19 8 Z"
      />
    </svg>
  );
}
