export function normalizeAccountEmail(email: string) {
  return email.trim().toLowerCase();
}

export function existingPublisher<T extends { email: string }>(rows: readonly T[], email: string) {
  return rows.find((row) => normalizeAccountEmail(row.email) === normalizeAccountEmail(email));
}

export function selectedWalletCards<T extends { id: string }>(cards: readonly T[], selected: ReadonlySet<string>): T[] {
  return cards.filter((card) => selected.has(card.id));
}