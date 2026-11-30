import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/* Public catalogue reads. Row-level rules only return published content. */

export const postCategories = [
  "All posts",
  "Budget trips",
  "Card & cashback",
  "Hotels",
  "Flights",
  "Resorts",
  "Restaurants & cafés",
  "Tours & packages",
  "Transport",
  "Activities & attractions",
  "Shopping",
  "Entertainment",
  "Wellness & spas",
  "Travel essentials",
  "Visa & travel services",
  "Other",
] as const;
export type PostCategory = (typeof postCategories)[number];

export const offerTags = [
  "Under ৳10k", "Weekend", "Beach", "Hills", "Visa on arrival", "Card offers",
  "Cashback", "Family", "Solo", "Couples", "Flights", "Hotels",
] as const;

/** Offers and posts disappear automatically after their end date. */
export const notExpired = () => `valid_until.is.null,valid_until.gte.${new Date().toISOString().slice(0, 10)}`;

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const destinationsQuery = queryOptions({
  queryKey: ["destinations"],
  queryFn: async () =>
    must(await supabase.from("destinations").select("id, slug, name, country").order("sort_order")),
  staleTime: 5 * 60_000,
});

export const bankCardsQuery = queryOptions({
  queryKey: ["bank_cards"],
  queryFn: async () =>
    must(await supabase.from("bank_cards").select("id, slug, bank, name, network, image_url, business_id, business:businesses(logo_url)").order("sort_order")),
  staleTime: 5 * 60_000,
});

const postSelect =
  "id, headline, body, image_url, media_type, category, saved_label, posted_at, valid_until, link_url, destination_id, bank_card:bank_cards(id, bank, name, image_url), business:businesses(id, slug, name, kind, logo_url, verified, locations:business_locations(id, label, city, area, latitude, longitude, is_active))";

export const postsQuery = queryOptions({
  queryKey: ["posts"],
  queryFn: async () =>
    must(
      await supabase
        .from("posts")
        .select(postSelect)
        .eq("published", true)
        .eq("is_example", false)
        .or(notExpired())
        .order("posted_at", { ascending: false }),
    ),
});
export type PostRow = Awaited<ReturnType<typeof postsQuery.queryFn & {}>>[number];

const offerSelect =
  "id, slug, title, location, offer_label, price_label, saving_label, image_url, media_type, tags, description, terms, eligibility, contact, valid_until, valid_from, original_price_bdt, offer_price_bdt, discount_percent, max_discount_bdt, min_spend_bdt, address, booking_url, nights, guests, destination_id, bank_card:bank_cards!offers_bank_card_id_fkey(id, slug, bank, name, network, image_url), business:businesses(id, slug, name, kind, logo_url, verified), offer_locations(location:business_locations(id, label, city, area, latitude, longitude, is_active))";

export const offersQuery = queryOptions({
  queryKey: ["offers"],
  queryFn: async () =>
    must(await supabase.from("offers").select(offerSelect).eq("published", true).eq("is_example", false).or(notExpired()).order("created_at", { ascending: false })),
});
export type OfferRow = Awaited<ReturnType<typeof offersQuery.queryFn & {}>>[number];

export const offerQuery = (slug: string) =>
  queryOptions({
    queryKey: ["offer", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("offers").select(offerSelect).eq("published", true).eq("is_example", false).eq("slug", slug).limit(1);
      if (error) throw new Error(error.message);
      return data[0] ?? null;
    },
  });

export const tipsQuery = queryOptions({
  queryKey: ["tips"],
  queryFn: async () =>
    must(
      await supabase
        .from("expert_tips")
        .select("id, body, created_at, expert:experts(id, name, role, avatar_url, verified)")
        .eq("published", true)
        .eq("is_example", false)
        .order("created_at", { ascending: false }),
    ),
});
export type TipRow = Awaited<ReturnType<typeof tipsQuery.queryFn & {}>>[number];

export const likeCountsQuery = (itemType: "post" | "tip") =>
  queryOptions({
    queryKey: ["like_counts", itemType],
    queryFn: async () => {
      const rows = must(await supabase.rpc("reaction_counts", { _item_type: itemType }));
      return Object.fromEntries((rows ?? []).map((r) => [r.item_id, Number(r.total)])) as Record<string, number>;
    },
  });

export const businessProfileQuery = (slug: string) =>
  queryOptions({
    queryKey: ["business", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select("id, slug, name, kind, org_type, logo_url, verified")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const [posts, offers, cards] = await Promise.all([
        supabase.from("posts").select(postSelect).eq("business_id", data.id).eq("published", true).eq("is_example", false).or(notExpired()).order("posted_at", { ascending: false }),
        supabase.from("offers").select(offerSelect).eq("business_id", data.id).eq("published", true).eq("is_example", false).or(notExpired()).order("created_at", { ascending: false }),
        supabase.from("bank_cards").select("id, name, image_url").eq("business_id", data.id).eq("is_active", true).order("sort_order"),
      ]);
      return { business: data, posts: must(posts), offers: must(offers), cards: must(cards) };
    },
  });

export const bdPlacesQuery = queryOptions({
  queryKey: ["bd_places"],
  queryFn: async () => must(await supabase.from("bd_places").select("id, name, city, kind, latitude, longitude").order("sort_order")),
  staleTime: 60 * 60_000,
});
export type BdPlace = Awaited<ReturnType<typeof bdPlacesQuery.queryFn & {}>>[number];
