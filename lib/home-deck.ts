import { userById } from "./demo-data";
import { rankEvents } from "./ranking";
import { ME, type EventItem, type State } from "./types";

/** Events on «Главная», in deck order. Shared so the backdrop can follow the same card. */
export function homeDeck(state: State, filters: string[], now: number): EventItem[] {
  const matches = (values: string[]) => filters.length === 0 || filters.some((filter) => values.includes(filter));
  const joinedEventIds = state.events
    .filter((event) => event.attendeeIds.includes(ME) || event.organizerId === ME)
    .map((event) => event.id);
  const candidates = state.events.filter((event) => {
    if (state.dismissedIds.includes(event.id)) return false;
    if (state.blockedIds.includes(event.organizerId)) return false;
    if (event.attendeeIds.includes(ME) || event.organizerId === ME) return false;
    if (event.pendingUserIds.includes(ME)) return false;
    if (state.hiddenTypes.includes(event.eventType)) return false;
    if (new Date(event.startsAt).getTime() < now) return false;
    return matches(event.values);
  });
  return rankEvents(candidates, {
    events: state.events,
    wantedTypes: state.wantedTypes,
    hiddenTypes: state.hiddenTypes,
    userValues: userById(ME)?.values ?? [],
    likedEventIds: state.likedEventIds,
    repostedEventIds: state.repostedEventIds,
    openedEventIds: state.openedEventIds,
    skippedEventIds: state.skippedEventIds,
    joinedEventIds,
    communityAgeById: Object.fromEntries(state.communities.map((community) => [community.id, community.ageRange])),
    preferredAge: state.preferredAge,
    now,
  });
}
