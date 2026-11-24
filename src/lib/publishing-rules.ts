export type ContentKind = "post" | "offer" | "tip";
export type PublishingRole = "owner" | "manager" | "editor";

export function canPublish(role: PublishingRole) {
  return role === "owner" || role === "manager";
}

export function canEdit(role: PublishingRole, published: boolean) {
  return canPublish(role) || !published;
}

export function publicContent(kind: ContentKind, published: boolean, approved: boolean, example = false) {
  return published && !example && (kind === "tip" || approved);
}