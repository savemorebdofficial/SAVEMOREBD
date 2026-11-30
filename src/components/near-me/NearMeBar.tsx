import { MapPin } from "lucide-react";
import { useNearMe } from "@/hooks/use-near-me";
import { distanceOptions } from "@/lib/geo";
import { privacyLine } from "@/components/near-me/NearMeDialogs";

/** "Showing deals near …" with location and distance controls. */
export function NearMeBar() {
  const near = useNearMe();
  if (!near.ready) return null;
  const on = near.choice !== "off" && !!near.origin;
  const locationValue = near.choice === "off" ? "off" : near.choice === "gps" ? "gps" : near.placeId ?? "";
  const change = (v: string) => {
    if (v === "off") near.turnOff();
    else if (v === "gps") near.useGps();
    else if (v === "pick") near.openPicker(true);
    else near.chooseCity(v);
  };
  return (
    <div className="mb-4 grid gap-1">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <MapPin className="size-4 shrink-0" />
        <span className="min-w-0">{on ? `Showing deals near ${near.label ?? "you"}` : "Distance sorting is off"}</span>
        <label className="sr-only" htmlFor="near-me-location">Change location</label>
        <select id="near-me-location" value={locationValue} onChange={(e) => change(e.target.value)} className="h-8 rounded-full border border-outline-strong bg-card px-2 text-xs font-bold">
          {!locationValue && <option value="">Choose…</option>}
          <option value="gps">Use my location</option>
          {near.places.map((p) => <option key={p.id} value={p.id}>{p.kind === "area" ? `${p.name}, ${p.city}` : p.name}</option>)}
          <option value="off">Turn off distance sorting</option>
        </select>
        {on && <>
          <label className="sr-only" htmlFor="near-me-distance">Distance</label>
          <select id="near-me-distance" value={near.maxKm ?? ""} onChange={(e) => near.setMaxKm(e.target.value ? Number(e.target.value) : null)} className="h-8 rounded-full border border-outline-strong bg-card px-2 text-xs font-bold">
            <option value="">Any distance</option>
            {distanceOptions.map((km) => <option key={km} value={km}>Within {km} km</option>)}
          </select>
        </>}
      </div>
      <p className="text-[0.65rem] text-muted-foreground">{privacyLine}</p>
    </div>
  );
}
