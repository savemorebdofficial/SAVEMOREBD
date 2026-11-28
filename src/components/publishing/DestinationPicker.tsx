import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addPublisherDestination, getPublisherDestinations } from "@/lib/destinations.functions";
import { normalizeDestination } from "@/lib/destination-input";

export function DestinationPicker({ businessId, value, onChange, disabled = false }: {
  businessId: string; value: string; onChange: (id: string) => void; disabled?: boolean;
}) {
  const qc = useQueryClient();
  const read = useServerFn(getPublisherDestinations);
  const add = useServerFn(addPublisherDestination);
  const queryKey = ["me", "publisher-destinations", businessId];
  const places = useQuery({ queryKey, queryFn: () => read({ data: { businessId } }), enabled: !!businessId });
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("Bangladesh");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy || disabled || !businessId) return;
    try {
      const normalized = normalizeDestination({ name, country });
      setBusy(true);
      const destination = await add({ data: { businessId, name: normalized.name, country: normalized.country } });
      qc.setQueryData<typeof places.data>(queryKey, (old) =>
        [...(old ?? []).filter((place) => place.id !== destination.id), destination]
          .sort((a, b) => a.name.localeCompare(b.name)));
      onChange(destination.id);
      setName(""); setAdding(false);
      toast.success("Destination selected");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add destination.");
    } finally { setBusy(false); }
  };

  return <div className="grid min-w-0 gap-2">
    <Label htmlFor="pub-destination">Destination</Label>
    <select id="pub-destination" value={value} onChange={(e) => onChange(e.target.value)}
      disabled={disabled || busy || places.isPending}
      className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm">
      <option value="">None</option>
      {(places.data ?? []).map((place) => <option key={place.id} value={place.id}>{place.name} · {place.country}</option>)}
    </select>
    {places.isError && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
      Could not load destinations.<Button type="button" variant="link" onClick={() => places.refetch()}>Retry</Button>
    </div>}
    {!adding ? <Button type="button" variant="ghost" disabled={disabled || !businessId} className="justify-self-start" onClick={() => setAdding(true)}>
      <Plus className="size-4" /> Add a destination
    </Button> : <div className="grid gap-3 border-l-2 border-border pl-3">
      <div className="grid gap-2"><Label htmlFor="pub-new-destination">New destination name</Label>
        <Input id="pub-new-destination" autoFocus value={name} maxLength={100} disabled={disabled || busy}
          placeholder="e.g. Bandarban" onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
      </div>
      <div className="grid gap-2"><Label htmlFor="pub-destination-country">Country</Label>
        <Input id="pub-destination-country" value={country} maxLength={100} disabled={disabled || busy}
          onChange={(e) => setCountry(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={disabled || busy || !name.trim() || !country.trim()} onClick={() => void save()}>
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy ? "Adding…" : "Add & select"}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => setAdding(false)}>Cancel</Button>
      </div>
    </div>}
  </div>;
}