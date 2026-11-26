import { ImagePlus, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Media } from "./Media";
import { useImageEditor } from "./ImageEditor";
import type { PhotoContext } from "@/lib/image-editing";

export const MAX_VIDEO_SECONDS = 15;

function videoSeconds(file: File) {
  return new Promise<number>((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(v.duration); };
    v.onerror = () => reject(new Error("Could not read this video"));
    v.src = URL.createObjectURL(file);
  });
}

/** Pick a photo or a video (max 15 seconds) from the device gallery and upload it. */
export function MediaPicker({ value, type, onChange, label = "Photo or video", imagesOnly = false, photoContext = "offer" }: { value: string; type: string; onChange: (value: string, type: "image" | "video") => void; label?: string; imagesOnly?: boolean; photoContext?: PhotoContext }) {
  const { user } = useAuth();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const { edit, editor } = useImageEditor(photoContext);
  const pick = async (file: File | undefined) => {
    if (!file || !user) return;
    const isVideo = file.type.startsWith("video/");
    if (!isVideo && !file.type.startsWith("image/")) { toast.error("Choose a photo or video"); return; }
    if (isVideo && imagesOnly) { toast.error("Choose a photo"); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error("File is larger than 50 MB"); return; }
    setBusy(true);
    try {
      if (isVideo && (await videoSeconds(file)) > MAX_VIDEO_SECONDS + 0.5) { toast.error(`Videos can be at most ${MAX_VIDEO_SECONDS} seconds`); return; }
      const prepared = isVideo ? file : await edit(file);
      if (!prepared) return;
      if (prepared.size > 50 * 1024 * 1024) throw new Error("Adjusted photo is larger than 50 MB");
      const ext = prepared.name.split(".").pop()?.toLowerCase() || (isVideo ? "mp4" : "png");
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, prepared, { contentType: prepared.type });
      if (error) throw error;
      onChange(`media:${path}`, isVideo ? "video" : "image");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };
  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">{label}</span>
      <label htmlFor={id} className="relative flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-input bg-muted text-sm text-muted-foreground hover:border-ring">
        {value ? <Media src={value} type={type} alt="Selected media" className="absolute inset-0 size-full" /> : <span className="flex flex-col items-center gap-1 p-3 text-center"><ImagePlus className="size-6" />Choose from gallery{!imagesOnly && <small>Photos, or videos up to {MAX_VIDEO_SECONDS} sec</small>}</span>}
        {busy && <span className="absolute inset-0 flex items-center justify-center bg-background/70"><Loader2 className="size-6 animate-spin" /></span>}
        {value && !busy && <span className="absolute right-2 bottom-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-semibold text-foreground">Change</span>}
      </label>
      <input id={id} type="file" disabled={busy} className="sr-only" accept={imagesOnly ? "image/*" : "image/*,video/*"} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      {editor}
    </div>
  );
}
