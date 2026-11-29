import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { UserPlus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { existingPublisher, normalizeAccountEmail } from "@/lib/account-identity";

export function PublisherAccessAdmin() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [type, setType] = useState<"bank" | "business">("business");
  const [busy, setBusy] = useState(false);
  const [expertUser, setExpertUser] = useState("");
  const access = useQuery({ queryKey: ["admin", "publisher-access"], queryFn: async () => {
    const { data, error } = await supabase.from("publisher_access").select("id,email,publisher_type,is_active,user_id").order("created_at", { ascending: false }).limit(100);
    if (error) throw error; return data ?? [];
  }});
  const users = useQuery({ queryKey: ["admin", "users"], queryFn: async () => {
    const { data, error } = await supabase.rpc("admin_list_users");
    if (error) throw error; return data ?? [];
  }});
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["admin"] }), qc.invalidateQueries({ queryKey: ["me", "publishing"] })]);
  const add = async (e: FormEvent) => {
    e.preventDefault(); if (busy || !user) return; setBusy(true);
    const normalized = normalizeAccountEmail(email);
    const { data: current, error: lookupError } = await supabase.from("publisher_access").select("id,email,publisher_type,is_active").ilike("email", normalized).limit(1);
    if (lookupError) { setBusy(false); toast.error(lookupError.message); return; }
    const existing = existingPublisher(current ?? [], normalized);
    if (existing) { setBusy(false); toast.info("This email already has a publisher account. Use Restore if access was revoked."); return; }
    const { error } = await supabase.from("publisher_access").insert({ email: normalized, publisher_type: type, invited_by: user.id, is_active: true });
    setBusy(false); if (error) { toast.error(error.message); return; }
    toast.success("Publisher access granted — ready after account verification"); setEmail(""); await refresh();
  };
  const addExpert = async (e: FormEvent) => {
    e.preventDefault(); if (busy || !expertUser) return; setBusy(true);
    const { error } = await supabase.rpc("admin_set_user_role", { _user_id: expertUser, _role: "expert", _enabled: true });
    setBusy(false); if (error) { toast.error(error.message); return; }
    toast.success("Expert authorized"); setExpertUser(""); await refresh();
  };
  return <div className="mt-6 space-y-10">
    <div className="grid gap-8 md:grid-cols-2">
      <form onSubmit={add} className="grid content-start gap-3"><h2 className="flex items-center gap-2 font-display text-xl font-bold"><UserPlus className="size-5" /> Authorize publisher</h2><Label htmlFor="invite-email">Email</Label><Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><Label htmlFor="invite-type">Publisher type</Label><select id="invite-type" className="h-10 rounded-md border border-input bg-background px-3" value={type} onChange={(e) => setType(e.target.value === "bank" ? "bank" : "business")}><option value="business">Business</option><option value="bank">Bank</option></select><Button disabled={busy} type="submit">Authorize publisher</Button></form>
      <div className="space-y-3">{access.isError && <p role="alert" className="text-destructive">Could not load publishers.</p>}{(access.data ?? []).map((a) => <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"><div className="min-w-0"><p className="break-all font-semibold">{a.email}</p><p className="text-xs capitalize text-muted-foreground">{a.publisher_type} · {a.is_active ? "Active" : "Revoked"} · {a.user_id ? "Account verified" : "Awaiting signup"}</p></div><Button size="sm" variant="outline" onClick={async () => { const { error } = await supabase.from("publisher_access").update({ is_active: !a.is_active }).eq("id", a.id); if (error) toast.error(error.message); else await refresh(); }}>{a.is_active ? "Revoke" : "Restore"}</Button></div>)}</div>
    </div>
    <form onSubmit={addExpert} className="grid max-w-xl gap-3 border-t border-border pt-6"><h2 className="font-display text-xl font-bold">Authorize expert</h2><Label htmlFor="expert-user">Verified account</Label><select id="expert-user" required className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={expertUser} onChange={(e) => setExpertUser(e.target.value)}><option value="">Choose an account</option>{(users.data ?? []).filter((u) => u.email_verified).map((u) => <option key={u.user_id} value={u.user_id} disabled={u.roles.includes("expert")}>{u.display_name || u.email} · {u.email}{u.roles.includes("expert") ? " · Expert access active" : ""}</option>)}</select><Button disabled={busy} type="submit">Authorize expert</Button></form>
    <section className="border-t border-border pt-6"><h2 className="flex items-center gap-2 font-display text-xl font-bold"><ShieldCheck className="size-5" /> Accounts</h2>{users.isError && <p role="alert" className="mt-3 text-destructive">Could not load accounts.</p>}<div className="mt-4 divide-y divide-border">{(users.data ?? []).map((u) => <div key={u.user_id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="break-all font-semibold">{u.email}</p><p className="text-xs text-muted-foreground">{u.email_verified ? "Verified" : "Unverified"} · {u.roles.join(", ") || "User"}</p></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!u.email_verified} onClick={async () => { const { error } = await supabase.rpc("admin_set_user_role", { _user_id: u.user_id, _role: "expert", _enabled: !u.roles.includes("expert") }); if (error) toast.error(error.message); else await refresh(); }}>{u.roles.includes("expert") ? "Remove expert access" : "Grant expert access"}</Button><Button size="sm" variant="outline" disabled={!u.email_verified || u.user_id === user?.id} onClick={async () => { if (!confirm(`Change super admin access for ${u.email}?`)) return; const { error } = await supabase.rpc("admin_set_user_role", { _user_id: u.user_id, _role: "admin", _enabled: !u.roles.includes("admin") }); if (error) toast.error(error.message); else { toast.success("Access updated"); await refresh(); } }}>{u.roles.includes("admin") ? "Remove admin" : "Make admin"}</Button></div></div>)}</div></section>
  </div>;
}
