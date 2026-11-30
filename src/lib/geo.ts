/* Browser-only distance helpers for "Near me". The user's position never leaves the device. */
export type Point = { latitude: number; longitude: number };
export type BranchLike = { id: string; label: string; city: string | null; area: string | null; latitude: number | null; longitude: number | null; is_active?: boolean };

export function haversineKm(a: Point, b: Point): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.latitude - a.latitude);
  const dLon = r(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Nearest branch with coordinates, or null when none has them. */
export function nearestBranch<T extends BranchLike>(origin: Point | null, branches: T[]): { branch: T; km: number } | null {
  if (!origin) return null;
  let best: { branch: T; km: number } | null = null;
  for (const b of branches) {
    if (b.is_active === false || b.latitude == null || b.longitude == null) continue;
    const km = haversineKm(origin, { latitude: b.latitude, longitude: b.longitude });
    if (!best || km < best.km) best = { branch: b, km };
  }
  return best;
}

/** Items with a distance come first (nearest first); the rest keep their order after them. Items beyond maxKm drop out. */
export function sortByDistance<T>(items: T[], distance: (item: T) => number | null, maxKm: number | null): T[] {
  const withKm = items.map((item, i) => ({ item, i, km: distance(item) }));
  return withKm
    .filter((x) => maxKm == null || (x.km != null && x.km <= maxKm))
    .sort((a, b) => (a.km == null ? (b.km == null ? a.i - b.i : 1) : b.km == null ? -1 : a.km - b.km || a.i - b.i))
    .map((x) => x.item);
}

export const formatKm = (km: number) => (km < 10 ? `${km.toFixed(1)} km away` : `${Math.round(km)} km away`);

/** Reads coordinates from common Google Maps link shapes. */
export function parseMapsLink(link: string): Point | null {
  const text = decodeURIComponent(link.trim());
  const patterns = [/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/, /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/, /^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const latitude = Number(m[1]), longitude = Number(m[2]);
      if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
    }
  }
  return null;
}

export const distanceOptions = [2, 5, 10, 25] as const;

/** Nearest valid branch for an offer, plus how many other active branches it covers. */
export function offerDistance(origin: Point | null, links: { location: BranchLike | null }[] | null | undefined) {
  const branches = (links ?? []).map((l) => l.location).filter((l): l is BranchLike => !!l && l.is_active !== false);
  const nearest = nearestBranch(origin, branches);
  const fallback = branches[0] ?? null;
  return { nearest, branch: nearest?.branch ?? fallback, others: Math.max(0, branches.length - 1), km: nearest?.km ?? null };
}
