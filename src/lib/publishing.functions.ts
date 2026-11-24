import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getPublishingContext = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [roles, businesses, experts, memberships, access] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("businesses").select("id,name,kind,logo_url,verified,status,org_type").order("name"),
      supabase.from("experts").select("id,name,role,avatar_url,verified").eq("user_id", userId),
      supabase.from("business_members").select("business_id,role").eq("user_id", userId),
      supabase.from("publisher_access").select("publisher_type").eq("user_id", userId).eq("is_active", true),
    ]);
    for (const response of [roles, businesses, experts, memberships, access]) {
      if (response.error) throw new Error(response.error.message);
    }
    const admin = roles.data?.some((r) => r.role === "admin") ?? false;
    const editable = await Promise.all((businesses.data ?? []).map(async (b) => {
      const { data, error } = await supabase.rpc("has_business_role", { _business_id: b.id, _roles: ["owner", "manager", "editor"] });
      if (error) throw new Error(error.message);
      if (!data) return null;
      const role = admin ? "owner" as const : memberships.data?.find((m) => m.business_id === b.id)?.role;
      return role ? { ...b, role } : null;
    }));
    let availableExperts = experts.data ?? [];
    if (admin) {
      const result = await supabase.from("experts").select("id,name,role,avatar_url,verified").order("name");
      if (result.error) throw new Error(result.error.message);
      availableExperts = result.data ?? [];
    }
    return { admin, businesses: editable.filter((b) => b !== null), experts: availableExperts, access: access.data ?? [] };
  });

export const getPublisherItems = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { kind: "post" | "offer" | "tip" }) => {
    if (!["post", "offer", "tip"].includes(input.kind)) throw new Error("Invalid content type");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const publishing = await getPublishingContext();
    const businessIds = publishing.businesses.map((b) => b.id);
    const expertIds = publishing.experts.map((e) => e.id);
    if (data.kind === "post") {
      if (!businessIds.length) return { posts: [], offers: [], tips: [] };
      const result = await supabase.from("posts").select("*").in("business_id", businessIds).order("posted_at", { ascending: false });
      if (result.error) throw new Error(result.error.message);
      return { posts: result.data ?? [], offers: [], tips: [] };
    }
    if (data.kind === "offer") {
      if (!businessIds.length && !publishing.admin) return { posts: [], offers: [], tips: [] };
      let query = supabase.from("offers").select("*").order("created_at", { ascending: false });
      if (!publishing.admin) query = query.in("business_id", businessIds);
      const result = await query;
      if (result.error) throw new Error(result.error.message);
      return { posts: [], offers: result.data ?? [], tips: [] };
    }
    if (!expertIds.length) return { posts: [], offers: [], tips: [] };
    const result = await supabase.from("expert_tips").select("*").in("expert_id", expertIds).order("created_at", { ascending: false });
    if (result.error) throw new Error(result.error.message);
    return { posts: [], offers: [], tips: result.data ?? [] };
  });