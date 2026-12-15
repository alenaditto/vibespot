import type { WishlistItem } from "./types";

export interface WishlistViewItem {
  id: string;
  title: string;
  taken: boolean;
  mine: boolean;
}

/**
 * Birthday privacy.
 * Host view strips both who reserved a gift and whether it is taken.
 * Guest view may show that a gift is taken, never the other person's name.
 */
export function projectWishlist(
  items: WishlistItem[],
  view: "guest" | "host",
  viewerId: string,
): WishlistViewItem[] {
  if (view === "host") {
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      taken: false,
      mine: false,
    }));
  }
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    taken: Boolean(item.reservedBy),
    mine: item.reservedBy === viewerId,
  }));
}
