import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isUploaded, resolveImage } from "@/lib/media";
import { cn } from "@/lib/utils";

export function useMediaUrl(value: string | null | undefined) {
  const uploaded = isUploaded(value);
  const q = useQuery({
    queryKey: ["media-url", value],
    enabled: uploaded,
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(value!.slice(6), 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  return uploaded ? q.data : resolveImage(value);
}

export function Media({ src, type, alt, className, controls = false }: { src: string | null | undefined; type?: string | null; alt: string; className?: string; controls?: boolean }) {
  const url = useMediaUrl(src);
  if (!url) return <div className={cn("bg-placeholder", className)} />;
  if (type === "video")
    return <video src={url} className={cn("object-cover", className)} muted={!controls} autoPlay={!controls} loop playsInline controls={controls} aria-label={alt} />;
  return <img src={url} alt={alt} loading="lazy" draggable={false} className={cn("object-cover", className)} />;
}
