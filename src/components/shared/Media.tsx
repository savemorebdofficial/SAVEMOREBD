import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isUploaded, resolveImage } from "@/lib/media";
import { cn } from "@/lib/utils";
import { lazy, Suspense, useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const ImageViewer = lazy(() => import("./ImageViewer").then((module) => ({ default: module.ImageViewer })));

export function useMediaUrl(value: string | null | undefined) {
  const uploaded = isUploaded(value);
  const q = useQuery({
    queryKey: ["media-url", value],
    enabled: uploaded,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      if (!value || !isUploaded(value)) throw new Error("Missing photo reference");
      const { data, error } = await supabase.storage.from("media").createSignedUrl(value.slice(6), 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  return uploaded ? q.data : resolveImage(value);
}

export function Media({ src, type, alt, className, controls = false, zoomable = false }: { src: string | null | undefined; type?: string | null; alt: string; className?: string; controls?: boolean; zoomable?: boolean }) {
  const url = useMediaUrl(src);
  const [open, setOpen] = useState(false);
  if (!url) return <div className={cn("bg-placeholder", className)} />;
  if (type === "video")
    return <video src={url} className={cn("object-cover", className)} muted={!controls} autoPlay={!controls} loop playsInline controls={controls} aria-label={alt} />;
  if (!zoomable) return <img src={url} alt={alt} loading="lazy" draggable={false} className={cn("object-cover", className)} />;
  return <div className={cn("relative overflow-hidden", className)}>
    <img src={url} alt={alt} loading="lazy" draggable={false} className="size-full cursor-zoom-in object-cover" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} />
    <Button type="button" variant="secondary" size="icon" aria-label={`Expand ${alt || "photo"}`} title="Expand photo" className="absolute top-2 right-2 z-40 bg-card/90 text-foreground" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}><Maximize2 /></Button>
    {open && <Suspense fallback={null}><ImageViewer url={url} alt={alt} onClose={() => setOpen(false)} /></Suspense>}
  </div>;
}
