import { Check, ChevronDown, ChevronLeft, ChevronRight, CreditCard, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { groupByBank, searchByName, searchBankGroups, toggleCardSelection, type BankCardRow } from "@/lib/card-filters";
import { cn } from "@/lib/utils";
import { BankLogo } from "./BankLogo";
import { Media } from "./Media";

/** One button that opens a list of banks; tap a bank to pick its cards. Several cards from several banks can be chosen. */
export function CardPicker({ cards, selected, onChange, myCards = new Set<string>(), label = "Cards", mode = "multiple", doneLabel = "Show results", disabled = false, showCount = true }: { cards: readonly BankCardRow[]; selected: ReadonlySet<string>; onChange: (next: Set<string>) => void; myCards?: ReadonlySet<string>; label?: string; mode?: "single" | "multiple"; doneLabel?: string; disabled?: boolean; showCount?: boolean }) {
  const [open, setOpen] = useState(false);
  const [bank, setBank] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [cardQuery, setCardQuery] = useState("");
  const groups = useMemo(() => groupByBank(cards), [cards]);
  const banks = searchBankGroups(groups, query);
  const openGroup = groups.find((g) => g.bank === bank) ?? null;
  const toggle = (id: string) => onChange(toggleCardSelection(selected, id, mode));
  const selectedCard = cards.find((c) => selected.has(c.id));
  const allMine = myCards.size > 0 && [...myCards].every((id) => selected.has(id));
  const reset = (o: boolean) => { setOpen(o); if (!o) { setBank(null); setQuery(""); setCardQuery(""); } };

  return (
    <Sheet open={open} onOpenChange={reset}>
      <SheetTrigger asChild>
      <Button type="button" variant="outline" disabled={disabled} className={cn("max-w-full h-9 gap-1.5 rounded-full px-3.5 text-xs font-bold", selected.size ? "border-header bg-header text-header-foreground" : "border-outline-strong bg-card text-foreground hover:bg-muted")}>
        <CreditCard className="size-4 shrink-0" />
        <span className="min-w-0 truncate">{selected.size && showCount ? mode === "single" ? `${selectedCard?.bank ?? ""} · ${selectedCard?.name ?? "Selected card"}` : `${selected.size} ${selected.size === 1 ? "card" : "cards"}` : label}</span>
        <ChevronDown className="size-4 shrink-0" />
      </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="flex max-h-[85vh] flex-col rounded-t-3xl p-0">
        <SheetHeader className="px-5 pt-5 text-left">
          {openGroup ? (
            <Button type="button" variant="ghost" onClick={() => { setBank(null); setCardQuery(""); }} className="-ml-1 gap-1 self-start text-sm font-semibold text-muted-foreground hover:text-foreground">
              <ChevronLeft className="size-4" /> All banks
            </Button>
          ) : null}
          <SheetTitle className="font-display">{openGroup ? openGroup.bank : "Choose your cards"}</SheetTitle>
          <SheetDescription>{mode === "single" ? "Choose a card" : "Choose cards"}</SheetDescription>
        </SheetHeader>

        <label className="relative mx-5 mt-3 block">
          <span className="sr-only">{openGroup ? "Search cards" : "Search banks or cards"}</span>
          <input type="search" value={openGroup ? cardQuery : query} onChange={(e) => openGroup ? setCardQuery(e.target.value) : setQuery(e.target.value)} placeholder={openGroup ? "Search cards" : "Search banks or cards"} className="h-11 w-full rounded-full border border-input bg-background pr-4 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        </label>

        {openGroup ? (
          <ul className="mt-3 flex-1 overflow-y-auto px-3 pb-3" aria-label={`${openGroup.bank} cards`}>
            {searchByName(openGroup.cards, cardQuery).map((c) => {
              const on = selected.has(c.id);
              return (
                <li key={c.id}>
                  <Button type="button" variant="ghost" disabled={disabled} aria-pressed={on} onClick={() => toggle(c.id)} className={cn("h-auto w-full justify-start gap-3 rounded-lg px-3 py-3 text-left text-sm hover:bg-muted", on && "font-bold")}>
                    {c.image_url ? <Media src={c.image_url} alt="" className="h-8 w-12 shrink-0 rounded-md" /> : <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-md bg-muted"><CreditCard className="size-4" /></span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{c.name}{myCards.has(c.id) ? " ★" : ""}</span>
                      {c.network && <span className="block text-xs font-normal text-muted-foreground">{c.network}</span>}
                    </span>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md border", on ? "border-header bg-header text-header-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
                  </Button>
                </li>
              );
            })}
            {searchByName(openGroup.cards, cardQuery).length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No cards match “{cardQuery.trim()}”.</li>}
          </ul>
        ) : (
          <>
            {mode === "multiple" && myCards.size > 0 && (
              <div className="px-5 pt-3">
                <Button type="button" size="sm" disabled={disabled} variant={allMine ? "default" : "outline"} aria-pressed={allMine} onClick={() => onChange(allMine ? new Set() : new Set(myCards))} className="h-8 rounded-full px-3 text-xs">
                  Your cards ★
                </Button>
              </div>
            )}
            <ul className="mt-2 flex-1 overflow-y-auto px-3 pb-3" aria-label="Banks">
              {banks.map((g) => {
                const picked = g.cards.filter((c) => selected.has(c.id)).length;
                return (
                  <li key={g.bank}>
                    <Button type="button" variant="ghost" onClick={() => { setBank(g.bank); setCardQuery(""); }} className="h-auto w-full justify-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted">
                      <BankLogo bank={g.bank} logo={g.logo} className="size-11 text-xs" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{g.bank}</span>
                        <span className="block text-xs text-muted-foreground">{g.cards.length} {g.cards.length === 1 ? "card" : "cards"}{picked ? ` · ${picked} picked` : ""}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Button>
                  </li>
                );
              })}
              {banks.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{groups.length ? `No banks match “${query.trim()}”.` : "No cards available yet."}</li>}
            </ul>
          </>
        )}

        <div className="flex gap-2 border-t border-border px-5 py-3">
          <Button type="button" variant="ghost" disabled={disabled || !selected.size} onClick={() => onChange(new Set())} className="rounded-full">Clear</Button>
          <Button type="button" onClick={() => reset(false)} className="flex-1 rounded-full">{selected.size && doneLabel !== "Done" ? `${doneLabel} · ${selected.size} ${selected.size === 1 ? "card" : "cards"}` : "Done"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
