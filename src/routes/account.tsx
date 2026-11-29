import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, LogOut, MapPin, Pencil, ShieldCheck, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageTitle } from "@/components/layout/PageTitle";
import { UserIcon } from "@/components/icons/NavIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useMyInteractions } from "@/hooks/use-interactions";
import { useMyCards } from "@/hooks/use-my-cards";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { bankCardsQuery, offersQuery, postsQuery, tipsQuery } from "@/lib/api";
import { resolveImage } from "@/lib/media";
import { PublisherAccount } from "@/components/publishing/PublisherAccount";
import { Media } from "@/components/shared/Media";
import { RoundPhotoPicker } from "@/components/shared/RoundPhotoPicker";
import { CardPicker } from "@/components/shared/CardPicker";
import { selectedWalletCards } from "@/lib/account-identity";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your Account — Save More" },
      { name: "description", content: "Your profile, the bank cards you carry and every offer, post and tip you've saved." },
      { property: "og:title", content: "Your Account — Save More" },
      { property: "og:description", content: "Your profile, cards and saved offers in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="mx-auto max-w-6xl px-5 pt-10"><Skeleton className="h-40 rounded-3xl" /></div>;
  if (!user) return <GuestAccount />;
  return <SignedInAccount userId={user.id} email={user.email ?? ""} />;
}

function GuestAccount() {
  return (
    <div className="mx-auto max-w-md px-5 pt-5 md:pt-14">
      <PageTitle eyebrow="Your Account" title="Join for free" />
      <div className="mt-8 rounded-3xl bg-header p-6 text-header-foreground shadow-card">
        <UserIcon className="size-10 text-accent" />
        <p className="mt-4 font-display text-xl font-bold">Save offers and add your cards</p>
        <ul className="mt-3 space-y-2 text-sm text-header-muted">
          <li>• Keep the deals you like in one place</li>
          <li>• Add the bank cards you carry and see matching offers first</li>
          <li>• Like and report posts</li>
        </ul>
        <Button asChild className="mt-6 h-11 w-full rounded-full bg-accent text-accent-foreground hover:bg-accent/90">
          <Link to="/auth">Sign in or create account</Link>
        </Button>
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" /> We never ask for card numbers, PINs or CVVs.
      </p>
    </div>
  );
}

function SignedInAccount({ userId, email }: { userId: string; email: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const profile = useQuery({
    queryKey: ["me", "profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("display_name, city, avatar_url").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [editing, setEditing] = useState(false);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const name = profile.data?.display_name || email.split("@")[0];

  return (
    <div className="mx-auto max-w-6xl px-5 pt-5 md:px-8 md:pt-14">
      <PageTitle eyebrow="Welcome back" title="Your Account" />
      <div className="mt-6 grid gap-6 md:mt-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10">
        <div className="min-w-0 space-y-6">
          <section className="rounded-3xl bg-header p-5 text-header-foreground shadow-card">
            {editing ? (
              <ProfileForm userId={userId} initial={profile.data ? { display_name: profile.data.display_name, city: profile.data.city } : null} onDone={() => setEditing(false)} />
            ) : (
              <div className="flex items-center gap-4">
                <RoundPhotoPicker
                  value={profile.data?.avatar_url}
                  alt={`${name}'s profile photo`}
                  label="Change profile photo"
                  fallback={<span className="flex size-full items-center justify-center bg-header-foreground/10"><UserIcon className="size-9 text-accent" /></span>}
                  onChange={async (v) => {
                    const { error } = await supabase.from("profiles").update({ avatar_url: v }).eq("id", userId);
                    if (error) throw error;
                    toast("Profile photo updated");
                    await qc.invalidateQueries();
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl font-bold">{name}</p>
                  <p className="truncate text-xs text-header-muted">{email}</p>
                  {profile.data?.city && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-header-muted"><MapPin className="size-3" /> {profile.data.city}</p>
                  )}
                </div>
                <button type="button" aria-label="Edit profile" onClick={() => setEditing(true)} className="rounded-full p-2 hover:bg-header-foreground/10">
                  <Pencil className="size-4" />
                </button>
              </div>
            )}
          </section>
          <AdminLink />
          <PublisherAccount />
          <MyCards />
          <Button variant="outline" onClick={signOut} className="h-11 w-full rounded-full">
            <LogOut /> Sign out
          </Button>
        </div>
        <SavedList />
      </div>
    </div>
  );
}

function ProfileForm({ userId, initial, onDone }: { userId: string; initial: { display_name: string | null; city: string | null } | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial?.display_name ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ display_name: name.trim() || null, city: city.trim() || null }).eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => { toast("Profile updated"); qc.invalidateQueries(); onDone(); },
    onError: () => toast.error("Couldn't save your profile"),
  });
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }} className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="pname" className="text-header-muted">Name</Label>
        <Input id="pname" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className="rounded-full bg-card text-foreground" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pcity" className="text-header-muted">City</Label>
        <Input id="pcity" value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Dhaka" className="rounded-full bg-card text-foreground" />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending} className="flex-1 rounded-full bg-accent text-accent-foreground hover:bg-accent/90">Save</Button>
        <Button type="button" variant="ghost" onClick={onDone} className="rounded-full text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground">Cancel</Button>
      </div>
    </form>
  );
}

