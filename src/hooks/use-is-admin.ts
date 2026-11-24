import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

/* Admin status comes from the protected roles table, never from the client. */
export function useIsAdmin() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["me", "is_admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });
  return { isAdmin: !!q.data, loading: !!user && q.isLoading };
}
