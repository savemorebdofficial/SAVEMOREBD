import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, MessageSquare, ShieldCheck, Tag } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle } from "@/components/layout/PageTitle";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { PublisherAccessAdmin } from "@/components/publishing/PublisherAccessAdmin";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Super Admin — Save More" },
    { name: "description", content: "Review organizations, authorize publishers and manage accounts for Save More." },
    { property: "og:title", content: "Super Admin — Save More" },
    { property: "og:description", content: "Publisher authorization and organization review." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: AdminPage,
});

function AdminPage() {
  const { user, ready } = useAuth();
  const { isAdmin, loading } = useIsAdmin();
  if (!ready || loading) return <div className="mx-auto max-w-6xl px-5 py-12">Loading…</div>;
  if (!user || !isAdmin) return <div className="mx-auto max-w-md px-5 py-14 text-center"><ShieldCheck className="mx-auto mb-4 size-10 text-muted-foreground" /><PageTitle eyebrow="Super Admin" title="No access" /><Button asChild variant="outline" className="mt-6"><Link to="/account">Your account</Link></Button></div>;
  return <div className="mx-auto max-w-6xl px-5 pt-6 md:px-8 md:pt-12">
    <PageTitle eyebrow="Platform management" title="Super Admin" />
    <nav aria-label="Manage content" className="my-8 flex flex-wrap gap-3 border-y border-border py-5">
      <Button asChild variant="outline"><Link to="/"><FileText className="size-4" /> Posts on Home</Link></Button>
      <Button asChild variant="outline"><Link to="/discover"><Tag className="size-4" /> Offers on Discover</Link></Button>
      <Button asChild variant="outline"><Link to="/experts"><MessageSquare className="size-4" /> Expert advice</Link></Button>
    </nav>
    <Tabs defaultValue="publishers"><TabsList><TabsTrigger value="organizations">Organizations</TabsTrigger><TabsTrigger value="publishers">Publishers & accounts</TabsTrigger></TabsList><TabsContent value="organizations"><Organizations /></TabsContent><TabsContent value="publishers"><PublisherAccessAdmin /></TabsContent></Tabs>
  </div>;
}

function Organizations() {
  const qc = useQueryClient();
  const businesses = useQuery({ queryKey: ["admin", "businesses"], queryFn: async () => {
    const { data, error } = await supabase.from("businesses").select("id,name,kind,status,verified,owner_id,contact_phone,website,application_notes").order("applied_at", { ascending: false }).limit(100);
    if (error) throw error; return data ?? [];
  }});
  const refresh = async () => { await qc.invalidateQueries({ queryKey: ["admin"] }); await qc.invalidateQueries({ queryKey: ["me", "publishing"] }); };
  const review = async (id: string, status: "approved" | "rejected" | "suspended") => {
    const reason = status === "rejected" ? prompt("Reason for rejection") : null;
    if (status === "rejected" && !reason?.trim()) return;
    const { error } = await supabase.rpc("review_business", { _business_id: id, _status: status, _rejection_reason: reason ?? "" });
    if (error) { toast.error(error.message); return; } toast.success(`Organization ${status}`); await refresh();
  };
  return <div className="mt-6">
    <div className="space-y-3">{businesses.isPending && <p>Loading organizations…</p>}{businesses.isError && <p role="alert" className="text-destructive">Could not load organizations.</p>}{(businesses.data ?? []).map((b) => <article key={b.id} className="rounded-lg border border-border bg-card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-bold">{b.name}</h2><span className="text-xs capitalize text-muted-foreground">{b.kind} · {b.status}</span></div>{b.contact_phone && <p className="mt-2 text-sm text-muted-foreground">{b.contact_phone}</p>}{b.website && <p className="break-all text-sm text-muted-foreground">{b.website}</p>}{b.application_notes && <p className="mt-2 text-sm">{b.application_notes}</p>}<div className="mt-4 flex flex-wrap gap-2">{b.status !== "approved" && <Button size="sm" onClick={() => review(b.id, "approved")}>Approve</Button>}{b.status === "pending" && <Button size="sm" variant="outline" onClick={() => review(b.id, "rejected")}>Reject</Button>}{b.status === "approved" && <Button size="sm" variant="outline" onClick={() => review(b.id, "suspended")}>Suspend</Button>}</div></article>)}</div>
  </div>;
}
