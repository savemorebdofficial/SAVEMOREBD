import { Check, ChevronDown, ChevronLeft, ChevronRight, CreditCard, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { groupByBank, searchByName, type BankCardRow } from "@/lib/card-filters";
import { cn } from "@/lib/utils";
import { BankLogo } from "./BankLogo";
import { Media } from "./Media";

/** One button that opens a list of banks; tap a bank to pick its cards. Several cards from several banks can be chosen. */
export function CardPicker({ cards, selected, onChange, myCards, label = "Cards" }: { cards: readonly BankCardRow[]; selected: ReadonlySet<string>; onChange: (next: Set<string>) => void; myCards: ReadonlySet<string>; label?: string }) {
  const [open, setOpen] = useState(false);
  const [bank, setBank] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const groups = useMemo(() => groupByBank(cards), [cards]);
  const banks = searchByName(groups.map((g) => ({ ...g, name: g.bank })), query);
  const openGroup = groups.find((g) => g.bank === bank) ?? null;
  const toggle = (id: string) => { const next = new Set(selected); if (next.has(id)) next.delete(id); else next.add(id); onChange(next); };
  const allMine = myCards.size > 0 && [...myCards].every((id) => selected.has(id));
  const reset = (o: boolean) => { setOpen(o); if (!o) { setBank(null); setQuery(""); } };

  return (
    <Sheet open={open} onOpenChange={reset}>
      <SheetTrigger className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold", selected.size ? "border-header bg-header text-header-foreground" : "border-outline-strong bg-card text-foreground hover:bg-muted")}>
        <CreditCard className="size-4 shrink-0" />
        {selected.size ? `${selected.size} ${selected.size === 1 ? "card" : "cards"}` : label}
        <ChevronDown className="size-4 shrink-0" />
      </SheetTrigger>
      <SheetContent side="bottom" className="flex max-h-[85vh] flex-col rounded-t-3xl p-0">
        <SheetHeader className="px-5 pt-5 text-left">
          {openGroup ? (
            <button type="button" onClick={() => setBank(null)} className="-ml-1 flex items-center gap-1 self-start text-sm font-semibold text-muted-foreground hover:text-foreground">
              <ChevronLeft className="size-4" /> All banks
            </button>
          ) : null}
          <SheetTitle className="font-display">{openGroup ? openGroup.bank : "Choose your cards"}</SheetTitle>
          <SheetDescription>{openGroup ? "Pick one or more cards." : "Tap a bank to see its cards. You can pick cards from several banks."}</SheetDescription>
        </SheetHeader>

        {openGroup ? (
          <ul className="mt-3 flex-1 overflow-y-auto px-3 pb-3" aria-label={`${openGroup.bank} cards`}>
            {openGroup.cards.map((c) => {
              const on = selected.has(c.id);
              return (
                <li key={c.id}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(c.id)} className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm hover:bg-muted", on && "font-bold")}>
                    {c.image_url ? <Media src={c.image_url} alt="" className="h-8 w-12 shrink-0 rounded-md" /> : <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-md bg-muted"><CreditCard className="size-4" /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{c.name}{myCards.has(c.id) ? " ★" : ""}</span>
                      {c.network && <span className="block text-xs font-normal text-muted-foreground">{c.network}</span>}
                    </span>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md border", on ? "border-header bg-header text-header-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <>
            <label className="relative mx-5 mt-3 block">
              <span className="sr-only">Search banks</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search banks" className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
              <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
            </label>
            {myCards.size > 0 && (
              <div className="px-5 pt-3">
                <Button type="button" size="sm" variant={allMine ? "default" : "outline"} aria-pressed={allMine} onClick={() => onChange(allMine ? new Set() : new Set(myCards))} className="h-8 rounded-full px-3 text-xs">
                  Your cards ★
                </Button>
              </div>
            )}
            <ul className="mt-2 flex-1 overflow-y-auto px-3 pb-3" aria-label="Banks">
              {banks.map((g) => {
                const picked = g.cards.filter((c) => selected.has(c.id)).length;
                return (
                  <li key={g.bank}>
                    <button type="button" onClick={() => setBank(g.bank)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-muted">
                      <BankLogo bank={g.bank} logo={g.logo} className="size-11 text-xs" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{g.bank}</span>
                        <span className="block text-xs text-muted-foreground">{g.cards.length} {g.cards.length === 1 ? "card" : "cards"}{picked ? ` · ${picked} picked` : ""}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                );
              })}
              {banks.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{groups.length ? `No banks match “${query.trim()}”.` : "No cards available yet."}</li>}
            </ul>
          </>
        )}

        <div className="flex gap-2 border-t border-border px-5 py-3">
          <Button type="button" variant="ghost" disabled={!selected.size} onClick={() => onChange(new Set())} className="rounded-full">Clear</Button>
          <Button type="button" onClick={() => reset(false)} className="flex-1 rounded-full">{selected.size ? `Show results · ${selected.size} ${selected.size === 1 ? "card" : "cards"}` : "Done"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
