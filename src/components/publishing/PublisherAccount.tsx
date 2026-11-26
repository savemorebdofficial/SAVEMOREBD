import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2 } from "lucide-react";
import { MediaPicker } from "@/components/shared/MediaPicker";
import { Media } from "@/components/shared/Media";
import { RoundPhotoPicker } from "@/components/shared/RoundPhotoPicker";

/** Banks add their cards with just a name and an image — no other card details. */
function BankCardsManager({ businessId, bank }: { businessId: string; bank: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const cards = useQuery({ queryKey: ["me", "bank-cards", businessId], queryFn: async () => {
    const { data, error } = await supabase.from("bank_cards").select("id,name,image_url").eq("business_id", businessId).order("sort_order");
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
    <div className="mt-2 grid grid-cols-2 gap-2">{(cards.data ?? []).map((c) => <div key={c.id} className="relative overflow-hidden rounded-xl bg-card shadow-card"><Media src={c.image_url} alt={c.name} className="aspect-[1.6] w-full" /><p className="truncate p-2 text-xs font-bold">{c.name}</p><button type="button" aria-label={`Remove ${c.name}`} onClick={() => remove(c.id)} className="absolute top-1 right-1 rounded-full bg-background/90 p-1"><Trash2 className="size-3.5 text-destructive" /></button></div>)}</div>
    <form onSubmit={add} className="mt-3 grid gap-2">
      <Label htmlFor={`card-${businessId}`}>Card name</Label><Input id={`card-${businessId}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Platinum Visa" />
      <MediaPicker imagesOnly photoContext="card" label="Card image" value={image} type="image" onChange={(v) => setImage(v)} />
      <Button disabled={busy} type="submit">Add card</Button>
    </form>
  </div>;
}

/** Organization profile photo; for banks it is what people tap first to find their cards. */
function OrganizationPhoto({ businessId, name, isBank }: { businessId: string; name: string; isBank: boolean }) {
  const qc = useQueryClient();
  const logo = useQuery({ queryKey: ["me", "org-logo", businessId], queryFn: async () => {
    const { data, error } = await supabase.from("businesses").select("logo_url").eq("id", businessId).maybeSingle();
    if (error) throw error; return data?.logo_url ?? null;
  }});
  const initials = name.split(/[\s-]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  return <div className="mt-2 flex items-center gap-3">
    <RoundPhotoPicker
      value={logo.data}
      alt={`${name} profile photo`}
      label={`Change ${name} profile photo`}
      className="size-14"
      fallback={<span className="flex size-full items-center justify-center bg-header font-display text-sm font-black text-header-foreground">{initials}</span>}
      onChange={async (v) => {
        const { error } = await supabase.from("businesses").update({ logo_url: v }).eq("id", businessId);
        if (error) throw error;
        toast.success("Profile photo updated");
        await Promise.all([qc.invalidateQueries({ queryKey: ["me", "org-logo", businessId] }), qc.invalidateQueries({ queryKey: ["bank_cards"] })]);
      }}
    />
    <p className="text-xs text-muted-foreground">{isBank ? "Your bank's profile photo. People tap it first to see your cards." : "Your profile photo, shown on your posts and offers."}</p>
  </div>;
}

const types = ["bank", "hotel", "resort", "restaurant", "airline", "tour_operator", "other"] as const;
export function PublisherAccount() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [type, setType] = useState<(typeof types)[number]>("hotel");
  const [busy, setBusy] = useState(false);
  const access = useQuery({ queryKey: ["me", "publisher-access", user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return { access: [], organizations: [] };
    const [a, b] = await Promise.all([
      supabase.from("publisher_access").select("publisher_type").eq("user_id", user.id).eq("is_active", true),
      supabase.rpc("get_my_organizations"),
    ]);
    if (a.error) throw a.error; if (b.error) throw b.error;
    return { access: a.data ?? [], organizations: b.data ?? [] };
  }});
  if (!user) return null;
  const allowed = access.data?.access ?? [];
  const availableTypes = types.filter((t) => allowed.some((a) => a.publisher_type === (t === "bank" ? "bank" : "business")));
  const selectedType = availableTypes.includes(type) ? type : availableTypes[0];
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy || !selectedType) return;
    setBusy(true);
    const { error } = await supabase.from("businesses").insert({ name: name.trim(), slug: `business-${crypto.randomUUID()}`, kind: selectedType, org_type: selectedType, owner_id: user.id, contact_phone: phone || null, website: website || null, status: "pending", verified: false });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Application submitted for review"); setName("");
    await qc.invalidateQueries({ queryKey: ["me", "publisher-access"] });
  };
  return <section className="border-t border-border pt-5">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Building2 className="size-5" /> Publisher account</h2>
    {access.isError && <p role="alert" className="mt-3 text-sm text-destructive">Could not load publisher access.</p>}
    {!access.isPending && !allowed.length && <p className="mt-3 text-sm text-muted-foreground">Publisher access is invite-only. If you represent a business or bank and want to publish deals or card offers, email us at <a href="mailto:savemorebdofficial@gmail.com" className="font-semibold text-foreground underline underline-offset-2">savemorebdofficial@gmail.com</a>.</p>}
    {(access.data?.organizations ?? []).map((b) => <div key={b.id} className="mt-3 border-b border-border pb-3"><p className="font-semibold">{b.name}</p><p className="text-xs capitalize text-muted-foreground">{b.status}</p><OrganizationPhoto businessId={b.id} name={b.name} isBank={b.org_type === "bank"} />{b.rejection_reason && <p className="mt-1 text-sm text-destructive">{b.rejection_reason}</p>}{b.status === "approved" && <div className="mt-2 flex gap-3"><Button asChild variant="link" className="px-0"><Link to="/">Posts</Link></Button><Button asChild variant="link" className="px-0"><Link to="/discover">Offers</Link></Button><Button asChild variant="link" className="px-0"><Link to="/p/$slug" params={{ slug: b.slug }}>Public page</Link></Button></div>}{b.status === "approved" && b.org_type === "bank" && <BankCardsManager businessId={b.id} bank={b.name} />}</div>)}
    {allowed.length > 0 && <form onSubmit={submit} className="mt-5 grid gap-3">
      <Label htmlFor="business-name">Organization name</Label><Input id="business-name" required value={name} onChange={(e) => setName(e.target.value)} />
      <Label htmlFor="business-type">Organization type</Label><select id="business-type" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={selectedType ?? ""} onChange={(e) => { const next = types.find((t) => t === e.target.value); if (next) setType(next); }}>{availableTypes.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}</select>
      <Label htmlFor="business-phone">Contact phone</Label><Input id="business-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Label htmlFor="business-site">Website (optional)</Label><Input id="business-site" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} />
      <Button disabled={busy} type="submit"><Send className="size-4" /> Submit for approval</Button>
    </form>}
  </section>;
}
