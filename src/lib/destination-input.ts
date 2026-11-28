export function normalizeDestination(input: { name: string; country: string }) {
  const name = input.name.normalize("NFKC").trim().replace(/\s+/g, " ");
  const country = input.country.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!name || !country) throw new Error("Enter the destination name and country.");
  if (name.length > 100 || country.length > 100) throw new Error("Destination name and country must each be 100 characters or fewer.");
  return { name, country, key: JSON.stringify([name.toLocaleLowerCase("en"), country.toLocaleLowerCase("en")]) };
}

export const escapeDestinationSearch = (value: string) => value.replace(/[\\%_]/g, "\\$&");