import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const reasons = ["Misleading price or offer", "Offer has expired", "Spam or advertising", "Something else"];

export function ReportDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState(reasons[0]!);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>Report this</DialogTitle>
          <DialogDescription>Tell us what's wrong. Our team reviews every report.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {reasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              aria-pressed={reason === r}
              className={cn(
                "rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
                reason === r ? "border-header bg-header text-header-foreground" : "border-border hover:bg-muted",
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="rounded-full" onClick={() => { onSubmit(reason); onOpenChange(false); }}>Send report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
