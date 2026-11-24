import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { PostDeck } from "@/components/home/PostDeck";
import { FilterMenu } from "@/components/home/FilterMenu";
import { bankCardsQuery, destinationsQuery, likeCountsQuery, postCategories, postsQuery, type PostCategory } from "@/lib/api";
import { matchesSelectedCards } from "@/lib/card-filters";
import { useInteractionActions } from "@/hooks/use-interactions";
import { useMyCards } from "@/hooks/use-my-cards";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PublisherStudio } from "@/components/publishing/PublisherStudio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Save More — verified travel deals from real businesses" },
      { name: "description", content: "Swipe through verified hotels, resorts and airlines posting real savings on trips across Bangladesh and beyond." },
      { property: "og:title", content: "Save More — verified travel deals from real businesses" },
      { property: "og:description", content: "Verified businesses post real savings. Pick your city and swipe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [category, setCategory] = useState<PostCategory>("All posts");
  const [location, setLocation] = useState<string>("all");
  const [index, setIndex] = useState(0);
  const [selectedCards, setSelectedCards] = useState<Set<string>>(() => new Set());
  const posts = useQuery(postsQuery);
  const destinations = useQuery(destinationsQuery);
  const cards = useQuery(bankCardsQuery);
  const myCards = useMyCards();
  const likes = useQuery(likeCountsQuery("post"));
  const { like, isLiked } = useInteractionActions();

  const toggleCard = (cardId: string) => {
    setSelectedCards((current) => {
      const next = new Set(current);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
    setIndex(0);
  };
  const toggleMyCards = () => {
    setSelectedCards((current) => {
      const allMyCardsSelected = myCards.size > 0 && Array.from(myCards).every((id) => current.has(id));
      return allMyCardsSelected ? new Set() : new Set(myCards);
    });
    setIndex(0);
  };
  const myCardsSelected = myCards.size > 0 && Array.from(myCards).every((id) => selectedCards.has(id));

  const list = useMemo(
    () =>
      (posts.data ?? []).filter(
        (p) =>
          (category === "All posts" || p.category === category) &&
          (location === "all" || p.destination_id === location) &&
          matchesSelectedCards(p.bank_card?.id, selectedCards),
      ),
    [posts.data, category, location, selectedCards],
  );
  const safeIndex = list.length ? index % list.length : 0;
  const current = list[safeIndex];
  const next = () => setIndex((i) => (i + 1) % Math.max(list.length, 1));
  const prev = () => setIndex((i) => (i - 1 + list.length) % Math.max(list.length, 1));

  const locationOptions = ["All places", ...(destinations.data ?? []).map((d) => d.name)];
  const locationName = destinations.data?.find((d) => d.id === location)?.name ?? "All places";

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 md:px-8 md:pt-12">
      <PublisherStudio kind="post" floating />
      <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 md:mb-8" aria-label="Choose a place">
        <MapPin className="size-4 shrink-0 text-muted-foreground" />
        {locationOptions.map((name) => {
          const id = name === "All places" ? "all" : destinations.data?.find((d) => d.name === name)?.id ?? "all";
          const on = id === location;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => { setLocation(id); setIndex(0); }}
              className={cn(
                "h-8 shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors",
                on ? "bg-header text-header-foreground" : "border border-outline-strong bg-card text-foreground hover:bg-muted",
              )}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Filter posts by card">
        <span className="shrink-0 text-xs font-semibold text-muted-foreground">Cards</span>
        {myCards.size > 0 && (
          <Button
            type="button"
            size="sm"
            variant={myCardsSelected ? "default" : "outline"}
            aria-pressed={myCardsSelected}
            onClick={toggleMyCards}
            className="h-8 shrink-0 rounded-full px-3 text-xs"
          >
            Your cards
          </Button>
        )}
        {(cards.data ?? []).map((card) => {
          const selected = selectedCards.has(card.id);
          return (
            <Button
              key={card.id}
              type="button"
              size="sm"
              variant={selected ? "default" : "outline"}
              aria-pressed={selected}
              onClick={() => toggleCard(card.id)}
              className="h-8 max-w-56 shrink-0 rounded-full px-3 text-xs"
            >
              <span className="truncate">{card.bank} · {card.name}</span>
            </Button>
          );
        })}
        {selectedCards.size > 0 && (
          <Button type="button" size="sm" variant="ghost" onClick={() => { setSelectedCards(new Set()); setIndex(0); }} className="h-8 shrink-0 px-2 text-xs">
            Clear
          </Button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-start md:gap-14 lg:gap-20">
        <section className="md:sticky md:top-28">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
            {current ? `${current.category} · ${locationName}` : locationName}
          </p>
          {posts.isPending ? (
            <Skeleton className="h-24 w-full rounded-2xl" />
          ) : (
            <h1
              key={current?.id ?? "empty"}
              className="font-display text-[2.4rem] leading-[1.02] font-black tracking-tight uppercase animate-in fade-in slide-in-from-bottom-2 duration-500 md:text-7xl"
            >
              {current?.headline ?? "No deals here yet"}
            </h1>
          )}
          <div className="mt-4 flex justify-end md:justify-start">
            <FilterMenu options={postCategories} value={category} onChange={(c) => { setCategory(c); setIndex(0); }} />
          </div>
          {current && (
            <div className="mt-8 hidden md:block">
              <p className="max-w-md text-lg leading-relaxed text-muted-foreground">{current.body}</p>
              <div className="mt-8 flex items-center gap-3">
                <DeckButton label="Previous post" onClick={prev}><ChevronLeft /></DeckButton>
                <DeckButton label="Next post" onClick={next}><ChevronRight /></DeckButton>
                <Dots count={list.length} active={safeIndex} onSelect={setIndex} />
              </div>
            </div>
          )}
        </section>

        <section aria-label="Posts" className="-mt-2 md:mt-0">
          {posts.isPending ? (
            <Skeleton className="mx-auto aspect-[4/5] w-full max-w-md rounded-3xl" />
          ) : posts.isError ? (
            <Empty title="Couldn't load posts" text="Check your connection and refresh the page." />
          ) : list.length === 0 ? (
            <Empty title="Nothing posted here yet" text="Try another place or category." />
          ) : (
            <>
              <PostDeck
                posts={list}
                index={safeIndex}
                onNext={next}
                onPrev={prev}
                likeCounts={likes.data ?? {}}
                isLiked={(id) => isLiked("post", id)}
                onLike={(id) => like.mutate({ type: "post", id })}
              />
              <div className="mt-5 flex justify-center md:hidden">
                <Dots count={list.length} active={safeIndex} onSelect={setIndex} />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-secondary px-6 py-14 text-center">
      <p className="font-display text-xl font-bold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function DeckButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex size-12 items-center justify-center rounded-full bg-header text-header-foreground transition-transform hover:scale-105 active:scale-95">
      {children}
    </button>
  );
}

function Dots({ count, active, onSelect }: { count: number; active: number; onSelect: (i: number) => void }) {
  if (count < 2) return null;
  return (
    <div className="ml-2 flex items-center gap-1.5">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" aria-label={`Show post ${i + 1}`} onClick={() => onSelect(i)}
          className={cn("h-2 rounded-full transition-all", i === active ? "w-6 bg-header" : "w-2 bg-secondary hover:bg-muted-foreground")} />
      ))}
    </div>
  );
}
