import { describe, expect, it } from "vitest";
import { photoAspect, photoOutput } from "@/lib/image-editing";

describe("photo framing", () => {
  it("exports square posts at 1500 by 1500", () => {
    expect(photoAspect("post")).toBe(1);
    expect(photoOutput("post")).toEqual({ width: 1500, height: 1500 });
  });
  it("uses circular-compatible square avatars", () => {
    expect(photoAspect("avatar")).toBe(1);
    expect(photoOutput("avatar")).toEqual({ width: 800, height: 800 });
  });
  it("defaults offers to widescreen", () => { expect(photoAspect("offer")).toBe(16 / 9); });
  it("defaults bank cards to their card ratio", () => { expect(photoAspect("card")).toBe(1.6); });
});