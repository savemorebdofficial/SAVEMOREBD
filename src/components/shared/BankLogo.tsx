import { cn } from "@/lib/utils";
import { Media } from "./Media";

/** A bank's profile photo, or a round badge with its initials until it uploads one. */
export function BankLogo({ bank, logo, className }: { bank: string; logo: string | null; className?: string }) {
  if (logo) return <Media src={logo} alt={`${bank} logo`} className={cn("size-14 shrink-0 rounded-full border border-border bg-card", className)} />;
  const initials = bank.split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  return (
    <span aria-hidden className={cn("flex size-14 shrink-0 items-center justify-center rounded-full bg-header font-display text-sm font-black text-header-foreground", className)}>
      {initials}
    </span>
  );
}
