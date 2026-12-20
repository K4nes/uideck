import type { IconComponent, IconProps } from "reicon-react";
import { cn } from "@/shared/lib/cn";

export interface IconWrapperProps extends Omit<IconProps, "size"> {
  icon: IconComponent;
  size?: IconProps["size"];
}

export function Icon({
  icon: Reicon,
  size = 18,
  className,
  ...props
}: IconWrapperProps) {
  return (
    <span
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center",
        className,
      )}
    >
      <Reicon size={size} {...props} />
    </span>
  );
}
