import discoverHero from "@/assets/discover-hero.jpg";
import postSajek from "@/assets/post-sajek.jpg";
import postBangkok from "@/assets/post-bangkok.jpg";
import postMaldives from "@/assets/post-maldives.jpg";
import dealSylhet from "@/assets/deal-sylhet.jpg";
import dealKathmandu from "@/assets/deal-kathmandu.jpg";
import dealBali from "@/assets/deal-bali.jpg";
import avatarRafi from "@/assets/avatar-rafi.jpg";
import avatarNusrat from "@/assets/avatar-nusrat.jpg";
import avatarTania from "@/assets/avatar-tania.jpg";
import avatarArif from "@/assets/avatar-arif.jpg";

const bundled: Record<string, string> = {
  "discover-hero": discoverHero,
  "post-sajek": postSajek,
  "post-bangkok": postBangkok,
  "post-maldives": postMaldives,
  "deal-sylhet": dealSylhet,
  "deal-kathmandu": dealKathmandu,
  "deal-bali": dealBali,
  "avatar-rafi": avatarRafi,
  "avatar-nusrat": avatarNusrat,
  "avatar-tania": avatarTania,
  "avatar-arif": avatarArif,
};

/** Image fields hold either a full URL (uploaded by a portal) or `asset:<name>` for bundled starter photos. */
export function resolveImage(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (value.startsWith("asset:")) return bundled[value.slice(6)];
  return value;
}

/** Uploaded gallery files are stored as `media:<path>` in the private media bucket and shown via signed links. */
export const isUploaded = (value: string | null | undefined) => !!value && value.startsWith("media:");
