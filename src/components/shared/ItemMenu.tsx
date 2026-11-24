import { useState } from "react";
import { Bookmark, Flag, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ReportDialog } from "./ReportDialog";
import { useInteractionActions, useRequireSignIn, type ItemType } from "@/hooks/use-interactions";
import { cn } from "@/lib/utils";

/* Three-dot Save / Report menu used on posts, offers and tips. */
export function ItemMenu({ type, id, className }: { type: ItemType; id: string; className?: string }) {
  const { save, report, isSaved } = useInteractionActions();
  const requireSignIn = useRequireSignIn();
  const [reporting, setReporting] = useState(false);
  const saved = isSaved(type, id);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Save or report"
          className={cn("shrink-0 rounded-full p-1.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", className)}
          onClick={(e) => e.stopPropagation()}
        >
          <MoreVertical className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-2xl">
          <DropdownMenuItem className="rounded-xl" onSelect={() => save.mutate({ type, id })}>
            <Bookmark className={cn(saved && "fill-current")} />
            {saved ? "Unsave" : "Save"}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="rounded-xl"
            onSelect={() => { if (requireSignIn("report this")) setReporting(true); }}
          >
            <Flag />
            Report
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog open={reporting} onOpenChange={setReporting} onSubmit={(reason) => report.mutate({ type, id, reason })} />
    </>
  );
}
