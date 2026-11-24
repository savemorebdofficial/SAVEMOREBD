import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type ItemType = "post" | "offer" | "tip";

/* The signed-in user's own saves and likes. Guests get empty sets. */
export function useMyInteractions() {
  const { user } = useAuth();
  const saved = useQuery({
    queryKey: ["me", "saved", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_items").select("item_type, item_id, created_at");
      if (error) throw error;
      return data;
    },
  });
  const liked = useQuery({
    queryKey: ["me", "reactions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("reactions").select("item_type, item_id");
      if (error) throw error;
      return data;
    },
  });
  const savedSet = new Set((user ? saved.data ?? [] : []).map((r) => `${r.item_type}:${r.item_id}`));
  const likedSet = new Set((user ? liked.data ?? [] : []).map((r) => `${r.item_type}:${r.item_id}`));
  return {
    savedRows: user ? saved.data ?? [] : [],
    isSaved: (t: ItemType, id: string) => savedSet.has(`${t}:${id}`),
    isLiked: (t: ItemType, id: string) => likedSet.has(`${t}:${id}`),
  };
}

/** Returns a guard that sends guests to sign-in with a short explanation. */
export function useRequireSignIn() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (reason: string) => {
    if (user) return user;
    toast(`Sign in to ${reason}`, {
      action: { label: "Sign in", onClick: () => navigate({ to: "/auth" }) },
    });
    return null;
  };
}

export function useInteractionActions() {
  const qc = useQueryClient();
  const requireSignIn = useRequireSignIn();
  const { isSaved, isLiked } = useMyInteractions();

  const save = useMutation({
    mutationFn: async ({ type, id }: { type: ItemType; id: string }) => {
      const user = requireSignIn("save this");
      if (!user) return null;
      if (isSaved(type, id)) {
        const { error } = await supabase.from("saved_items").delete().match({ item_type: type, item_id: id, user_id: user.id });
        if (error) throw error;
        return "removed";
      }
      const { error } = await supabase.from("saved_items").insert({ item_type: type, item_id: id, user_id: user.id });
      if (error) throw error;
      return "saved";
    },
    onSuccess: (r) => {
      if (!r) return;
      toast(r === "saved" ? "Saved to your account" : "Removed from saved");
      qc.invalidateQueries({ queryKey: ["me", "saved"] });
    },
    onError: () => toast.error("Couldn't update saved items. Please try again."),
  });

  const like = useMutation({
    mutationFn: async ({ type, id }: { type: "post" | "tip"; id: string }) => {
      const user = requireSignIn("like this");
      if (!user) return null;
      if (isLiked(type, id)) {
        const { error } = await supabase.from("reactions").delete().match({ item_type: type, item_id: id, user_id: user.id });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("reactions").insert({ item_type: type, item_id: id, user_id: user.id });
        if (error) throw error;
      }
      return type;
    },
    onSuccess: (type) => {
      if (!type) return;
      qc.invalidateQueries({ queryKey: ["me", "reactions"] });
      qc.invalidateQueries({ queryKey: ["like_counts", type] });
    },
    onError: () => toast.error("Couldn't save your like. Please try again."),
  });

  const report = useMutation({
    mutationFn: async ({ type, id, reason }: { type: ItemType; id: string; reason: string }) => {
      const user = requireSignIn("report this");
      if (!user) return null;
      const { error } = await supabase.from("reports").insert({ item_type: type, item_id: id, reason, user_id: user.id });
      if (error) throw error;
      return true;
    },
    onSuccess: (ok) => ok && toast("Thanks — our team will review this"),
    onError: () => toast.error("Couldn't send your report. Please try again."),
  });

  return { save, like, report, isSaved, isLiked };
}
