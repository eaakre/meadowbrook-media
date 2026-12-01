import { cn } from "@meadowbrook/ui-core";
import type { ReactNode } from "react";

export interface __Pascal__Props {
  title: string;
  children?: ReactNode;
  className?: string;
}

/** Client-specific component. Build from @meadowbrook/ui-core atoms where possible. */
export function __Pascal__({ title, children, className }: __Pascal__Props) {
  return (
    <div className={cn("rounded-lg border border-border p-6", className)}>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children ? <div className="mt-2 text-muted-foreground">{children}</div> : null}
    </div>
  );
}
