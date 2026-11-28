import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { CardPicker } from "@/components/shared/CardPicker";
import { searchBankGroups, groupByBank, type BankCardRow } from "@/lib/card-filters";

vi.mock("@/components/shared/Media", () => ({ Media: () => null }));
vi.mock("@/components/shared/BankLogo", () => ({ BankLogo: () => null }));

const cards: BankCardRow[] = [
  { id: "city-amex", bank: "City Bank", name: "Amex Gold", network: "Amex", image_url: null, business: null },
  { id: "city-visa", bank: "City Bank", name: "Visa Platinum", network: "Visa", image_url: null, business: null },
  { id: "ebl-visa", bank: "EBL", name: "Visa Signature", network: "Visa", image_url: null, business: null },
];

afterEach(cleanup);

function Harness({ mode, changed }: { mode: "single" | "multiple"; changed: (ids: string[]) => void }) {
  const [selected, setSelected] = useState(new Set<string>());
  return <CardPicker cards={cards} selected={selected} mode={mode} onChange={(next) => { setSelected(next); changed([...next]); }} />;
}

function openBank(name: string) {
  fireEvent.click(within(screen.getByRole("list", { name: "Banks" })).getByRole("button", { name: new RegExp(name) }));
}

describe("shared bank-first card selection", () => {
  it("searches bank names and card names without losing their bank grouping", () => {
    const groups = groupByBank(cards);
    expect(searchBankGroups(groups, " city ").map((g) => g.bank)).toEqual(["City Bank"]);
    expect(searchBankGroups(groups, "SIGNATURE").map((g) => g.bank)).toEqual(["EBL"]);
    expect(searchBankGroups(groups, "unknown")).toEqual([]);
  });

  it("keeps choices from multiple banks for Home, Discover and My Cards", () => {
    const changed = vi.fn();
    render(<Harness mode="multiple" changed={changed} />);
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    openBank("City Bank");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search cards" }), { target: { value: "gold" } });
    fireEvent.click(screen.getByRole("button", { name: /Amex Gold/ }));
    fireEvent.click(screen.getByRole("button", { name: "All banks" }));
    openBank("EBL");
    fireEvent.click(screen.getByRole("button", { name: /Visa Signature/ }));
    expect(changed).toHaveBeenLastCalledWith(["city-amex", "ebl-visa"]);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(changed).toHaveBeenLastCalledWith([]);
  });

  it("replaces the eligible or promoted card in publisher forms and allows clearing", () => {
    const changed = vi.fn();
    render(<Harness mode="single" changed={changed} />);
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    openBank("City Bank");
    fireEvent.click(screen.getByRole("button", { name: /Amex Gold/ }));
    fireEvent.click(screen.getByRole("button", { name: "All banks" }));
    openBank("EBL");
    fireEvent.click(screen.getByRole("button", { name: /Visa Signature/ }));
    expect(changed).toHaveBeenLastCalledWith(["ebl-visa"]);
    fireEvent.click(screen.getByRole("button", { name: /Visa Signature/ }));
    expect(changed).toHaveBeenLastCalledWith([]);
  });
});