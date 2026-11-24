import { describe, expect, it } from "vitest";
import { canEdit, canPublish, publicContent } from "@/lib/publishing-rules";
import { groupByBank, matchesSelectedCards, searchByName } from "@/lib/card-filters";

describe("Publisher permissions", () => {
  it("owners and managers can publish", () => {
    expect(canPublish("owner")).toBe(true);
    expect(canPublish("manager")).toBe(true);
    expect(canPublish("editor")).toBe(false);
  });
  it("editors can edit drafts but not published posts", () => {
    expect(canEdit("editor", false)).toBe(true);
    expect(canEdit("editor", true)).toBe(false);
    expect(canEdit("owner", true)).toBe(true);
  });
  it("drafts do not appear to everyone", () => {
    expect(publicContent("post", false, true)).toBe(false);
    expect(publicContent("offer", false, true)).toBe(false);
    expect(publicContent("tip", false, true)).toBe(false);
    expect(publicContent("post", true, true)).toBe(true);
  });
  it("starter examples are not presented as genuine publisher content", () => {
    expect(publicContent("post", true, true, true)).toBe(false);
    expect(publicContent("offer", true, true, true)).toBe(false);
    expect(publicContent("tip", true, true, true)).toBe(false);
    expect(publicContent("tip", true, true, false)).toBe(true);
  });
});

describe("card filters", () => {
  it("shows any post or offer matching one of multiple selected cards", () => {
    const selected = new Set(["card-a", "card-b"]);
    expect(matchesSelectedCards("card-a", selected)).toBe(true);
    expect(matchesSelectedCards("card-b", selected)).toBe(true);
    expect(matchesSelectedCards("card-c", selected)).toBe(false);
    expect(matchesSelectedCards(null, selected)).toBe(false);
  });

  it("shows all posts and offers when no card filter is selected", () => {
    expect(matchesSelectedCards("card-a", new Set())).toBe(true);
    expect(matchesSelectedCards(null, new Set())).toBe(true);
  });
});
describe("Place and card pickers", () => {
  const card = (id: string, bank: string, logo: string | null = null) => ({ id, bank, name: id, network: null, image_url: null, business: logo ? { logo_url: logo } : null });
  it("groups cards under their bank in catalogue order, taking the bank's photo", () => {
    const groups = groupByBank([card("a", "City Bank"), card("b", "EBL", "media:ebl.png"), card("c", "City Bank", "media:city.png")]);
    expect(groups.map((g) => g.bank)).toEqual(["City Bank", "EBL"]);
    expect(groups[0]?.cards.map((c) => c.id)).toEqual(["a", "c"]);
    expect(groups[0]?.logo).toBe("media:city.png");
    expect(groups[1]?.logo).toBe("media:ebl.png");
  });
  it("cards picked from several banks all count as matches", () => {
    const picked = new Set(["city-amex", "ebl-visa"]);
    expect(matchesSelectedCards("city-amex", picked)).toBe(true);
    expect(matchesSelectedCards("ebl-visa", picked)).toBe(true);
    expect(matchesSelectedCards("brac-visa", picked)).toBe(false);
  });
  it("place search ignores case and also matches the country", () => {
    const places = [{ name: "Cox's Bazar", country: "Bangladesh" }, { name: "Bangkok", country: "Thailand" }];
    expect(searchByName(places, "cox").map((p) => p.name)).toEqual(["Cox's Bazar"]);
    expect(searchByName(places, "THAI").map((p) => p.name)).toEqual(["Bangkok"]);
    expect(searchByName(places, "  ")).toHaveLength(2);
  });
});
