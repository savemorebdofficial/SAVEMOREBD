import { Check, ChevronDown, MapPin, Search } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { searchByName } from "@/lib/card-filters";
import { cn } from "@/lib/utils";

type Place = { id: string; name: string; country: string | null };

/** One button that opens a searchable list of places. `value` is a place id or "all". */
export function PlacePicker({ places, value, onChange }: { places: readonly Place[]; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = places.find((p) => p.id === value);
  const results = searchByName(places, query);
  const choose = (id: string) => { onChange(id); setOpen(false); setQuery(""); };
  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}>
      <SheetTrigger className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border border-outline-strong bg-card px-3.5 text-xs font-bold text-foreground hover:bg-muted">
        <MapPin className="size-4 shrink-0" />
        <span className="truncate">{current?.name ?? "All places"}</span>
        <ChevronDown className="size-4 shrink-0" />
      </SheetTrigger>
      <SheetContent side="bottom" className="flex max-h-[85vh] flex-col rounded-t-3xl p-0">
        <SheetHeader className="px-5 pt-5 text-left">
          <SheetTitle className="font-display">Choose a place</SheetTitle>
          <SheetDescription>Search for where you're going.</SheetDescription>
        </SheetHeader>
        <label className="relative mx-5 mt-3 block">
          <span className="sr-only">Search places</span>
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places"
            className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        </label>
        <ul className="mt-3 flex-1 overflow-y-auto px-3 pb-6" aria-label="Places">
          {!query.trim() && <PlaceRow name="All places" on={value === "all"} onClick={() => choose("all")} />}
          {results.map((p) => <PlaceRow key={p.id} name={p.name} sub={p.country} on={p.id === value} onClick={() => choose(p.id)} />)}
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No places match “{query.trim()}”.</li>}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

function PlaceRow({ name, sub, on, onClick }: { name: string; sub?: string | null; on: boolean; onClick: () => void }) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm hover:bg-muted", on && "font-bold")}>
        <MapPin className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{name}</span>
          {sub && <span className="block text-xs text-muted-foreground">{sub}</span>}
        </span>
        {on && <Check className="size-4 shrink-0 text-accent" />}
      </button>
    </li>
  );
}
