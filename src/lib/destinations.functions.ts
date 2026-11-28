import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { escapeDestinationSearch, normalizeDestination } from "@/lib/destination-input";

async function requireDestinationPublisher(supabase: SupabaseClient<Database>, businessId: string) {
  const { data, error } = await supabase.rpc("has_business_role", {
    _business_id: businessId, _roles: ["owner", "manager", "editor"],
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Publisher access is required to manage destinations.");
}

export const getPublisherDestinations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ businessId: z.uuid() }))
  .handler(async ({ data, context }) => {
    await requireDestinationPublisher(context.supabase, data.businessId);
    // The public catalogue excludes places without live content. Authorized uploaders
    // need these names as well, including destinations used by their saved drafts.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const places: { id: string; name: string; country: string }[] = [];
    for (let from = 0; ; from += 500) {
      const result = await supabaseAdmin.from("destinations").select("id,name,country")
        .order("name").order("id").range(from, from + 499);
      if (result.error) throw new Error(result.error.message);
      places.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) break;
    }
    return places;
  });

export const addPublisherDestination = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ businessId: z.uuid(), name: z.string(), country: z.string() }))
  .handler(async ({ data, context }) => {
    const destination = normalizeDestination(data);
    await requireDestinationPublisher(context.supabase, data.businessId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await supabaseAdmin.from("destinations").select("id,name,country")
      .ilike("name", escapeDestinationSearch(destination.name))
      .ilike("country", escapeDestinationSearch(destination.country))
      .order("id").limit(1).maybeSingle();
    if (existing.error) throw new Error(existing.error.message);
    if (existing.data) return existing.data;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(destination.key));
    const slug = `destination-${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
    const created = await supabaseAdmin.from("destinations")
      .insert({ name: destination.name, country: destination.country, slug })
      .select("id,name,country").single();
    if (!created.error && created.data) return created.data;
    if (created.error?.code === "23505") {
      const concurrent = await supabaseAdmin.from("destinations").select("id,name,country").eq("slug", slug).single();
      if (!concurrent.error && concurrent.data) return concurrent.data;
    }
    throw new Error(created.error?.message ?? "Could not add destination.");
  });