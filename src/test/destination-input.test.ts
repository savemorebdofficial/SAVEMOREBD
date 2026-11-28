import { describe, expect, it } from "vitest";
import { escapeDestinationSearch, normalizeDestination } from "@/lib/destination-input";

describe("uploader destinations", () => {
  it("accepts a new destination outside the starter list, including Bengali names", () => {
    expect(normalizeDestination({ name: "বান্দরবান", country: "Bangladesh" }).name).toBe("বান্দরবান");
    expect(normalizeDestination({ name: "Singapore", country: "Singapore" }).name).toBe("Singapore");
  });
  it("normalizes spacing and capitalization for duplicate identity", () => {
    const first = normalizeDestination({ name: "  Saint   Martin  ", country: " Bangladesh " });
    expect(first.name).toBe("Saint Martin");
    expect(first.key).toBe(normalizeDestination({ name: "saint martin", country: "bangladesh" }).key);
  });
  it("keeps places with the same name in different countries distinct", () => {
    expect(normalizeDestination({ name: "Dhaka", country: "Bangladesh" }).key)
      .not.toBe(normalizeDestination({ name: "Dhaka", country: "India" }).key);
  });
  it("rejects blank names and countries", () => {
    expect(() => normalizeDestination({ name: " ", country: "Bangladesh" })).toThrow();
    expect(() => normalizeDestination({ name: "Dhaka", country: " " })).toThrow();
  });
  it("rejects excessively long input", () => {
    expect(() => normalizeDestination({ name: "a".repeat(101), country: "Bangladesh" })).toThrow();
  });
  it("does not treat typed wildcard characters as matching every destination", () => {
    expect(escapeDestinationSearch("100%_place")).toBe("100\\%\\_place");
  });
});