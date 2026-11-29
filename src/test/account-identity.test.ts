import { describe, expect, it } from "vitest";
import { existingPublisher, selectedWalletCards } from "@/lib/account-identity";

describe("one account identity", () => {
  it("finds an existing publisher regardless of email case or whitespace", () => {
    const publisher = { email: "person@example.com", publisher_type: "bank" };
    expect(existingPublisher([publisher], " PERSON@EXAMPLE.COM ")).toBe(publisher);
    expect(existingPublisher([publisher], "other@example.com")).toBeUndefined();
  });
  it("shows every selected card and excludes cards not carried", () => {
    const cards = [{ id: "one", image_url: "media:one.png" }, { id: "two", image_url: "media:two.png" }, { id: "three", image_url: "media:three.png" }];
    expect(selectedWalletCards(cards, new Set(["one", "two"]))).toEqual([cards[0], cards[1]]);
    expect(selectedWalletCards(cards, new Set(["two"]))).toEqual([cards[1]]);
    expect(selectedWalletCards(cards, new Set())).toEqual([]);
  });
});