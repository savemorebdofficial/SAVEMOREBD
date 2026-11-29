import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, FileText, Pencil, Plus, Send, Trash2, ArrowLeft, BadgeCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { getPublisherItems, getPublishingContext } from "@/lib/publishing.functions";
import { canEdit, canPublish, publicContent, type ContentKind } from "@/lib/publishing-rules";
import { supabase } from "@/integrations/supabase/client";
import { bankCardsQuery, postCategories } from "@/lib/api";
import { DeckCard } from "@/components/home/PostDeck";
import { resolveImage } from "@/lib/media";
import { Media } from "@/components/shared/Media";
import { MediaPicker } from "@/components/shared/MediaPicker";
import { LinkText } from "@/components/shared/LinkText";
import { CardPicker } from "@/components/shared/CardPicker";
import { DestinationPicker } from "@/components/publishing/DestinationPicker";

const num = (v: string) => (v.trim() === "" ? null : Number(v));
const taka = (v: string) => (v ? `৳${Number(v).toLocaleString("en-US")}` : "");

const labels = { post: "post", offer: "offer", tip: "advice" };
const empty = {
  id: "", owner: "", title: "", body: "", image: "", category: "Hotels", destination: "",
  saving: "", location: "", price: "", badge: "", tags: "", terms: "", eligibility: "", contact: "", valid: "", card: "", published: false, example: false,
  mediaType: "image", link: "", validFrom: "", original: "", offerPrice: "", discount: "", maxDiscount: "", minSpend: "", address: "", booking: "", nights: "", guests: "",
};
type Form = typeof empty;

