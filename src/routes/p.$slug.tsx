import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { useState } from "react";
import { businessProfileQuery } from "@/lib/api";
import { Media, useMediaUrl } from "@/components/shared/Media";
import { DeckCard } from "@/components/home/PostDeck";
import { useInteractionActions } from "@/hooks/use-interactions";
import { Skeleton } from "@/components/ui/skeleton";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/$slug")({
  head: () => ({
    meta: [
      { title: "Publisher page — Save More" },
      { name: "description", content: "All live offers, posts and cards from this verified Save More publisher." },
      { property: "og:title", content: "Publisher page — Save More" },
      { property: "og:description", content: "Live offers, posts and cards from this publisher." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { slug } = Route.useParams();
  const { data, isPending } = useQuery(businessProfileQuery(slug));
  const [tab, setTab] = useState<"offers" | "posts" | "cards">("offers");
  const actions = useInteractionActions();
  const logo = useMediaUrl(data?.business.logo_url);
  if (isPending) return <div className="mx-auto max-w-4xl px-5 pt-8"><Skeleton className="h-40 rounded-3xl" /></div>;
  if (!data) return <div className="px-5 pt-16 text-center"><p className="font-display text-2xl font-bold">Publisher not found</p><Link to="/discover" className="mt-4 inline-block underline">Back to Discover</Link></div>;
  const { business: b, posts, offers, cards } = data;
  type Tab = "offers" | "posts" | "cards";
  const tabs: [Tab, string][] = [["offers", `Offers (${offers.length})`], ["posts", `Posts (${posts.length})`], ...(b.org_type === "bank" ? [["cards", `Cards (${cards.length})`] as [Tab, string]] : [])];
  return (
    <div className="mx-auto max-w-4xl px-5 pt-6 md:px-8 md:pt-12">
      <header className="flex items-center gap-4 rounded-3xl bg-header p-5 text-header-foreground shadow-card">
        {logo ? <img src={logo} alt="" className="size-20 shrink-0 rounded-full bg-card object-cover" /> : <div className="flex size-20 shrink-0 items-center justify-center rounded-full bg-header-foreground/10 font-display text-2xl font-bold text-accent">{initials(b.name)}</div>}
        <div className="min-w-0">
          <h1 className="flex items-center gap-1.5 truncate font-display text-2xl font-black md:text-3xl">{b.name}{b.verified && <BadgeCheck className="size-5 shrink-0 text-accent" aria-label="Verified" />}</h1>
          <p className="text-sm capitalize text-header-muted">{b.kind}</p>
        </div>
      </header>
      <div role="tablist" className="mt-6 flex gap-2 overflow-x-auto">
        {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-9 shrink-0 rounded-full border px-4 text-sm font-bold", tab === k ? "border-header bg-header text-header-foreground" : "border-outline-strong bg-card")}>{label}</button>)}
      </div>
      <div className="mt-6">
        {tab === "offers" && (offers.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{offers.map((o) => (
          <Link key={o.id} to="/offers/$slug" params={{ slug: o.slug }} className="group relative block aspect-[5/6] overflow-hidden rounded-3xl bg-placeholder shadow-card">
            <Media src={o.image_url} type={o.media_type} alt={o.title} className="absolute inset-0 size-full" />
            <div className="absolute inset-0 card-shade" />
            <div className="absolute inset-x-0 bottom-0 p-3 text-header-foreground"><p className="text-[0.65rem] font-bold text-accent">{o.saving_label}</p><h2 className="text-sm font-bold leading-tight">{o.title}</h2><p className="text-[0.65rem]">{o.price_label}</p></div>
          </Link>))}</div> : <Empty text="No live offers right now" />)}
        {tab === "posts" && (posts.length ? <div className="mx-auto grid max-w-md gap-6">{posts.map((p) => <DeckCard key={p.id} post={p} likeCounts={{}} isLiked={(id) => actions.isLiked("post", id)} onLike={(id) => actions.like.mutate({ type: "post", id })} />)}</div> : <Empty text="No posts yet" />)}
        {tab === "cards" && (cards.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{cards.map((c) => <figure key={c.id} className="overflow-hidden rounded-2xl bg-card shadow-card"><Media src={c.image_url} alt={c.name} zoomable className="aspect-[1.6] w-full" /><figcaption className="p-3 text-sm font-bold">{c.name}</figcaption></figure>)}</div> : <Empty text="No cards added yet" />)}
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-3xl bg-secondary px-6 py-12 text-center font-display text-lg font-bold">{text}</div>;
}
