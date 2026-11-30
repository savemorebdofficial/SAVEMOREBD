import { MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useNearMe } from "@/hooks/use-near-me";

export const privacyLine = "Your location is only used to sort deals and is never saved.";

/** One-time prompt plus the city picker it falls back to. */
export function NearMeDialogs() {
  const near = useNearMe();
  const cities = near.places.filter((p) => p.kind === "city");
  const areas = near.places.filter((p) => p.kind === "area");
  return <>
    <Dialog open={near.promptOpen} onOpenChange={(o) => { if (!o) near.dismissPrompt(); }}>
      <DialogContent className="max-w-sm">
        <DialogTitle className="flex items-center gap-2 font-display text-xl"><MapPin className="size-5" /> Allow location to see deals closest to you</DialogTitle>
        <DialogDescription>{privacyLine}</DialogDescription>
        <div className="grid gap-2 pt-2">
          <Button onClick={near.useGps}><Navigation className="size-4" /> Allow</Button>
          <Button variant="outline" onClick={() => near.openPicker(true)}>Choose city instead</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={near.pickerOpen} onOpenChange={near.openPicker}>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogTitle className="font-display text-xl">Choose your city</DialogTitle>
        <DialogDescription>{privacyLine}</DialogDescription>
        <PlaceGrid title="Cities" places={cities} current={near.placeId} onPick={near.chooseCity} />
        <PlaceGrid title="Dhaka areas" places={areas} current={near.placeId} onPick={near.chooseCity} />
      </DialogContent>
    </Dialog>
  </>;
}

function PlaceGrid({ title, places, current, onPick }: { title: string; places: { id: string; name: string }[]; current: string | null; onPick: (id: string) => void }) {
  return <div>
    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</p>
    <div className="grid grid-cols-2 gap-2">
      {places.map((p) => <Button key={p.id} variant={p.id === current ? "default" : "outline"} size="sm" onClick={() => onPick(p.id)}>{p.name}</Button>)}
    </div>
  </div>;
}
