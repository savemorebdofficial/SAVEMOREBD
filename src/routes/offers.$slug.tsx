import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, Bookmark, CalendarDays, CreditCard, MapPin, Phone } from "lucide-react";
import { offerQuery } from "@/lib/api";
import { Media } from "@/components/shared/Media";
import { LinkText, externalHref } from "@/components/shared/LinkText";
import { formatDate } from "@/lib/format";
import { useInteractionActions } from "@/hooks/use-interactions";
import { useMyCards } from "@/hooks/use-my-cards";
import { ItemMenu } from "@/components/shared/ItemMenu";
import { CardBadge } from "@/components/shared/CardBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/offers/$slug")({
  head: () => ({
    meta: [
      { title: "Offer details — Save More" },
      { name: "description", content: "Full terms, validity, card eligibility and contact details for this travel offer." },
      { property: "og:title", content: "Offer details — Save More" },
      { property: "og:description", content: "Terms, validity and card eligibility for this travel offer." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OfferPage,
});

function OfferPage() {
  const { slug } = Route.useParams();
  const { data: offer, isPending } = useQuery(offerQuery(slug));
  const { save, isSaved } = useInteractionActions();
  const myCards = useMyCards();

  if (isPending) return <div className="mx-auto max-w-4xl px-5 pt-8"><Skeleton className="aspect-[16/9] rounded-3xl" /></div>;
  if (!offer)
    return (
      <div className="mx-auto max-w-md px-5 pt-16 text-center">
        <p className="font-display text-2xl font-bold">This offer isn't available</p>
        <p className="mt-2 text-sm text-muted-foreground">It may have ended or been removed.</p>
        <Button asChild className="mt-6 rounded-full"><Link to="/discover">Back to Discover</Link></Button>
      </div>
    );

  const saved = isSaved("offer", offer.id);
  const mine = myCards.has(offer.bank_card?.id ?? "");
  const tk = (n: number | null) => (n == null ? null : `৳${Number(n).toLocaleString("en-US")}`);
  const ended = !!offer.valid_until && offer.valid_until < new Date().toISOString().slice(0, 10);
  const cardBenefit = offer.offer_label || (offer.discount_percent != null ? `${offer.discount_percent}% off` : null) || offer.saving_label || null;
  const numbers = [
    ["Regular price", tk(offer.original_price_bdt)],
    ["Offer price", tk(offer.offer_price_bdt)],
    ["Discount", offer.discount_percent != null ? `${offer.discount_percent}%` : null],
    ["Maximum discount", tk(offer.max_discount_bdt)],
    ["Minimum spend", tk(offer.min_spend_bdt)],
    ["Nights", offer.nights?.toString() ?? null],
    ["Guests", offer.guests?.toString() ?? null],
    ["Valid from", formatDate(offer.valid_from)],
  ].filter((r): r is [string, string] => !!r[1]);
  const rows = [
    { icon: CalendarDays, label: "Valid until", value: formatDate(offer.valid_until) ?? "Ongoing" },
    ...(offer.bank_card ? [{ icon: CreditCard, label: "Card benefit", value: `${offer.bank_card.bank} · ${offer.bank_card.name}${cardBenefit ? ` — ${cardBenefit}` : ""}` }] : []),
    { icon: CreditCard, label: "Who can use it", value: offer.eligibility || "Everyone" },
    { icon: MapPin, label: "Location", value: offer.address ? `${offer.address}, ${offer.location}` : offer.location },
    { icon: Phone, label: "Contact", value: offer.contact || "—" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 pt-5 md:px-8 md:pt-10">
      <Link to="/discover" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Discover
      </Link>
      <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-3xl shadow-card md:aspect-[16/8]">
        <Media src={offer.image_url} type={offer.media_type} alt={offer.title} controls zoomable className="absolute inset-0 size-full" />
        <div className="absolute top-4 left-4 flex flex-col items-start gap-2">
          {offer.offer_label && <span className="rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">{offer.offer_label}</span>}
          {offer.bank_card && <CardBadge bank={offer.bank_card.name} benefit={cardBenefit} highlight={mine} className="text-xs" />}
        </div>
      </div>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          {offer.business && (
            <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              <Link to="/p/$slug" params={{ slug: offer.business.slug }} className="hover:underline">{offer.business.name}</Link>
              {offer.business.verified && <BadgeCheck className="size-3.5 text-accent" aria-label="Verified business" />}
            </p>
          )}
          <h1 className="mt-1 font-display text-3xl leading-tight font-black uppercase md:text-5xl">{offer.title}</h1>
          <p className="mt-2 text-lg font-bold">{offer.price_label} <span className="text-muted-foreground">· {offer.saving_label}</span></p>
          {mine && <p className="mt-1 text-sm font-bold text-foreground">✓ You have this card</p>}
        </div>
        <ItemMenu type="offer" id={offer.id} />
      </div>

      {ended && <p role="alert" className="mt-4 rounded-2xl bg-destructive/10 p-3 text-sm font-bold text-destructive">This offer has ended.</p>}
      {numbers.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {numbers.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-header p-4 text-header-foreground">
              <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-header-muted">{k}</dt>
              <dd className="mt-1 font-display text-xl font-black">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-muted-foreground"><LinkText text={offer.description} /></p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-2xl border border-outline-strong bg-card p-4">
            <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground"><Icon className="size-4" />{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold"><LinkText text={value} /></dd>
          </div>
        ))}
      </dl>

      {offer.terms && (
        <section className="mt-6">
          <h2 className="font-display text-lg font-bold">Terms</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground"><LinkText text={offer.terms} /></p>
        </section>
      )}

      {offer.booking_url && (
        <Button asChild variant="outline" className="mt-8 mr-3 h-12 w-full rounded-full sm:w-auto sm:px-8">
          <a href={externalHref(offer.booking_url)} target="_blank" rel="noopener noreferrer">Book / open link</a>
        </Button>
      )}
      <Button onClick={() => save.mutate({ type: "offer", id: offer.id })} className="mt-8 h-12 w-full rounded-full sm:w-auto sm:px-8">
        <Bookmark className={cn(saved && "fill-current")} /> {saved ? "Saved" : "Save this offer"}
      </Button>
    </div>
  );
}
