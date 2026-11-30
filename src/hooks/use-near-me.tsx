import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { bdPlacesQuery, type BdPlace } from "@/lib/api";
import { haversineKm, type Point } from "@/lib/geo";

/* Only the user's choice (gps / city / off), the chosen city and the distance limit are stored, on this device.
   The precise position stays in memory and is never sent to the server. */
const KEY = "savemore-near-me";
type Choice = "gps" | "city" | "off";
type Saved = { choice: Choice | null; placeId: string | null; maxKm: number | null };

type NearMe = {
  ready: boolean;
  origin: Point | null;
  label: string | null;
  choice: Choice | null;
  placeId: string | null;
  maxKm: number | null;
  places: BdPlace[];
  promptOpen: boolean;
  pickerOpen: boolean;
  useGps: () => void;
  chooseCity: (placeId: string) => void;
  turnOff: () => void;
  setMaxKm: (km: number | null) => void;
  openPicker: (open: boolean) => void;
  dismissPrompt: () => void;
};
const Ctx = createContext<NearMe | null>(null);

export function NearMeProvider({ children }: { children: ReactNode }) {
  const places = useQuery(bdPlacesQuery).data ?? [];
  const [saved, setSaved] = useState<Saved>({ choice: null, placeId: null, maxKm: null });
  const [loaded, setLoaded] = useState(false);
  const [gps, setGps] = useState<Point | null>(null);
  const [gpsFailed, setGpsFailed] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const persist = useCallback((next: Saved) => {
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }, []);

  const locate = useCallback((onFail: () => void) => {
    if (!("geolocation" in navigator)) { setGpsFailed(true); onFail(); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ latitude: p.coords.latitude, longitude: p.coords.longitude }); setGpsFailed(false); },
      () => { setGpsFailed(true); onFail(); },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  useEffect(() => {
    let s: Saved = { choice: null, placeId: null, maxKm: null };
    try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { /* ignore */ }
    setSaved(s);
    setLoaded(true);
    if (!s.choice) setPromptOpen(true);
    else if (s.choice === "gps") locate(() => { if (!s.placeId) setPickerOpen(true); });
  }, [locate]);

  const value = useMemo<NearMe>(() => {
    const place = places.find((p) => p.id === saved.placeId) ?? null;
    const usingGps = saved.choice === "gps" && gps && !gpsFailed;
    const origin = saved.choice === "off" ? null : usingGps ? gps : place ? { latitude: place.latitude, longitude: place.longitude } : null;
    let label: string | null = null;
    if (usingGps && gps) {
      const ranked = places.map((p) => ({ p, km: haversineKm(gps, p) })).sort((a, b) => a.km - b.km);
      const area = ranked.find((r) => r.p.kind === "area" && r.km < 4)?.p;
      const city = ranked.find((r) => r.p.kind === "city")?.p;
      label = area ? `${area.name}, ${area.city}` : city ? (ranked[0]!.km < 40 ? city.name : `near ${city.name}`) : "your location";
    } else if (place) label = place.kind === "area" ? `${place.name}, ${place.city}` : place.name;
    return {
      ready: loaded, origin, label, choice: saved.choice, placeId: saved.placeId, maxKm: saved.maxKm, places, promptOpen, pickerOpen,
      useGps: () => { persist({ ...saved, choice: "gps" }); setPromptOpen(false); locate(() => { if (!saved.placeId) setPickerOpen(true); }); },
      chooseCity: (placeId) => { persist({ ...saved, choice: "city", placeId }); setPromptOpen(false); setPickerOpen(false); },
      turnOff: () => persist({ ...saved, choice: "off" }),
      setMaxKm: (maxKm) => persist({ ...saved, maxKm }),
      openPicker: (open) => { setPickerOpen(open); if (open) setPromptOpen(false); },
      dismissPrompt: () => { setPromptOpen(false); if (!saved.choice) persist({ ...saved, choice: "off" }); },
    };
  }, [places, saved, gps, gpsFailed, loaded, promptOpen, pickerOpen, persist, locate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNearMe(): NearMe {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useNearMe must be used inside NearMeProvider");
  return ctx;
}
