"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { arts, freshState, userById } from "./demo-data";
import { templateToType } from "./event-types";
import { uid } from "./format";
import { SPOTS } from "./places";
import { VIEW_COOLDOWN_MS } from "./ranking";
import { normalizeSceneChoice } from "./scenes";
import type { EventDraft, EventItem, EventType, PosterWish, SceneChoice, State } from "./types";
import { ME } from "./types";

const KEY = "vibespot-state-v3";

interface Store {
  state: State;
  ready: boolean;
  me: typeof ME;
  joinOrRequestCommunity: (id: string) => void;
  approveCommunity: (communityId: string, userId: string) => void;
  declineCommunity: (communityId: string, userId: string) => void;
  reorderPage: (communityId: string, pageId: string, dir: -1 | 1) => void;
  rsvpOrRequest: (eventId: string) => void;
  approveEvent: (eventId: string, userId: string) => void;
  declineEvent: (eventId: string, userId: string) => void;
  dismiss: (id: string) => void;
  restoreDismissed: (ids: string[]) => void;
  send: (chatId: string, text: string) => void;
  vote: (eventId: string, optionId: string) => void;
  togglePaid: (eventId: string) => void;
  toggleCheck: (eventId: string, itemId: string) => void;
  transferAdmin: (chatId: string, userId: string) => void;
  reserveGift: (eventId: string, itemId: string) => void;
  releaseGift: (eventId: string, itemId: string) => void;
  createEvent: (draft: EventDraft) => string;
  addReview: (input: {
    targetType: "user" | "community";
    targetId: string;
    eventId: string;
    role: "organizer" | "participant" | "community";
    stars: number;
    text: string;
  }) => void;
  blockUser: (userId: string) => void;
  unblockUser: (userId: string) => void;
  toggleLike: (eventId: string) => void;
  recordRepost: (eventId: string) => void;
  recordView: (eventId: string) => void;
  recordOpen: (eventId: string) => void;
  noteSkip: (eventId: string) => void;
  setTypeStance: (type: EventType, stance: "want" | "hide" | "neutral") => void;
  setPreferredAge: (age: string | null) => void;
  setScene: (scene: SceneChoice) => void;
  setEventPoster: (eventId: string, poster: "shown" | "hidden") => void;
  addPosterWish: (title: string) => void;
  callWish: (wishId: string) => void;
  setCommunityAge: (communityId: string, age: string | null) => void;
  createCommunity: (draft: { name: string; description: string; open: boolean; values: string[]; ageRange: string | null }) => string;
  showToast: (message: string) => void;
  toast: string | null;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

function patchEvent(state: State, eventId: string, fn: (event: EventItem) => EventItem): State {
  return { ...state, events: state.events.map((event) => (event.id === eventId ? fn(event) : event)) };
}

function normalizeLoaded(parsed: State): State {
  const fresh = freshState();
  const posterOf = new Map(fresh.events.map((event) => [event.id, event.poster]));
  const known = new Set(parsed.events.map((event) => event.id));
  const extras = fresh.events.filter((event) => event.poster === "hidden" && !known.has(event.id));
  return {
    ...parsed,
    scene: normalizeSceneChoice(parsed.scene),
    events: [
      ...parsed.events.map((event) => ({ ...event, poster: event.poster ?? posterOf.get(event.id) })),
      ...extras,
    ],
    posterWishes: Array.isArray(parsed.posterWishes) ? parsed.posterWishes : fresh.posterWishes,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => freshState());
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as State;
        if (
          parsed.version === 3 &&
          Array.isArray(parsed.events) &&
          Array.isArray(parsed.communities) &&
          Array.isArray(parsed.wantedTypes) &&
          parsed.events.every((event) => event.stats && event.eventType)
        ) {
          setState(normalizeLoaded(parsed));
        }
      }
    } catch {
      /* keep the demo seed */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const api = useMemo<Store>(() => {
    return {
      state,
      ready,
      me: ME,
      joinOrRequestCommunity: (id) => {
        setState((current) => {
          const community = current.communities.find((item) => item.id === id);
          if (!community || community.memberIds.includes(ME) || community.organizerId === ME) {
            return { ...current, dismissedIds: current.dismissedIds.includes(id) ? current.dismissedIds : [...current.dismissedIds, id] };
          }
          if (!community.open) {
            if (community.pendingUserIds.includes(ME)) {
              return { ...current, dismissedIds: [...current.dismissedIds, id] };
            }
            return {
              ...current,
              dismissedIds: [...current.dismissedIds, id],
              communities: current.communities.map((item) =>
                item.id === id ? { ...item, pendingUserIds: [...item.pendingUserIds, ME] } : item,
              ),
            };
          }
          return {
            ...current,
            dismissedIds: [...current.dismissedIds, id],
            communities: current.communities.map((item) =>
              item.id === id ? { ...item, memberIds: [...item.memberIds, ME] } : item,
            ),
          };
        });
      },
      approveCommunity: (communityId, userId) => {
        setState((current) => ({
          ...current,
          communities: current.communities.map((community) => {
            if (community.id !== communityId || community.organizerId !== ME) return community;
            return {
              ...community,
              pendingUserIds: community.pendingUserIds.filter((id) => id !== userId),
              memberIds: community.memberIds.includes(userId) ? community.memberIds : [...community.memberIds, userId],
            };
          }),
        }));
      },
      declineCommunity: (communityId, userId) => {
        setState((current) => ({
          ...current,
          communities: current.communities.map((community) =>
            community.id === communityId && community.organizerId === ME
              ? { ...community, pendingUserIds: community.pendingUserIds.filter((id) => id !== userId) }
              : community,
          ),
        }));
      },
      reorderPage: (communityId, pageId, dir) => {
        setState((current) => ({
          ...current,
          communities: current.communities.map((community) => {
            if (community.id !== communityId || community.organizerId !== ME) return community;
            const overview = community.pages.filter((page) => page.kind === "overview");
            const posts = community.pages.filter((page) => page.kind === "post");
            const index = posts.findIndex((page) => page.id === pageId);
            const next = index + dir;
            if (index < 0 || next < 0 || next >= posts.length) return community;
            const copy = posts.slice();
            const [moved] = copy.splice(index, 1);
            copy.splice(next, 0, moved);
            return { ...community, pages: [...overview, ...copy] };
          }),
        }));
      },
      rsvpOrRequest: (eventId) => {
        setState((current) => {
          const event = current.events.find((item) => item.id === eventId);
          if (!event || event.attendeeIds.includes(ME) || event.organizerId === ME) return current;
          if (!event.open) {
            if (event.pendingUserIds.includes(ME)) return current;
            const chats = current.chats.map((chat) =>
              chat.eventId === eventId
                ? {
                    ...chat,
                    messages: [
                      ...chat.messages,
                      {
                        id: uid("msg"),
                        at: new Date().toISOString(),
                        kind: "join-request" as const,
                        userId: ME,
                        status: "pending" as const,
                      },
                    ],
                  }
                : chat,
            );
            return patchEvent({ ...current, chats }, eventId, (item) => ({
              ...item,
              pendingUserIds: [...item.pendingUserIds, ME],
            }));
          }
          return patchEvent(current, eventId, (item) => ({
            ...item,
            attendeeIds: [...item.attendeeIds, ME],
          }));
        });
      },
      approveEvent: (eventId, userId) => {
        setState((current) => {
          const chat = current.chats.find((item) => item.eventId === eventId);
          if (!chat || chat.adminId !== ME) return current;
          const name = userById(userId)?.name ?? "Участник";
          const chats = current.chats.map((item) => {
            if (item.eventId !== eventId) return item;
            return {
              ...item,
              messages: [
                ...item.messages.map((message) =>
                  message.kind === "join-request" && message.userId === userId
                    ? { ...message, status: "approved" as const }
                    : message,
                ),
                {
                  id: uid("msg"),
                  at: new Date().toISOString(),
                  kind: "system" as const,
                  text: `${name} теперь в круге.`,
                },
              ],
            };
          });
          return patchEvent({ ...current, chats }, eventId, (event) => ({
            ...event,
            pendingUserIds: event.pendingUserIds.filter((id) => id !== userId),
            attendeeIds: event.attendeeIds.includes(userId) ? event.attendeeIds : [...event.attendeeIds, userId],
          }));
        });
      },
      declineEvent: (eventId, userId) => {
        setState((current) => {
          const chat = current.chats.find((item) => item.eventId === eventId);
          if (!chat || chat.adminId !== ME) return current;
          const chats = current.chats.map((item) => {
            if (item.eventId !== eventId) return item;
            return {
              ...item,
              messages: item.messages.map((message) =>
                message.kind === "join-request" && message.userId === userId
                  ? { ...message, status: "declined" as const }
                  : message,
              ),
            };
          });
          return patchEvent({ ...current, chats }, eventId, (event) => ({
            ...event,
            pendingUserIds: event.pendingUserIds.filter((id) => id !== userId),
          }));
        });
      },
      dismiss: (id) => {
        setState((current) =>
          current.dismissedIds.includes(id) ? current : { ...current, dismissedIds: [...current.dismissedIds, id] },
        );
      },
      restoreDismissed: (ids) => {
        setState((current) => ({
          ...current,
          dismissedIds: current.dismissedIds.filter((id) => !ids.includes(id)),
        }));
      },
      send: (chatId, text) => {
        const clean = text.trim();
        if (!clean) return;
        setState((current) => ({
          ...current,
          chats: current.chats.map((chat) => {
            if (chat.id !== chatId) return chat;
            const event = current.events.find((item) => item.id === chat.eventId);
            if (!event || !event.attendeeIds.includes(ME)) return chat;
            return {
              ...chat,
              messages: [
                ...chat.messages,
                { id: uid("msg"), at: new Date().toISOString(), kind: "text", authorId: ME, text: clean.slice(0, 500) },
              ],
            };
          }),
        }));
      },
      vote: (eventId, optionId) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => {
            if (!event.poll || !event.attendeeIds.includes(ME)) return event;
            return {
              ...event,
              poll: {
                ...event.poll,
                options: event.poll.options.map((option) => ({
                  ...option,
                  voterIds:
                    option.id === optionId
                      ? option.voterIds.includes(ME)
                        ? option.voterIds
                        : [...option.voterIds.filter((id) => id !== ME), ME]
                      : option.voterIds.filter((id) => id !== ME),
                })),
              },
            };
          }),
        );
      },
      togglePaid: (eventId) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => {
            if (!event.expenses || !event.attendeeIds.includes(ME)) return event;
            const paid = event.expenses.paidUserIds.includes(ME)
              ? event.expenses.paidUserIds.filter((id) => id !== ME)
              : [...event.expenses.paidUserIds, ME];
            return { ...event, expenses: { ...event.expenses, paidUserIds: paid } };
          }),
        );
      },
      toggleCheck: (eventId, itemId) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => {
            if (!event.checklist || !event.attendeeIds.includes(ME)) return event;
            return {
              ...event,
              checklist: event.checklist.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
            };
          }),
        );
      },
      transferAdmin: (chatId, userId) => {
        setState((current) => ({
          ...current,
          chats: current.chats.map((chat) => {
            if (chat.id !== chatId || chat.adminId !== ME) return chat;
            const event = current.events.find((item) => item.id === chat.eventId);
            if (!event?.attendeeIds.includes(userId)) return chat;
            const name = userById(userId)?.name ?? "участнику";
            return {
              ...chat,
              adminId: userId,
              messages: [
                ...chat.messages,
                {
                  id: uid("msg"),
                  at: new Date().toISOString(),
                  kind: "system",
                  text: `Алёна передала права администратора: ${name}.`,
                },
              ],
            };
          }),
        }));
      },
      reserveGift: (eventId, itemId) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => {
            if (!event.wishlist || event.organizerId === ME || !event.attendeeIds.includes(ME)) return event;
            if (event.wishlist.some((item) => item.reservedBy === ME)) return event;
            return {
              ...event,
              wishlist: event.wishlist.map((item) =>
                item.id === itemId && !item.reservedBy ? { ...item, reservedBy: ME } : item,
              ),
            };
          }),
        );
      },
      releaseGift: (eventId, itemId) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => {
            if (!event.wishlist) return event;
            return {
              ...event,
              wishlist: event.wishlist.map((item) =>
                item.id === itemId && item.reservedBy === ME ? { ...item, reservedBy: undefined } : item,
              ),
            };
          }),
        );
      },
      createEvent: (draft) => {
        const id = uid("event");
        const chatId = uid("chat");
        const spot = draft.placeMode === "place" ? SPOTS.find((item) => item.id === draft.placeId) : undefined;
        const now = new Date().toISOString();
        const wishlist = draft.wishlist.map((title) => title.trim()).filter(Boolean);
        const event: EventItem = {
          id,
          title: draft.title.trim(),
          description: draft.description.trim(),
          template: draft.template,
          organizerId: ME,
          open: draft.listing === "open",
          poster: draft.listing === "hidden" ? "hidden" : "shown",
          startsAt: draft.startsAt,
          art:
            draft.template === "banya"
              ? arts.banya
              : draft.template === "birthday"
                ? arts.birthday
                : draft.template === "yoga"
                  ? arts.yoga
                  : draft.template === "online"
                    ? arts.online
                    :             draft.template === "nastolki"
                      ? arts.games
                      : draft.template === "party"
                        ? arts.party
                        : arts.forest,
          eventType: templateToType(draft.template),
          listedAt: now,
          stats: { likes: 0, reposts: 0, views: 0 },
          values:
            draft.template === "pohod"
              ? ["pohody", "bez-alkogolya"]
              : draft.template === "banya"
                ? ["banya"]
                : draft.template === "yoga"
                  ? ["yoga", "bez-alkogolya"]
                  : draft.template === "online"
                    ? ["online"]
                    : draft.template === "nastolki"
                      ? ["nastolki"]
                      : draft.template === "party"
                        ? ["party"]
                        : [],
          place:
            draft.placeMode === "online"
              ? { label: "Онлайн", online: true }
              : spot
                ? { label: spot.label, metro: spot.metro, lon: spot.lon, lat: spot.lat }
                : undefined,
          address: draft.address?.trim() || undefined,
          attendeeIds: [ME],
          pendingUserIds: [],
          poll: draft.modules.poll
            ? (() => {
                const options = draft.pollOptions
                  .map((label) => label.trim())
                  .filter(Boolean)
                  .map((label) => ({ id: uid("opt"), label, voterIds: [] as string[] }));
                if (options.length < 2) return undefined;
                return { question: draft.pollQuestion.trim() || "Как вам удобнее?", options };
              })()
            : undefined,
          expenses: draft.modules.expenses
            ? { title: draft.expenseTitle.trim() || "Общие траты", total: Math.max(0, draft.expenseTotal), paidUserIds: [] }
            : undefined,
          checklist: draft.modules.checklist
            ? draft.checklistItems
                .map((label) => label.trim())
                .filter(Boolean)
                .map((label) => ({ id: uid("chk"), label, done: false }))
            : undefined,
          wishlist:
            draft.template === "birthday"
              ? wishlist.map((title) => ({ id: uid("wish"), title }))
              : undefined,
        };
        const messages: State["chats"][number]["messages"] = [
          { id: uid("msg"), at: now, kind: "system", text: "Алёна собрала встречу. Модули уже в чате." },
        ];
        if (event.poll) messages.push({ id: uid("msg"), at: now, kind: "poll" });
        if (event.expenses) messages.push({ id: uid("msg"), at: now, kind: "expenses" });
        if (event.checklist?.length) messages.push({ id: uid("msg"), at: now, kind: "checklist" });
        setState((current) => ({
          ...current,
          events: [event, ...current.events],
          chats: [{ id: chatId, eventId: id, adminId: ME, messages }, ...current.chats],
        }));
        return id;
      },
      addReview: (input) => {
        setState((current) => {
          const next = current.reviews.filter(
            (review) =>
              !(
                review.authorId === ME &&
                review.eventId === input.eventId &&
                review.targetId === input.targetId &&
                review.role === input.role
              ),
          );
          next.push({ id: uid("rev"), authorId: ME, ...input, text: input.text.trim() });
          return { ...current, reviews: next };
        });
      },
      blockUser: (userId) => {
        if (userId === ME) return;
        setState((current) =>
          current.blockedIds.includes(userId) ? current : { ...current, blockedIds: [...current.blockedIds, userId] },
        );
      },
      unblockUser: (userId) => {
        setState((current) => ({ ...current, blockedIds: current.blockedIds.filter((id) => id !== userId) }));
      },
      toggleLike: (eventId) => {
        setState((current) => {
          const liked = current.likedEventIds.includes(eventId);
          return {
            ...current,
            likedEventIds: liked ? current.likedEventIds.filter((id) => id !== eventId) : [...current.likedEventIds, eventId],
          };
        });
      },
      recordRepost: (eventId) => {
        setState((current) =>
          patchEvent(
            {
              ...current,
              repostedEventIds: current.repostedEventIds.includes(eventId)
                ? current.repostedEventIds
                : [...current.repostedEventIds, eventId],
            },
            eventId,
            (event) => ({ ...event, stats: { ...event.stats, reposts: event.stats.reposts + 1 } }),
          ),
        );
      },
      recordView: (eventId) => {
        setState((current) => {
          const last = current.viewedAt[eventId] ?? 0;
          if (Date.now() - last < VIEW_COOLDOWN_MS) return current;
          return patchEvent(
            { ...current, viewedAt: { ...current.viewedAt, [eventId]: Date.now() } },
            eventId,
            (event) => ({ ...event, stats: { ...event.stats, views: event.stats.views + 1 } }),
          );
        });
      },
      recordOpen: (eventId) => {
        setState((current) => {
          const opened = current.openedEventIds.includes(eventId)
            ? current.openedEventIds
            : [...current.openedEventIds, eventId];
          const last = current.viewedAt[eventId] ?? 0;
          const countView = Date.now() - last >= VIEW_COOLDOWN_MS;
          const next: State = {
            ...current,
            openedEventIds: opened,
            viewedAt: countView ? { ...current.viewedAt, [eventId]: Date.now() } : current.viewedAt,
          };
          if (!countView && opened === current.openedEventIds) return current;
          if (!countView) return next;
          return patchEvent(next, eventId, (event) => ({ ...event, stats: { ...event.stats, views: event.stats.views + 1 } }));
        });
      },
      noteSkip: (eventId) => {
        setState((current) =>
          current.skippedEventIds.includes(eventId)
            ? current
            : { ...current, skippedEventIds: [...current.skippedEventIds, eventId] },
        );
      },
      setTypeStance: (type, stance) => {
        setState((current) => {
          const wanted = current.wantedTypes.filter((item) => item !== type);
          const hidden = current.hiddenTypes.filter((item) => item !== type);
          if (stance === "want") wanted.push(type);
          if (stance === "hide") hidden.push(type);
          return { ...current, wantedTypes: wanted, hiddenTypes: hidden };
        });
      },
      setPreferredAge: (age) => {
        setState((current) => ({ ...current, preferredAge: age && age.trim() ? age.trim() : null }));
      },
      setScene: (scene) => {
        setState((current) => (current.scene === scene ? current : { ...current, scene }));
      },
      setEventPoster: (eventId, poster) => {
        setState((current) =>
          patchEvent(current, eventId, (event) => (event.organizerId === ME ? { ...event, poster } : event)),
        );
      },
      addPosterWish: (title) => {
        const clean = title.trim();
        if (!clean) return;
        const wish: PosterWish = {
          id: uid("wish"),
          userId: ME,
          title: clean.slice(0, 80),
          note: "Хотела бы сходить, кто позовёт?",
          callerIds: [],
        };
        setState((current) => ({ ...current, posterWishes: [wish, ...current.posterWishes] }));
      },
      callWish: (wishId) => {
        setState((current) => ({
          ...current,
          posterWishes: current.posterWishes.map((wish) =>
            wish.id === wishId && !wish.callerIds.includes("guest")
              ? { ...wish, callerIds: [...wish.callerIds, "guest"] }
              : wish,
          ),
        }));
        setToast("Вы позвали. Хозяйка афиши увидит приглашение.");
      },
      setCommunityAge: (communityId, age) => {
        setState((current) => ({
          ...current,
          communities: current.communities.map((community) =>
            community.id === communityId && community.organizerId === ME
              ? { ...community, ageRange: age && age.trim() ? age.trim() : null }
              : community,
          ),
        }));
      },
      createCommunity: (draft) => {
        const id = uid("community");
        const community = {
          id,
          name: draft.name.trim(),
          description: draft.description.trim(),
          values: draft.values,
          ageRange: draft.ageRange,
          art: arts.yoga,
          organizerId: ME,
          open: draft.open,
          memberIds: [ME],
          pendingUserIds: [],
          pages: [
            {
              id: uid("page"),
              kind: "overview" as const,
              title: "О сообществе",
              body: draft.description.trim() || "Расскажите, зачем вы собираетесь.",
            },
          ],
        };
        setState((current) => ({ ...current, communities: [community, ...current.communities] }));
        return id;
      },
      showToast: (message) => setToast(message),
      toast,
      reset: () => {
        localStorage.removeItem(KEY);
        setState(freshState());
      },
    };
  }, [state, ready, toast]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const value = useContext(Ctx);
  if (!value) throw new Error("useStore outside provider");
  return value;
}
