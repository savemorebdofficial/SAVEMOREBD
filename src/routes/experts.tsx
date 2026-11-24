import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Share2, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/layout/PageTitle";
import { ItemMenu } from "@/components/shared/ItemMenu";
import { Skeleton } from "@/components/ui/skeleton";
import { likeCountsQuery, tipsQuery, type TipRow } from "@/lib/api";
import { resolveImage } from "@/lib/media";
import { initials } from "@/lib/format";
import { useInteractionActions } from "@/hooks/use-interactions";
import { cn } from "@/lib/utils";
import { PublisherStudio } from "@/components/publishing/PublisherStudio";

export const Route = createFileRoute("/experts")({
  head: () => ({
    meta: [
      { title: "Experts Advice — Save More" },
      { name: "description", content: "Card reward analysts, travel planners and hotel insiders share practical tips to save Taka on every trip." },
      { property: "og:title", content: "Experts Advice — Save More" },
      { property: "og:description", content: "Practical tips from experts to save Taka on travel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExpertsPage,
});

function ExpertsPage() {
  const tips = useQuery(tipsQuery);
  const likes = useQuery(likeCountsQuery("tip"));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-5 md:px-8 md:pt-14">
      <PageTitle eyebrow="Advance Advice" title="Experts Advice" />
      <div className="mt-6"><PublisherStudio kind="tip" floating /></div>
      <section aria-label="Expert tips" className="mt-4 grid gap-4 md:mt-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {tips.isPending
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-44 rounded-[1.4rem]" />)
          : (tips.data ?? []).map((tip) => <TipCard key={tip.id} tip={tip} likes={likes.data?.[tip.id] ?? 0} />)}
        {tips.data?.length === 0 && <p className="text-muted-foreground">No advice published yet.</p>}
      </section>
    </div>
  );
}

function TipCard({ tip, likes }: { tip: TipRow; likes: number }) {
  const { like, isLiked } = useInteractionActions();
  const liked = isLiked("tip", tip.id);
  const avatar = resolveImage(tip.expert?.avatar_url);
  const share = async () => {
    const text = `${tip.body} — ${tip.expert?.name}`;
    try {
      if (navigator.share) await navigator.share({ text, url: window.location.href });
      else { await navigator.clipboard.writeText(`${text}\n${window.location.href}`); toast("Copied to clipboard"); }
    } catch { /* user closed the share sheet */ }
  };
  return (
    <article className="flex min-h-36 flex-col rounded-[1.4rem] border border-outline-strong bg-card px-4 pt-3 pb-3 md:min-h-56 md:px-5 md:pt-4">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 pt-2 text-[0.8rem] leading-snug text-muted-foreground md:text-sm">{tip.body}</p>
        <ItemMenu type="tip" id={tip.id} className="-mr-2" />
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div className="flex items-center gap-2.5 text-foreground">
          <button
            type="button"
            aria-pressed={liked}
            aria-label="Like"
            onClick={() => like.mutate({ type: "tip", id: tip.id })}
            className={cn("flex size-5 items-center justify-center rounded-full text-primary-foreground transition-colors", liked ? "bg-like" : "bg-like/60")}
          >
            <ThumbsUp className={cn("size-3", liked && "fill-current")} />
          </button>
          <span className="text-[0.65rem] text-muted-foreground">{likes}</span>
          <button type="button" aria-label="Share" onClick={share} className="hover:text-muted-foreground">
            <Share2 className="size-4" />
          </button>
        </div>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="min-w-0 text-right">
            <p className="flex items-center justify-end gap-1 truncate text-base leading-tight font-normal uppercase">
              {tip.expert?.name}
              {tip.expert?.verified && <BadgeCheck className="size-3.5 shrink-0 text-accent" aria-label="Verified expert" />}
            </p>
            <p className="truncate text-[0.65rem] text-muted-foreground">{tip.expert?.role}</p>
          </div>
          {avatar ? (
            <img src={avatar} alt="" loading="lazy" width={40} height={40} className="size-10 shrink-0 rounded-full bg-placeholder object-cover" />
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-header text-xs font-bold text-accent">{initials(tip.expert?.name ?? "?")}</div>
          )}
        </div>
      </div>
    </article>
  );
}
