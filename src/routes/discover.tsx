import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import heroImg from "@/assets/discover-hero.jpg";
import { bankCardsQuery, offerTags, offersQuery } from "@/lib/api";
import { Media } from "@/components/shared/Media";
import { useMyCards } from "@/hooks/use-my-cards";
import { CardBadge } from "@/components/shared/CardBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PublisherStudio } from "@/components/publishing/PublisherStudio";
import { Button } from "@/components/ui/button";
import { matchesSelectedCards } from "@/lib/card-filters";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover offers — Save More" },
      { name: "description", content: "Search trips, hotels and flight offers by budget, place and the bank card you already carry." },
      { property: "og:title", content: "Discover offers — Save More" },
      { property: "og:description", content: "Travel offers filtered by budget, place and your bank card." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string[]>([]);
  const [selectedCards, setSelectedCards] = useState<Set<string>>(() => new Set());
  const offers = useQuery(offersQuery);
  const cards = useQuery(bankCardsQuery);
  const myCards = useMyCards();

  const toggle = (f: string) => setActive((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  const toggleCard = (cardId: string) => {
    setSelectedCards((current) => {
      const next = new Set(current);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };
  const toggleMyCards = () => {
    setSelectedCards((current) => {
      const allMyCardsSelected = myCards.size > 0 && Array.from(myCards).every((id) => current.has(id));
      return allMyCardsSelected ? new Set() : new Set(myCards);
    });
  };
  const myCardsSelected = myCards.size > 0 && Array.from(myCards).every((id) => selectedCards.has(id));

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (offers.data ?? [])
      .filter(
        (d) =>
          (!q || `${d.title} ${d.location} ${d.bank_card?.bank ?? ""} ${d.business?.name ?? ""}`.toLowerCase().includes(q)) &&
          active.every((f) => d.tags.includes(f)) &&
          matchesSelectedCards(d.bank_card?.id, selectedCards),
      )
      .sort((a, b) => Number(myCards.has(b.bank_card?.id ?? "")) - Number(myCards.has(a.bank_card?.id ?? "")));
  }, [offers.data, query, active, selectedCards, myCards]);

  const filtering = active.length > 0 || selectedCards.size > 0;

  return (
    <div>
      <section className="relative isolate overflow-hidden">
        <img src={heroImg} alt="Sunset over Cox's Bazar beach" width={1600} height={912} className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 hero-fade" />
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-6 md:px-8 md:pt-20">
          <p className="text-sm font-medium text-header-foreground drop-shadow md:text-base">Where to next? Find your escape for less.</p>
          <h1 className="mt-2 hidden max-w-xl font-display text-5xl leading-tight font-black text-header-foreground drop-shadow md:block">
            Discover trips that fit your budget
          </h1>
          <label className="relative mt-10 block md:mt-8 md:max-w-xl">
            <span className="sr-only">Search offers</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search places, hotels or banks"
              className="h-12 w-full rounded-full bg-card pr-12 pl-5 text-sm font-medium text-foreground shadow-card outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Search className="pointer-events-none absolute top-1/2 right-5 size-4 -translate-y-1/2 text-muted-foreground" />
          </label>

          <div className="mt-16 flex items-end justify-between md:mt-24">
            <p className="text-[0.7rem] font-semibold">Most used filters</p>
            <div className="flex items-center gap-3">
              {filtering && (
                <button type="button" onClick={() => { setActive([]); setSelectedCards(new Set()); }} className="inline-flex items-center gap-1 text-xs font-bold text-foreground underline-offset-2 hover:underline">
                  <X className="size-3" /> Clear
                </button>
              )}
              <p className="text-sm font-semibold">Filter:</p>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-x-2.5 gap-y-2 md:grid-cols-6">
            {offerTags.map((f) => {
              const on = active.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(f)}
                  className={cn(
                    "h-8 truncate rounded-full border px-2 text-[0.7rem] font-bold transition-colors md:h-9 md:text-xs",
                    on ? "border-header bg-header text-header-foreground" : "border-outline-strong bg-card text-foreground hover:bg-muted",
                  )}
                >
                  {f}
                </button>
              );
            })}
          </div>

          <p className="mt-5 flex items-center gap-1.5 text-[0.7rem] font-semibold"><CreditCard className="size-3.5" /> Pay with</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {myCards.size > 0 && (
              <Button
                type="button"
                size="sm"
                variant={myCardsSelected ? "default" : "outline"}
                aria-pressed={myCardsSelected}
                onClick={toggleMyCards}
                className="h-8 shrink-0 rounded-full px-3 text-[0.7rem] font-bold md:text-xs"
              >
                Your cards
              </Button>
            )}
            {(cards.data ?? []).map((c) => {
              const on = selectedCards.has(c.id);
              return (
                <Button
                  key={c.id}
                  type="button"
                  size="sm"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  onClick={() => toggleCard(c.id)}
                  className={cn("h-8 shrink-0 rounded-full px-3 text-[0.7rem] font-bold md:text-xs", myCards.has(c.id) && !on && "border-accent")}
                >
                  <span className="max-w-48 truncate">{c.bank} · {c.name}</span>{myCards.has(c.id) ? " ★" : ""}
                </Button>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-label="Offers" className="mx-auto max-w-6xl px-5 pt-10 md:px-8">
        <PublisherStudio kind="offer" floating />
        {offers.isPending ? (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[5/6] rounded-3xl" />)}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-3xl bg-secondary px-6 py-14 text-center">
            <p className="font-display text-xl font-bold">No offers match yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or searching another place.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {results.map((d) => {
              const mine = myCards.has(d.bank_card?.id ?? "");
              return (
                <Link
                  key={d.id}
                  to="/offers/$slug"
                  params={{ slug: d.slug }}
                  className="group relative block aspect-[5/6] overflow-hidden rounded-3xl bg-placeholder shadow-card focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Media src={d.image_url} type={d.media_type} alt={d.title} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 card-shade" />
                  <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
                    {d.offer_label && (
                      <span className="rounded-full bg-accent px-2.5 py-1 text-[0.65rem] font-black text-accent-foreground">{d.offer_label}</span>
                    )}
                    {d.bank_card && <CardBadge bank={d.bank_card.bank} network={d.bank_card.network} highlight={mine} />}
                  </div>
                  {mine && (
                    <span className="absolute top-3 right-3 rounded-full bg-card px-2 py-0.5 text-[0.6rem] font-bold text-foreground">Your card</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-3 text-header-foreground">
                    <p className="text-[0.65rem] font-bold text-accent">{d.saving_label}</p>
                    <h2 className="text-sm leading-tight font-bold md:text-base">{d.title}</h2>
                    <p className="mt-0.5 text-[0.65rem] text-header-foreground/80 md:text-xs">{d.location} · {d.price_label}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
