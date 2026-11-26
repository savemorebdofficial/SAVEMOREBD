import * as Dialog from "@radix-ui/react-dialog";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";

export function ImageViewer({ url, alt, onClose }: { url: string; alt: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const touchStart = useRef<number | null>(null);
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[70] bg-header" />
      <Dialog.Content className="photo-viewer fixed inset-0 z-[71] flex flex-col bg-header text-header-foreground" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
        <Dialog.Title className="sr-only">{alt || "Photo"}</Dialog.Title><Dialog.Description className="sr-only">Full-screen photo</Dialog.Description>
        <TransformWrapper initialScale={1} minScale={1} maxScale={8} centerOnInit onTransform={(_, state) => setScale(state.scale)} wheel={{ step: 0.05 }} doubleClick={{ mode: "toggle", step: 2 }}>
          {({ zoomIn, zoomOut, resetTransform }) => <>
            <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
              <p className="min-w-0 truncate text-sm font-semibold">{alt || "Photo"}</p>
              <Button type="button" size="icon" variant="ghost" aria-label="Close photo" title="Close photo" onClick={onClose}><X /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden" onTouchStart={(e) => { touchStart.current = e.touches.length === 1 && scale === 1 ? e.touches[0]?.clientY ?? null : null; }} onTouchEnd={(e) => { const start = touchStart.current; touchStart.current = null; const end = e.changedTouches[0]?.clientY; if (start !== null && end !== undefined && scale === 1 && end - start > 120) onClose(); }}>
              <TransformComponent wrapperClass="photo-viewer-surface" contentClass="photo-viewer-content"><img src={url} alt={alt} draggable={false} className="max-h-[calc(100dvh-10rem)] max-w-[100vw] select-none object-contain" /></TransformComponent>
            </div>
            <div className="flex shrink-0 items-center justify-center gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button type="button" size="icon" variant="ghost" aria-label="Zoom out" title="Zoom out" onClick={() => zoomOut()}><Minus /></Button>
              <span className="w-14 text-center text-sm tabular-nums">{Math.round(scale * 100)}%</span>
              <Button type="button" size="icon" variant="ghost" aria-label="Zoom in" title="Zoom in" onClick={() => zoomIn()}><Plus /></Button>
              <Button type="button" size="icon" variant="ghost" aria-label="Reset zoom" title="Reset zoom" onClick={() => resetTransform()}><RotateCcw /></Button>
            </div>
          </>}
        </TransformWrapper>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}