export function matchesSelectedCards(
  cardId: string | null | undefined,
  selectedCardIds: ReadonlySet<string>,
): boolean {
  return selectedCardIds.size === 0 || (cardId != null && selectedCardIds.has(cardId));
}