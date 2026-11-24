import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

/* Mini bank-card chip shown on offer photos, e.g. "City Bank · Amex · BOGO". */
export function CardBadge({ bank, network, benefit, highlight, className }: { bank: string; network?: string | null; benefit?: string | null; highlight?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[0.6rem] font-bold shadow-card",
        highlight ? "bg-accent text-accent-foreground" : "bg-header text-header-foreground",
        className,
      )}
    >
      <CreditCard className="size-3" />
      {bank}{network && network !== bank ? ` · ${network}` : ""}{benefit ? ` · ${benefit}` : ""}
    </span>
  );
}