export function PublisherStudio({ kind, floating = false }: { kind: ContentKind; floating?: boolean }) {
  const { user } = useAuth();
  const contextFn = useServerFn(getPublishingContext);
  const publishing = useQuery({ queryKey: ["me", "publishing", user?.id], queryFn: () => contextFn(), enabled: !!user });
  const [open, setOpen] = useState(false);
  if (!user) return null;
  if (publishing.isError) return <p role="alert" className="mb-5 text-sm text-destructive">Publisher access could not be checked. <Button variant="link" onClick={() => publishing.refetch()}>Retry</Button></p>;
  if (!publishing.data) return null;
  const available = kind === "tip" ? publishing.data.experts.length > 0 : publishing.data.businesses.length > 0;
  if (!available) return null;
  const floatingLabel = kind === "post" ? "Create and manage posts" : kind === "offer" ? "Create and manage offers" : "Create and manage expert advice";
  return <>
    {floating ? (
      <Button
        variant="publisher"
        size="icon"
        aria-label={floatingLabel}
        title={floatingLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full transition-transform active:scale-95 motion-reduce:transition-none md:right-8 md:bottom-8 [&_svg]:size-7"
      >
        <Plus aria-hidden="true" />
      </Button>
    ) : <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <span className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><BadgeCheck className="size-4 text-brand" /> Publisher workspace</span>
      <Button variant="outline" onClick={() => setOpen(true)}><Plus className="size-4" /> Create & manage {kind === "tip" ? "advice" : `${labels[kind]}s`}</Button>
    </div>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90dvh] max-w-6xl overflow-y-auto p-5 md:p-8">
        <DialogTitle className="font-display text-2xl">Your {kind === "tip" ? "advice" : `${labels[kind]}s`}</DialogTitle>
        <DialogDescription> {kind === "post" ? "Home" : kind === "offer" ? "Discover" : "Experts Advice"} · Publisher workspace</DialogDescription>
        <StudioEditor kind={kind} publishing={publishing.data} />
      </DialogContent>
    </Dialog>
  </>;
}

function StudioEditor({ kind, publishing }: { kind: ContentKind; publishing: Awaited<ReturnType<typeof getPublishingContext>> }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const listFn = useServerFn(getPublisherItems);
  const list = useQuery({ queryKey: ["me", "publisher-items", kind, user?.id], queryFn: () => listFn({ data: { kind } }) });
  const cards = useQuery(bankCardsQuery);
  const owners = kind === "tip" ? publishing.experts : publishing.businesses;
  const [form, setForm] = useState<Form | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const set = (key: keyof Form, value: string) => setForm((old) => old ? { ...old, [key]: value } : old);
  const org = publishing.businesses.find((b) => b.id === form?.owner);
  const publishAllowed = kind === "tip" || publishing.admin || (org ? canPublish(org.role) : false);
  const invalidate = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["me", "publisher-items", kind] }),
      qc.invalidateQueries({ queryKey: [kind === "post" ? "posts" : kind === "offer" ? "offers" : "tips"] }),
      qc.invalidateQueries({ queryKey: ["offer"] }),
      qc.invalidateQueries({ queryKey: ["destinations"] }),
    ]);
  };
  const save = async (published: boolean) => {
    if (!form || busy) return;
    if (!form.owner || !form.body.trim() || (kind !== "tip" && (!form.title.trim() || !form.image.trim()))) {
      toast.error(kind === "tip" ? "Add advice and choose an expert" : "Add a title, text, a photo or video and the publisher"); return;
    }
    if (kind === "post" && !form.saving.trim()) { toast.error("Add the saving label"); return; }
    if (kind === "offer" && [form.location, form.price, form.saving, form.terms, form.eligibility, form.contact].some((v) => !v.trim())) {
      toast.error("Complete the offer price, location, saving, terms, eligibility and contact"); return;
    }
    if (kind === "offer" && (!form.valid || !form.offerPrice.trim())) { toast.error("Add the offer price and the last valid date"); return; }
    if (form.valid && form.validFrom && form.validFrom > form.valid) { toast.error("Start date must be before the end date"); return; }
    if ([form.original, form.offerPrice, form.discount, form.maxDiscount, form.minSpend, form.nights, form.guests].some((v) => v.trim() !== "" && (Number.isNaN(Number(v)) || Number(v) < 0))) { toast.error("Numbers must be zero or more"); return; }
    if (published && !publishAllowed) { toast.error("An owner or manager must publish this draft"); return; }
    setBusy(true);
    try {
      if (kind === "post") {
        const values = { business_id: form.owner, headline: form.title.trim(), body: form.body.trim(), image_url: form.image.trim(), category: form.category, saved_label: form.saving.trim(), destination_id: form.destination || null, media_type: form.mediaType, valid_until: form.valid || null, link_url: form.link.trim() || null, bank_card_id: form.card || null, published, is_example: false };
        const result = form.id ? await supabase.from("posts").update(values).eq("id", form.id).select("id").single() : await supabase.from("posts").insert(values).select("id").single();
        if (result.error) throw result.error;
      } else if (kind === "offer") {
        const values = { business_id: form.owner, title: form.title.trim(), description: form.body.trim(), image_url: form.image.trim(), location: form.location.trim(), price_label: form.price.trim(), saving_label: form.saving.trim(), offer_label: form.badge || null, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean), terms: form.terms.trim(), eligibility: form.eligibility.trim(), contact: form.contact.trim(), valid_until: form.valid || null, destination_id: form.destination || null, bank_card_id: form.card || null, media_type: form.mediaType, valid_from: form.validFrom || null, original_price_bdt: num(form.original), offer_price_bdt: num(form.offerPrice), discount_percent: num(form.discount), max_discount_bdt: num(form.maxDiscount), min_spend_bdt: num(form.minSpend), address: form.address.trim() || null, booking_url: form.booking.trim() || null, nights: num(form.nights), guests: num(form.guests), published, is_example: false };
        const result = form.id ? await supabase.from("offers").update(values).eq("id", form.id).select("id").single() : await supabase.from("offers").insert({ ...values, slug: `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "offer"}-${crypto.randomUUID().slice(0, 8)}` }).select("id").single();
        if (result.error) throw result.error;
      } else {
        const values = { expert_id: form.owner, body: form.body.trim(), published, is_example: false };
        const result = form.id ? await supabase.from("expert_tips").update(values).eq("id", form.id).select("id").single() : await supabase.from("expert_tips").insert(values).select("id").single();
        if (result.error) throw result.error;
      }
      await invalidate();
      toast.success(published ? "Published — visible to everyone" : "Draft saved");
      setForm(null); setPreview(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save. Check your publisher permissions."); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!removeId) return;
    setBusy(true);
    try {
      const table = kind === "post" ? "posts" : kind === "offer" ? "offers" : "expert_tips";
      const { error } = await supabase.from(table).delete().eq("id", removeId).select("id").single();
      if (error) throw error;
      await invalidate(); setRemoveId(null); toast.success("Deleted");
    } catch { toast.error("Could not delete this item"); } finally { setBusy(false); }
  };
  const field = (key: keyof Form, label: string, type = "text", required = true) => <div className="grid gap-2"><Label htmlFor={`pub-${key}`}>{label}</Label><Input id={`pub-${key}`} type={type} required={required} value={String(form?.[key] ?? "")} onChange={(e) => set(key, e.target.value)} /></div>;
  const select = (key: keyof Form, label: string, options: { id: string; name: string }[], optional = false) => <div className="grid gap-2"><Label htmlFor={`pub-${key}`}>{label}</Label><select id={`pub-${key}`} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={String(form?.[key] ?? "")} onChange={(e) => set(key, e.target.value)}>{optional && <option value="">None</option>}{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>;
  const cardField = (label: string) => <div className="grid min-w-0 gap-2"><Label>{label}</Label><div className="min-w-0"><CardPicker cards={cards.data ?? []} selected={new Set(form?.card ? [form.card] : [])} onChange={(next) => set("card", [...next][0] ?? "")} mode="single" label="Choose card" doneLabel="Done" disabled={busy} /></div></div>;
  if (form) return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" disabled={busy} onClick={() => { if (confirm("Discard unsaved changes?")) { setForm(null); setPreview(false); } }}><ArrowLeft className="size-4" /> All {labels[kind]}s</Button>
      <Button variant="outline" onClick={() => setPreview(!preview)}>{preview ? <Pencil className="size-4" /> : <Eye className="size-4" />}{preview ? "Edit" : "Preview"}</Button>
    </div>
    {preview ? <div className="mx-auto w-full max-w-md py-5"><ContentPreview kind={kind} form={form} publishing={publishing} /></div> :
    <form id="publisher-form" onSubmit={(e) => { e.preventDefault(); void save(true); }} className="grid gap-5 py-4 md:grid-cols-2">
      {publishing.admin && owners.length > 1 && select("owner", kind === "tip" ? "Expert" : "Publisher", owners)}
      {kind !== "tip" && field("title", "Title")}
      <div className="grid gap-2 md:col-span-2"><Label htmlFor="pub-body">{kind === "tip" ? "Advice" : "Description"}</Label><Textarea id="pub-body" required rows={5} value={form.body} onChange={(e) => set("body", e.target.value)} /></div>
      {kind !== "tip" && <>
        <div className="md:col-span-2"><MediaPicker photoContext={kind === "post" ? "post" : "offer"} value={form.image} type={form.mediaType} onChange={(v, t) => setForm((o) => o ? { ...o, image: v, mediaType: t } : o)} /></div>
        {field("saving", "Saving label (e.g. Save ৳4,000)")}
        <DestinationPicker businessId={form.owner} value={form.destination} onChange={(id) => set("destination", id)} disabled={busy} />
      </>}
      {kind === "post" && <>{field("valid", "Show until (end date)", "date", false)}{field("link", "Link (optional)", "url", false)}{cardField("Promote a bank card (optional)")}</>}
      {kind === "post" && select("category", "Category", postCategories.filter((c) => c !== "All posts").map((c) => ({ id: c, name: c })))}
      {kind === "offer" && <>
        <h3 className="font-display text-lg font-bold md:col-span-2">Prices & numbers (৳)</h3>
        {field("original", "Regular price ৳", "number", false)}{field("offerPrice", "Offer price ৳", "number")}
        {field("discount", "Discount %", "number", false)}{field("maxDiscount", "Maximum discount ৳", "number", false)}
        {field("minSpend", "Minimum spend ৳", "number", false)}{field("price", "Price shown on card (e.g. ৳8,500 / night)")}
        {field("nights", "Nights included", "number", false)}{field("guests", "Guests per booking", "number", false)}
        <h3 className="font-display text-lg font-bold md:col-span-2">Dates & place</h3>
        {field("validFrom", "Valid from", "date", false)}{field("valid", "Valid until", "date")}
        {field("location", "Area / city")}{field("address", "Full address", "text", false)}
        {field("booking", "Booking link", "url", false)}{field("badge", "Offer badge", "text", false)}
        {field("tags", "Tags, comma separated", "text", false)}
        {cardField("Eligible card")}
        <div className="grid gap-2 md:col-span-2"><Label htmlFor="pub-terms">Terms & conditions</Label><Textarea id="pub-terms" required value={form.terms} onChange={(e) => set("terms", e.target.value)} /></div>
        {field("eligibility", "Who can use it")}{field("contact", "Contact")}
      </>}
    </form>}
    <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-border bg-background py-4">
      {!form.published && <Button variant="outline" disabled={busy} onClick={() => save(false)}><FileText className="size-4" />Save draft</Button>}
      {form.published && <Button variant="outline" disabled={busy || !publishAllowed} onClick={() => save(false)}>Unpublish</Button>}
      <Button disabled={busy || !publishAllowed} onClick={() => save(true)}><Send className="size-4" />{busy ? "Saving…" : form.published ? "Save changes" : "Publish"}</Button>
    </div>
    {!publishAllowed && <p className="text-sm text-muted-foreground">An owner or manager can publish your saved draft.</p>}
  </>;
  const rows: Form[] = kind === "post" ? (list.data?.posts ?? []).map((p) => ({ ...empty, id: p.id, owner: p.business_id, title: p.headline, body: p.body, image: p.image_url, saving: p.saved_label, category: p.category, destination: p.destination_id ?? "", mediaType: p.media_type, valid: p.valid_until ?? "", link: p.link_url ?? "", card: p.bank_card_id ?? "", published: p.published, example: p.is_example })) : kind === "offer" ? (list.data?.offers ?? []).map((o) => ({ ...empty, id: o.id, owner: o.business_id ?? "", title: o.title, body: o.description, image: o.image_url, saving: o.saving_label, location: o.location, price: o.price_label, badge: o.offer_label ?? "", tags: o.tags.join(", "), terms: o.terms, eligibility: o.eligibility, contact: o.contact, valid: o.valid_until ?? "", destination: o.destination_id ?? "", card: o.bank_card_id ?? "", mediaType: o.media_type, validFrom: o.valid_from ?? "", original: o.original_price_bdt?.toString() ?? "", offerPrice: o.offer_price_bdt?.toString() ?? "", discount: o.discount_percent?.toString() ?? "", maxDiscount: o.max_discount_bdt?.toString() ?? "", minSpend: o.min_spend_bdt?.toString() ?? "", address: o.address ?? "", booking: o.booking_url ?? "", nights: o.nights?.toString() ?? "", guests: o.guests?.toString() ?? "", published: o.published, example: o.is_example })) : (list.data?.tips ?? []).map((t) => ({ ...empty, id: t.id, owner: t.expert_id, body: t.body, title: t.body, published: t.published, example: t.is_example }));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 py-3"><p className="text-sm text-muted-foreground">{rows.filter((r) => publicContent(kind, r.published, true, r.example)).length} published · {rows.filter((r) => !r.published).length} drafts</p><Button onClick={() => setForm({ ...empty, owner: owners[0]?.id ?? "" })}><Plus className="size-4" /> New {labels[kind]}</Button></div>
    {list.isPending && <p className="py-10 text-muted-foreground">Loading your content…</p>}
    {list.isError && <p role="alert" className="text-destructive">Could not load content. <Button variant="link" onClick={() => list.refetch()}>Retry</Button></p>}
    {!list.isPending && !list.isError && !rows.length && <div className="py-12 text-center"><FileText className="mx-auto mb-3 size-8 text-muted-foreground" /><p className="font-display text-xl font-bold">Your next story starts here</p></div>}
    <div className="grid gap-3">
      {rows.map((r) => {
        const role = publishing.businesses.find((b) => b.id === r.owner)?.role;
        const editable = kind === "tip" || publishing.admin || (role ? canEdit(role, r.published) : false);
        const deletable = kind === "tip" || publishing.admin || (role ? canPublish(role) : false);
        return <article key={r.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
          {r.image && <Media src={r.image} type={r.mediaType} alt="" className="size-16 shrink-0 rounded-md" />}
          <div className="min-w-0 flex-1"><p className="line-clamp-2 font-semibold">{r.title}</p><p className="mt-1 text-xs text-muted-foreground">{owners.find((o) => o.id === r.owner)?.name} · <span className={r.published ? "text-brand" : "text-muted-foreground"}>{r.example ? "Starter example" : r.published ? "Published" : "Draft"}</span></p></div>
          <Button size="icon" variant="ghost" aria-label={`Preview ${r.title}`} onClick={() => { setForm(r); setPreview(true); }}><Eye className="size-4" /></Button>
          {editable && <Button size="icon" variant="outline" aria-label={`Edit ${r.title}`} onClick={() => { setForm(r); setPreview(false); }}><Pencil className="size-4" /></Button>}
          {deletable && <Button size="icon" variant="ghost" aria-label={`Delete ${r.title}`} onClick={() => setRemoveId(r.id)}><Trash2 className="size-4 text-destructive" /></Button>}
        </article>;
      })}
    </div>
    {removeId && <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p>Delete this {labels[kind]} permanently?</p><div className="flex gap-2"><Button variant="outline" onClick={() => setRemoveId(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={remove}>Delete</Button></div></div>}
    <Button asChild variant="link" className="justify-start"><Link to="/account">Publisher account</Link></Button>
  </>;
}

function ContentPreview({ kind, form, publishing }: { kind: ContentKind; form: Form; publishing: Awaited<ReturnType<typeof getPublishingContext>> }) {
  const business = publishing.businesses.find((b) => b.id === form.owner);
  const expert = publishing.experts.find((e) => e.id === form.owner);
  const cards = useQuery(bankCardsQuery);
  const card = cards.data?.find((c) => c.id === form.card);
  if (kind === "post" && !business) return <p className="text-muted-foreground">Choose a publisher to preview this post.</p>;
  if (kind === "post") return <><h2 className="mb-5 break-words font-display text-3xl font-black uppercase">{form.title}</h2><DeckCard preview post={{ id: form.id || "preview", headline: form.title, body: form.body, category: form.category, image_url: form.image, media_type: form.mediaType, valid_until: form.valid || null, link_url: form.link || null, bank_card: card ? { id: card.id, bank: card.bank, name: card.name, image_url: card.image_url } : null, saved_label: form.saving, posted_at: new Date().toISOString(), destination_id: form.destination || null, business: { id: business?.id ?? "", slug: "", name: business?.name ?? "", kind: business?.kind ?? "", logo_url: business?.logo_url ?? null, verified: business?.verified ?? false } }} likeCounts={{}} isLiked={() => false} onLike={() => {}} /></>;
  if (kind === "tip") return <article className="rounded-3xl border border-outline-strong bg-card p-5"><p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{form.body}</p><div className="mt-8 flex items-center justify-end gap-3"><div className="text-right"><p className="font-display uppercase">{expert?.name}</p><p className="text-xs text-muted-foreground">{expert?.role}</p></div>{expert?.avatar_url && <img src={resolveImage(expert.avatar_url)} alt="" className="size-10 rounded-full object-cover" />}</div></article>;
  return <><article className="relative aspect-[5/6] overflow-hidden rounded-3xl bg-placeholder shadow-card">{form.image && <Media src={form.image} type={form.mediaType} alt={form.title} className="absolute inset-0 size-full" />}<div className="absolute inset-0 card-shade" />{form.badge && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">{form.badge}</span>}<div className="absolute inset-x-0 bottom-0 p-5 text-header-foreground"><p className="text-sm font-bold text-accent">{form.saving}</p><h2 className="break-words font-display text-2xl font-bold">{form.title}</h2><p className="mt-2 text-sm">{form.location} · {form.price}</p></div></article><div className="space-y-4 py-5 text-sm"><dl className="grid grid-cols-2 gap-2">{[["Regular price", taka(form.original)], ["Offer price", taka(form.offerPrice)], ["Discount", form.discount && `${form.discount}%`], ["Max discount", taka(form.maxDiscount)], ["Minimum spend", taka(form.minSpend)], ["Nights", form.nights], ["Guests", form.guests], ["Valid", `${form.validFrom || "Now"} → ${form.valid}`]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="rounded-lg border border-border p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl><p className="whitespace-pre-wrap break-words"><LinkText text={form.body} /></p><h3 className="font-bold">Terms & conditions</h3><p className="whitespace-pre-wrap break-words text-muted-foreground">{form.terms}</p><p><strong>Eligibility:</strong> {form.eligibility}</p><p><strong>Contact:</strong> {form.contact}</p>{form.valid && <p><strong>Valid until:</strong> {form.valid}</p>}</div></>;
}