function MyCards() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const cards = useQuery(bankCardsQuery);
  const mine = useMyCards();
  const wallet = useQuery({
    queryKey: ["me", "wallet", user?.id], enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("user_cards").select("bank_card:bank_cards(id,name,bank,image_url)").eq("user_id", user.id).order("created_at").limit(100);
      if (error) throw error;
      return (data ?? []).flatMap((row) => row.bank_card ? [row.bank_card] : []);
    },
  });
  const displayed = selectedWalletCards([...new Map([...(wallet.data ?? []), ...(cards.data ?? [])].map((card) => [card.id, card])).values()], mine);
  const toggle = useMutation({
    mutationFn: async (id: string) => {
      if (!user) return;
      const q = mine.has(id)
        ? supabase.from("user_cards").delete().match({ user_id: user.id, bank_card_id: id })
        : supabase.from("user_cards").insert({ user_id: user.id, bank_card_id: id });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["me", "cards"] }), qc.invalidateQueries({ queryKey: ["me", "wallet"] })]); },
    onError: () => toast.error("Couldn't update your cards"),
  });
  return (
    <section aria-labelledby="cards-heading" className="rounded-3xl border border-outline-strong bg-card p-5">
      <h2 id="cards-heading" className="flex items-center gap-2 font-display text-lg font-bold"><CreditCard className="size-5" /> My Cards</h2>
      <p className="mt-1 text-xs text-muted-foreground">We only store the card type — never numbers or PINs.</p>
      {displayed.length > 0 && <ul aria-label="Your saved cards" className="mt-4 grid grid-cols-2 gap-3">
        {displayed.map((card) => <li key={card.id} className="relative min-w-0">
          {card.image_url ? <Media src={card.image_url} alt={`${card.bank} ${card.name}`} className="aspect-[1.6] w-full rounded-md object-contain" /> : <div className="flex aspect-[1.6] items-center justify-center rounded-md bg-muted"><CreditCard className="size-8 text-muted-foreground" /></div>}
          <p className="mt-2 break-words text-sm font-semibold">{card.name}</p><p className="break-words text-xs text-muted-foreground">{card.bank}</p>
          <Button size="icon" variant="secondary" disabled={toggle.isPending} aria-label={`Remove ${card.name} from My Cards`} title={`Remove ${card.name}`} className="absolute right-1 top-1 size-7 rounded-full" onClick={() => toggle.mutate(card.id)}><X className="size-4" /></Button>
        </li>)}
      </ul>}
      {wallet.isError && <p role="alert" className="mt-3 text-sm text-destructive">Could not load your cards.</p>}
      <div className="mt-4">
        <CardPicker
          cards={cards.data ?? []}
          selected={mine}
          onChange={(next) => {
            const changed = [...new Set([...mine, ...next])].filter((id) => mine.has(id) !== next.has(id));
            void (async () => {
              for (const id of changed) await toggle.mutateAsync(id);
            })().catch(() => {});
          }}
          label={mine.size ? "Add more cards" : "Add cards"}
          showCount={false}
          doneLabel="Done"
          disabled={toggle.isPending}
        />
      </div>
    </section>
  );
}

function SavedList() {
  const { savedRows } = useMyInteractions();
  const offers = useQuery(offersQuery);
  const posts = useQuery(postsQuery);
  const tips = useQuery(tipsQuery);

  const items = savedRows
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((r) => {
      if (r.item_type === "offer") {
        const o = offers.data?.find((x) => x.id === r.item_id);
        return o && { key: r.item_id, kind: "Offer", title: o.title, sub: `${o.location} · ${o.saving_label}`, image: o.image_url, slug: o.slug };
      }
      if (r.item_type === "post") {
        const p = posts.data?.find((x) => x.id === r.item_id);
        return p && { key: r.item_id, kind: "Post", title: p.headline, sub: p.business?.name ?? "", image: p.image_url, slug: null };
      }
      const t = tips.data?.find((x) => x.id === r.item_id);
      return t && { key: r.item_id, kind: "Advice", title: t.body, sub: t.expert?.name ?? "", image: null, slug: null };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  return (
    <section aria-labelledby="saved-heading" className="min-w-0">
      <div className="flex items-end justify-between">
        <h2 id="saved-heading" className="font-display text-2xl font-black uppercase">Saved</h2>
        <span className="text-sm text-muted-foreground">{items.length} saved</span>
      </div>
      {items.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-secondary px-6 py-12 text-center">
          <p className="font-display text-lg font-bold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Tap the ⋮ menu on any offer, post or tip and choose Save.</p>
          <Button asChild variant="outline" className="mt-5 rounded-full"><Link to="/discover">Browse offers</Link></Button>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((it) => {
            const inner = (
              <>
                {it.image && <img src={resolveImage(it.image)} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />}
                <div className="p-4">
                  <p className="text-[0.65rem] font-bold tracking-wider text-muted-foreground uppercase">{it.kind} · {it.sub}</p>
                  <p className="mt-1 line-clamp-3 font-display text-base leading-snug font-bold">{it.title}</p>
                </div>
              </>
            );
            return (
              <li key={it.key} className="overflow-hidden rounded-3xl bg-card shadow-card">
                {it.slug ? <Link to="/offers/$slug" params={{ slug: it.slug }} className="block">{inner}</Link> : inner}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function AdminLink() {
  const { isAdmin } = useIsAdmin();
  if (!isAdmin) return null;
  return (
    <Button asChild className="h-11 w-full rounded-full bg-accent text-accent-foreground hover:bg-accent/90">
      <Link to="/admin"><ShieldCheck /> Super Admin — manage posts & offers</Link>
    </Button>
  );
}
