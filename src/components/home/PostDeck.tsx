import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarClock, ExternalLink, Heart } from "lucide-react";
import { Media, useMediaUrl } from "@/components/shared/Media";
import { LinkText, externalHref } from "@/components/shared/LinkText";
import type { PostRow } from "@/lib/api";
import { formatDate, formatPostedAt, initials } from "@/lib/format";
import { ItemMenu } from "@/components/shared/ItemMenu";
import { cn } from "@/lib/utils";

type PostDeckProps = {
  posts: PostRow[];
  index: number;
  onNext: () => void;
  onPrev: () => void;
  likeCounts: Record<string, number>;
  isLiked: (id: string) => boolean;
  onLike: (id: string) => void;
};

/* Stacked post cards from the Home screen: the showing post on top, the next two peeking below. */
const layers = [
  "z-30 translate-y-0 scale-100 opacity-100",
  "z-20 translate-y-[3.75rem] scale-[0.9] opacity-60",
  "z-10 translate-y-[7rem] scale-[0.8] opacity-35",
];

export function PostDeck({ posts, index, onNext, onPrev, ...rest }: PostDeckProps) {
  const startX = useRef<number | null>(null);
  const count = posts.length;
  const visible = Array.from({ length: Math.min(3, count) }, (_, offset) => ({
    post: posts[(index + offset) % count],
    offset,
  })).filter((v): v is { post: PostRow; offset: number } => v.post !== undefined);
  const top = visible[0];
  if (!top) return null;

  return (
    <div
      className="relative mx-auto w-full max-w-md touch-pan-y select-none pb-[7rem]"
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (dx < -50) onNext();
        if (dx > 50) onPrev();
      }}
    >
      <div className="invisible">
        <DeckCard post={top.post} {...rest} />
      </div>
      {visible
        .slice()
        .reverse()
        .map(({ post, offset }) => (
          <div
            key={post.id}
            aria-hidden={offset !== 0}
            onClick={offset === 0 ? undefined : onNext}
            className={cn(
              "absolute inset-x-0 top-0 origin-bottom transition-all duration-500 ease-out",
              layers[offset],
              offset !== 0 && "cursor-pointer",
            )}
          >
            <DeckCard post={post} muted={offset !== 0} {...rest} />
          </div>
        ))}
    </div>
  );
}

export function DeckCard({
  post,
  muted = false,
  likeCounts,
  isLiked,
  onLike,
  preview = false,
}: { post: PostRow; muted?: boolean; preview?: boolean } & Omit<PostDeckProps, "posts" | "index" | "onNext" | "onPrev">) {
  const biz = post.business;
  const logo = useMediaUrl(biz?.logo_url);
  const liked = isLiked(post.id);
  return (
    <article className="overflow-hidden rounded-3xl bg-card shadow-card">
      <header className="flex items-center gap-3 px-4 py-3.5">
        {logo ? (
          <img src={logo} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full bg-placeholder object-cover" />
        ) : (
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-header font-display text-sm font-bold text-accent">
            {initials(biz?.name ?? "?")}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate font-display text-lg uppercase tracking-wide">
            {biz?.slug && !preview ? (
              <Link to="/p/$slug" params={{ slug: biz.slug }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} className="truncate hover:underline">{biz.name}</Link>
            ) : (
              <span className="truncate">{biz?.name}</span>
            )}
            {biz?.verified && <BadgeCheck aria-label="Verified business" className="size-4 shrink-0 text-accent" />}
          </p>
          <time className="block text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
            {formatPostedAt(post.posted_at)}
          </time>
        </div>
        {!muted && !preview && <ItemMenu type="post" id={post.id} className="-mr-2" />}
      </header>
      <div className="relative aspect-[4/5] max-h-[max(11rem,calc(100dvh-23rem))] w-full md:max-h-[60dvh]">
        <Media src={post.image_url} type={post.media_type} alt={post.headline} className="absolute inset-0 size-full" />
        {post.bank_card && (
          <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-card/95 py-1 pr-3 pl-1 text-[0.65rem] font-bold text-foreground shadow-card">
            {post.bank_card.image_url ? <Media src={post.bank_card.image_url} alt="" className="h-5 w-8 rounded" /> : null}
            {post.bank_card.name}
          </span>
        )}
        <div className="absolute inset-0 post-fade" />
        {!muted && (
          <div className="absolute inset-x-0 bottom-0 space-y-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-block rounded-full bg-header px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-header-foreground">
                {post.saved_label}
              </span>
              <button
                type="button"
                disabled={preview}
                aria-pressed={liked}
                aria-label="Like"
                onClick={(e) => { e.stopPropagation(); onLike(post.id); }}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 rounded-full bg-card/90 px-3 py-1 text-xs font-bold"
              >
                <Heart className={cn("size-3.5", liked && "fill-destructive text-destructive")} />
                {likeCounts[post.id] ?? 0}
              </button>
            </div>
            <p className="text-sm leading-snug font-medium text-foreground"><LinkText text={post.body} /></p>
            <div className="flex flex-wrap items-center gap-2 text-[0.65rem] font-bold">
              {post.valid_until && <span className="inline-flex items-center gap-1 rounded-full bg-card/90 px-2 py-0.5"><CalendarClock className="size-3" /> Until {formatDate(post.valid_until)}</span>}
              {post.link_url && (
                <a href={externalHref(post.link_url)} target="_blank" rel="noopener noreferrer" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-full bg-header px-2.5 py-1 text-header-foreground">
                  <ExternalLink className="size-3" /> Open link
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
