import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaPicker } from "@/components/shared/MediaPicker";
import { Media } from "@/components/shared/Media";

/** Banks add their cards with just a name and an image — no other card details. */
function BankCardsManager({ businessId, bank }: { businessId: string; bank: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const cards = useQuery({ queryKey: ["me", "bank-cards", businessId], queryFn: async () => {
    const { data, error } = await supabase.from("bank_cards").select("id,name,image_url").eq("business_id", businessId).eq("is_active", true).order("sort_order").limit(100);
    if (error) throw error; return data;
  }});
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["me", "bank-cards", businessId] }), qc.invalidateQueries({ queryKey: ["bank_cards"] })]);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !image) { toast.error("Add the card name and image"); return; }
    setBusy(true);
    const { error } = await supabase.from("bank_cards").insert({ business_id: businessId, bank, name: name.trim(), image_url: image, slug: `card-${crypto.randomUUID().slice(0, 8)}`, is_active: true });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setName(""); setImage(""); toast.success("Card added"); await refresh();
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("bank_cards").update({ is_active: false }).eq("id", id);
    if (error) toast.error(error.message); else await refresh();
  };
  return <div className="mt-3 rounded-2xl border border-border p-3">
    <p className="font-semibold">Your cards</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{(cards.data ?? []).map((c) => <div key={c.id} className="relative overflow-hidden rounded-xl bg-card shadow-card"><Media src={c.image_url} alt={c.name} className="aspect-[1.6] w-full" /><p className="truncate p-2 text-xs font-bold">{c.name}</p><Button type="button" size="icon" variant="secondary" aria-label={`Remove ${c.name}`} onClick={() => remove(c.id)} className="absolute top-1 right-1 size-7 rounded-full"><Trash2 className="size-3.5 text-destructive" /></Button></div>)}</div>
    <form onSubmit={add} className="mt-3 grid gap-2">
      <Label htmlFor={`card-${businessId}`}>Card name</Label><Input id={`card-${businessId}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Platinum Visa" />
      <MediaPicker imagesOnly photoContext="card" label="Card image" value={image} type="image" onChange={(v) => setImage(v)} />
      <Button disabled={busy} type="submit">Add card</Button>
    </form>
  </div>;
}

export function PublisherAccount() {
  const { user } = useAuth();
  const organizations = useQuery({ queryKey: ["me", "publisher-access", user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.rpc("get_my_organizations");
    if (error) throw error;
    return data ?? [];
  }});
  if (!user) return null;
  return <section className="border-t border-border pt-5">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Building2 className="size-5" /> Publisher account</h2>
    {organizations.isError && <p role="alert" className="mt-3 text-sm text-destructive">Could not load publisher access.</p>}
    {!organizations.isPending && !organizations.isError && !organizations.data?.length && <p className="mt-3 text-sm text-muted-foreground">Publisher access is invite-only. Contact <a href="mailto:savemorebdofficial@gmail.com" className="font-semibold text-foreground underline underline-offset-2">savemorebdofficial@gmail.com</a>.</p>}
    {(organizations.data ?? []).map((b) => <div key={b.id} className="mt-3 border-b border-border pb-3">
      <p className="font-semibold">{b.name}</p><p className="text-xs capitalize text-muted-foreground">{b.status === "approved" ? "Publisher access active" : b.status}</p>
      {b.rejection_reason && <p className="mt-1 text-sm text-destructive">{b.rejection_reason}</p>}
      {b.status === "approved" && <div className="mt-2 flex flex-wrap gap-3"><Button asChild variant="link" className="px-0"><Link to="/">Posts</Link></Button><Button asChild variant="link" className="px-0"><Link to="/discover">Offers</Link></Button><Button asChild variant="link" className="px-0"><Link to="/p/$slug" params={{ slug: b.slug }}>Public page</Link></Button></div>}
      {b.status === "approved" && b.org_type === "bank" && <BankCardsManager businessId={b.id} bank={b.name} />}
    </div>)}
  </section>;
}
