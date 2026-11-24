import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export function useMyCards() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["me", "cards", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_cards").select("bank_card_id");
      if (error) throw error;
      return data.map((r) => r.bank_card_id);
    },
  });
  return new Set(user ? q.data ?? [] : []);
}
