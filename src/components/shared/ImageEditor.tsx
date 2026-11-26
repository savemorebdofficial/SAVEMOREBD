import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { RotateCw, RotateCcw, Undo2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cropPhoto, photoAspect, type PhotoContext, type PixelCrop } from "@/lib/image-editing";

export function useImageEditor(context: PhotoContext) {
  const [file, setFile] = useState<File | null>(null);
  const pending = useRef<((file: File | null) => void) | null>(null);
  useEffect(() => () => { pending.current?.(null); }, []);
  const finish = (result: File | null) => { pending.current?.(result); pending.current = null; setFile(null); };
  return {
    edit: (photo: File) => new Promise<File | null>((resolve) => { pending.current?.(null); pending.current = resolve; setFile(photo); }),
    editor: file ? <ImageEditor file={file} context={context} onDone={finish} /> : null,
  };
}

function ImageEditor({ file, context, onDone }: { file: File; context: PhotoContext; onDone: (file: File | null) => void }) {
  const [url, setUrl] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [area, setArea] = useState<PixelCrop | null>(null);
  const [busy, setBusy] = useState(false);
  const [aspect, setAspect] = useState(photoAspect(context));
  useEffect(() => { const objectUrl = URL.createObjectURL(file); setUrl(objectUrl); return () => URL.revokeObjectURL(objectUrl); }, [file]);
  const reset = () => { setCrop({ x: 0, y: 0 }); setZoom(1); setRotation(0); };
  const apply = async () => {
    if (!area || !url || busy) return;
    setBusy(true);
    try { onDone(await cropPhoto(url, area, rotation, context, aspect)); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not adjust photo"); setBusy(false); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onDone(null); }}>
    <DialogContent className="max-h-[95dvh] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto rounded-lg p-4 sm:p-6" onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }} onInteractOutside={(e) => e.preventDefault()}>
      <DialogTitle>Adjust photo</DialogTitle>
      <DialogDescription className="sr-only">Photo crop editor</DialogDescription>
      <div className="relative h-[min(48dvh,26rem)] min-h-40 overflow-hidden rounded-lg bg-header">
        {url && <Cropper image={url} crop={crop} zoom={zoom} rotation={rotation} aspect={aspect} cropShape={context === "avatar" ? "round" : "rect"} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} zoomSpeed={0.15} />}
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold">Zoom<input aria-label="Photo zoom" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="min-w-0 flex-1 accent-accent" /><span className="w-12 text-right tabular-nums">{Math.round(zoom * 100)}%</span></label>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="icon" aria-label="Rotate left" title="Rotate left" onClick={() => setRotation((r) => r - 90)}><RotateCcw /></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Rotate right" title="Rotate right" onClick={() => setRotation((r) => r + 90)}><RotateCw /></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Reset photo" title="Reset photo" onClick={reset}><Undo2 /></Button>
        {context !== "avatar" && context !== "post" && <label className="ml-auto flex items-center gap-2 text-sm">Shape<select aria-label="Crop shape" value={aspect} onChange={(e) => { setAspect(Number(e.target.value)); setCrop({ x: 0, y: 0 }); setZoom(1); }} className="h-9 rounded-md border border-input bg-background px-2"><option value={photoAspect(context)}>Default</option><option value={1}>Square</option><option value={4 / 3}>Landscape</option><option value={3 / 4}>Portrait</option></select></label>}
      </div>
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" disabled={busy} onClick={() => onDone(null)}>Cancel</Button><Button type="button" disabled={!area || busy} onClick={apply}>{busy && <Loader2 className="animate-spin" />}Apply photo</Button></div>
    </DialogContent>
  </Dialog>;
}