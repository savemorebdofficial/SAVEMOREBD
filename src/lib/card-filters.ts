export function matchesSelectedCards(
  cardId: string | null | undefined,
  selectedCardIds: ReadonlySet<string>,
): boolean {
  return selectedCardIds.size === 0 || (cardId != null && selectedCardIds.has(cardId));
}

export type BankCardRow = {
  id: string;
  bank: string;
  name: string;
  network: string | null;
  image_url: string | null;
  business: { logo_url: string | null } | null;
};

export type BankGroup<T extends BankCardRow = BankCardRow> = { bank: string; logo: string | null; cards: T[] };

/** Cards grouped under their bank, keeping the catalogue order; the bank's photo is the first logo found. */
export function groupByBank<T extends BankCardRow>(cards: readonly T[]): BankGroup<T>[] {
  const groups = new Map<string, BankGroup<T>>();
  for (const c of cards) {
    const g = groups.get(c.bank) ?? { bank: c.bank, logo: null, cards: [] };
    g.logo ??= c.business?.logo_url ?? null;
    g.cards.push(c);
    groups.set(c.bank, g);
  }
  return [...groups.values()];
}

/** Case-insensitive search over names (and optional extra text such as country). */
export function searchByName<T extends { name: string; country?: string | null }>(items: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter((i) => `${i.name} ${i.country ?? ""}`.toLowerCase().includes(q));
}

export function searchBankGroups<T extends BankCardRow>(groups: readonly BankGroup<T>[], query: string): BankGroup<T>[] {
  const q = query.trim().toLowerCase();
  return groups.filter((g) => !q || g.bank.toLowerCase().includes(q) || g.cards.some((c) => c.name.toLowerCase().includes(q)));
}

export function toggleCardSelection(selected: ReadonlySet<string>, id: string, mode: "single" | "multiple"): Set<string> {
  if (mode === "single") return selected.has(id) ? new Set() : new Set([id]);
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
