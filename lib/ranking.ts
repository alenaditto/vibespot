import { ageMatchBoost } from "./age";
import type { EventItem, EventType } from "./types";

/** Same person should not inflate the view counter by scrolling past a card again. */
export const VIEW_COOLDOWN_MS = 30 * 60 * 1000;

export interface RankContext {
  wantedTypes: EventType[];
  hiddenTypes: EventType[];
  userValues: string[];
  likedTypes: Set<EventType>;
  repostedTypes: Set<EventType>;
  openedTypes: Set<EventType>;
  joinedTypes: Set<EventType>;
  skippedTypes: Set<EventType>;
  /** Community id → age range. Missing or null is neutral. */
  communityAgeById: Record<string, string | null>;
  /** Null means she did not choose an age. */
  preferredAge: string | null;
  now: number;
}

export interface RankParts {
  hidden: boolean;
  /** 3 wanted type + value tag, 2 one of those, 0 neither. Hidden events are not ranked. */
  tier: number;
  behavior: number;
  popularity: number;
  freshness: number;
  /** 0–8. Unset ages stay at 0. Never removes an event. */
  ageFit: number;
  score: number;
}

export interface RankInput {
  events: EventItem[];
  wantedTypes: EventType[];
  hiddenTypes: EventType[];
  userValues: string[];
  likedEventIds: string[];
  repostedEventIds: string[];
  openedEventIds: string[];
  skippedEventIds: string[];
  joinedEventIds: string[];
  communityAgeById: Record<string, string | null>;
  preferredAge: string | null;
  now?: number;
}

/**
 * Recommendations follow the person, not the crowd.
 *
 * 1. A hidden type is dropped. It never competes, however many likes it has.
 * 2. Match is the main key. Tier 3: she asked to see this type and it shares a
 *    value tag. Tier 2: the type is wanted or a value tag matches. Tier 0: neither.
 * 3. Her own behavior is next. Types she liked, reposted, opened or joined rise.
 *    A type she skipped sinks. This cannot cross a tier boundary.
 * 4. Popularity and freshness only break ties inside the same tier and behavior.
 *    Popularity is likes and reposts relative to views, clamped small on purpose:
 *    a viral non-match stays under a quiet event that actually fits her.
 *
 * 5. A preferred age is only a soft boost (at most 8). A community that did not
 *    set an age, or a person who left age as «Любой», adds nothing. Age never
 *    hides an event and cannot outrank type match or behavior.
 *
 * Score = tier * 10000 + behavior * 100 + popularity * 10 + freshness + ageFit.
 * Tier gap (10000) is larger than the whole behavior range, and one behavior
 * point (100) is larger than popularity (90), freshness (9) and age (8).
 */
export function rankEvent(event: EventItem, ctx: RankContext): RankParts {
  if (ctx.hiddenTypes.includes(event.eventType)) {
    return { hidden: true, tier: -1, behavior: 0, popularity: 0, freshness: 0, ageFit: 0, score: -1 };
  }

  const typeWanted = ctx.wantedTypes.includes(event.eventType);
  const valueMatch = event.values.some((value) => ctx.userValues.includes(value));
  const tier = typeWanted && valueMatch ? 3 : typeWanted || valueMatch ? 2 : 0;

  let behavior = 0;
  if (ctx.likedTypes.has(event.eventType)) behavior += 4;
  if (ctx.repostedTypes.has(event.eventType)) behavior += 3;
  if (ctx.openedTypes.has(event.eventType)) behavior += 2;
  if (ctx.joinedTypes.has(event.eventType)) behavior += 3;
  if (ctx.skippedTypes.has(event.eventType)) behavior -= 4;

  const { likes, reposts, views } = event.stats;
  const popularity = Math.max(0, Math.min(9, (likes * 3 + reposts * 5) / (views + 20)));

  const ageDays = Math.max(0, (ctx.now - new Date(event.listedAt).getTime()) / 86_400_000);
  const freshness = Math.min(9, (ageDays < 4 ? 4 : ageDays < 10 ? 2 : 0) + (views < 80 ? 3 : 0));
  const communityAge = event.communityId ? ctx.communityAgeById[event.communityId] : null;
  const ageFit = ageMatchBoost(communityAge, ctx.preferredAge);

  const score = tier * 10000 + behavior * 100 + popularity * 10 + freshness + ageFit;
  return { hidden: false, tier, behavior, popularity, freshness, ageFit, score };
}

function typesOf(events: EventItem[], ids: string[]): Set<EventType> {
  const set = new Set<EventType>();
  for (const event of events) {
    if (ids.includes(event.id)) set.add(event.eventType);
  }
  return set;
}

export function buildRankContext(input: RankInput): RankContext {
  return {
    wantedTypes: input.wantedTypes,
    hiddenTypes: input.hiddenTypes,
    userValues: input.userValues,
    likedTypes: typesOf(input.events, input.likedEventIds),
    repostedTypes: typesOf(input.events, input.repostedEventIds),
    openedTypes: typesOf(input.events, input.openedEventIds),
    joinedTypes: typesOf(input.events, input.joinedEventIds),
    skippedTypes: typesOf(input.events, input.skippedEventIds),
    communityAgeById: input.communityAgeById,
    preferredAge: input.preferredAge,
    now: input.now ?? Date.now(),
  };
}

export function rankEvents(candidates: EventItem[], input: RankInput): EventItem[] {
  const ctx = buildRankContext(input);
  return candidates
    .map((event) => ({ event, parts: rankEvent(event, ctx) }))
    .filter((row) => !row.parts.hidden)
    .sort((a, b) => b.parts.score - a.parts.score || a.event.startsAt.localeCompare(b.event.startsAt))
    .map((row) => row.event);
}

export function displayStats(event: EventItem, liked: boolean): { likes: number; reposts: number; views: number } {
  return {
    likes: event.stats.likes + (liked ? 1 : 0),
    reposts: event.stats.reposts,
    views: event.stats.views,
  };
}

export function compactCount(value: number): string {
  if (value < 1000) return String(value);
  const thousands = value / 1000;
  const text = thousands >= 10 ? String(Math.round(thousands)) : thousands.toFixed(1).replace(".", ",");
  return `${text} тыс.`;
}
