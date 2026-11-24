import { describe, expect, it } from "vitest";
import { canEdit, canPublish, publicContent } from "@/lib/publishing-rules";
import { matchesSelectedCards } from "@/lib/card-filters";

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