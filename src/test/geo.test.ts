import { describe, expect, it } from "vitest";
import { haversineKm, nearestBranch, parseMapsLink, sortByDistance } from "@/lib/geo";

const gulshan = { latitude: 23.7925, longitude: 90.4078 };
describe("near me", () => {
  it("measures Dhaka to Chattogram at about 213 km", () => {
    expect(haversineKm({ latitude: 23.8103, longitude: 90.4125 }, { latitude: 22.3569, longitude: 91.7832 })).toBeGreaterThan(200);
    expect(haversineKm({ latitude: 23.8103, longitude: 90.4125 }, { latitude: 22.3569, longitude: 91.7832 })).toBeLessThan(225);
  });
  it("picks the nearest active branch with coordinates", () => {
    const branches = [
      { id: "a", label: "Ctg", city: null, area: null, latitude: 22.35, longitude: 91.78 },
      { id: "b", label: "Banani", city: null, area: null, latitude: 23.7937, longitude: 90.4066 },
      { id: "c", label: "Closed", city: null, area: null, latitude: 23.7925, longitude: 90.4078, is_active: false },
      { id: "d", label: "Unknown", city: null, area: null, latitude: null, longitude: null },
    ];
    expect(nearestBranch(gulshan, branches)?.branch.id).toBe("b");
  });
  it("puts offers without distance after the ones with distance, and applies the limit", () => {
    const km: Record<string, number | null> = { far: 30, none: null, near: 1 };
    expect(sortByDistance(["far", "none", "near"], (x) => km[x] ?? null, null)).toEqual(["near", "far", "none"]);
    expect(sortByDistance(["far", "none", "near"], (x) => km[x] ?? null, 5)).toEqual(["near"]);
  });
  it("reads coordinates from Google Maps links", () => {
    expect(parseMapsLink("https://www.google.com/maps/place/X/@23.7925,90.4078,15z")).toEqual(gulshan);
    expect(parseMapsLink("https://maps.google.com/?q=23.7925,90.4078")).toEqual(gulshan);
    expect(parseMapsLink("https://www.google.com/maps/place/X/data=!3d23.7925!4d90.4078")).toEqual(gulshan);
    expect(parseMapsLink("https://goo.gl/maps/abc")).toBeNull();
  });
});
