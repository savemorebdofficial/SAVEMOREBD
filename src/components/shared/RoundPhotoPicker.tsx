import { Camera, Loader2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Media } from "./Media";
import { useImageEditor } from "./ImageEditor";

const MAX_BYTES = 5 * 1024 * 1024;

/** Round profile photo with a camera button: picks an image, uploads it and hands back its `media:` reference. */
export function RoundPhotoPicker({ value, alt, fallback, onChange, className, label = "Change photo" }: { value: string | null | undefined; alt: string; fallback: ReactNode; onChange: (value: string) => Promise<void> | void; className?: string; label?: string }) {
  const { user } = useAuth();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const { edit, editor } = useImageEditor("avatar");
  const pick = async (file: File | undefined) => {
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) { toast.error("Choose a photo"); return; }
    if (file.size > MAX_BYTES) { toast.error("Photo is larger than 5 MB"); return; }
    setBusy(true);
    try {
      const prepared = await edit(file);
      if (!prepared) return;
      if (prepared.size > MAX_BYTES) throw new Error("Adjusted photo is larger than 5 MB");
      const ext = "png";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, prepared, { contentType: prepared.type });
      if (error) throw error;
      await onChange(`media:${path}`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };
  return (
    <><label htmlFor={id} className={cn("relative block size-16 shrink-0 cursor-pointer rounded-full", className)}>
      <span className="block size-full overflow-hidden rounded-full">
        {value ? <Media src={value} alt={alt} className="size-full" /> : fallback}
      </span>
      <span className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-accent text-accent-foreground">
        {busy ? <Loader2 className="size-3 animate-spin" /> : <Camera className="size-3" />}
      </span>
      <span className="sr-only">{label}</span>
      <input id={id} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </label>{editor}</>
  );
}
