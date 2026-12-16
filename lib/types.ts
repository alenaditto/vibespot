export const ME = "alena";

export type TabId = "home" | "communities" | "events" | "chats" | "profile";

/** Full-screen photographic backdrop. Not card artwork. */
export type SceneId = "city" | "theater";

/** «auto» follows the current event. A scene id stays until the person changes it. */
export type SceneChoice = "auto" | SceneId;

export type TemplateId = "pohod" | "banya" | "birthday" | "yoga" | "online" | "nastolki" | "party";

export type EventType = "pohod" | "banya" | "yoga" | "holod" | "online" | "nastolki" | "party" | "birthday";

export interface EventStats {
  likes: number;
  reposts: number;
  views: number;
}

export interface ArtTheme {
  gradient: string;
  glow: string;
  word: string;
  emoji: string;
}

export interface Story {
  id: string;
  title: string;
  body: string;
  communityId?: string;
  date: string;
}

export interface User {
  id: string;
  name: string;
  bio: string;
  city: string;
  values: string[];
  initials: string;
  color: string;
  stories: Story[];
}

export interface CommunityPage {
  id: string;
  kind: "overview" | "post";
  title: string;
  body: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  values: string[];
  art: ArtTheme;
  organizerId: string;
  open: boolean;
  /** Typical member age. Null means the community did not specify one. */
  ageRange: string | null;
  memberIds: string[];
  pendingUserIds: string[];
  pages: CommunityPage[];
}

export interface Place {
  label: string;
  metro?: string;
  lon?: number;
  lat?: number;
  online?: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface WishlistItem {
  id: string;
  title: string;
  reservedBy?: string;
}

/** Shown on a personal poster, or kept off the public poster. */
export type PosterVisibility = "shown" | "hidden";

export type PosterListing = "open" | "closed" | "hidden";

/** Something she would like to attend, but is not organizing. */
export interface PosterWish {
  id: string;
  userId: string;
  title: string;
  note: string;
  eventId?: string;
  callerIds: string[];
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  template: TemplateId;
  eventType: EventType;
  listedAt: string;
  stats: EventStats;
  communityId?: string;
  organizerId: string;
  open: boolean;
  /** Missing means the event is not on a personal poster. */
  poster?: PosterVisibility;
  startsAt: string;
  art: ArtTheme;
  values: string[];
  place?: Place;
  address?: string;
  attendeeIds: string[];
  pendingUserIds: string[];
  poll?: { question: string; options: PollOption[] };
  expenses?: { title: string; total: number; paidUserIds: string[] };
  checklist?: { id: string; label: string; done: boolean }[];
  wishlist?: WishlistItem[];
}

export type Message =
  | { id: string; at: string; kind: "text"; authorId: string; text: string }
  | { id: string; at: string; kind: "system"; text: string }
  | {
      id: string;
      at: string;
      kind: "join-request";
      userId: string;
      status: "pending" | "approved" | "declined";
    }
  | { id: string; at: string; kind: "poll" }
  | { id: string; at: string; kind: "expenses" }
  | { id: string; at: string; kind: "checklist" };

export interface Chat {
  id: string;
  eventId: string;
  adminId: string;
  messages: Message[];
}

export interface Review {
  id: string;
  authorId: string;
  targetType: "user" | "community";
  targetId: string;
  eventId: string;
  role: "organizer" | "participant" | "community";
  stars: number;
  text: string;
}

export interface State {
  version: 3;
  communities: Community[];
  events: EventItem[];
  chats: Chat[];
  reviews: Review[];
  dismissedIds: string[];
  blockedIds: string[];
  likedEventIds: string[];
  repostedEventIds: string[];
  openedEventIds: string[];
  skippedEventIds: string[];
  viewedAt: Record<string, number>;
  wantedTypes: EventType[];
  hiddenTypes: EventType[];
  /** Null means the person did not set a preferred age. */
  preferredAge: string | null;
  /** Backdrop behind the whole app. */
  scene: SceneChoice;
  posterWishes: PosterWish[];
}

export interface EventDraft {
  template: TemplateId;
  title: string;
  description: string;
  open: boolean;
  /** How the new event sits on the organizer's poster. */
  listing: PosterListing;
  startsAt: string;
  placeMode: "none" | "place" | "online";
  placeId?: string;
  address?: string;
  modules: { poll: boolean; expenses: boolean; checklist: boolean };
  pollQuestion: string;
  pollOptions: string[];
  expenseTitle: string;
  expenseTotal: number;
  checklistItems: string[];
  wishlist: string[];
}
