"use client";

import { useEffect, useMemo, useState } from "react";
import { SwipeDeck } from "./SwipeDeck";
import { AgeTag, Art, Badge, Btn, ValuePills } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { FILTERS } from "@/lib/places";
import { placeLine } from "@/lib/format";
import type { Community, EventItem } from "@/lib/types";

type Card =
  | { id: string; kind: "community"; community: Community }
  | { id: string; kind: "event"; event: EventItem };

const COMMUNITY_ORDER = ["c-banya", "c-kitchen", "c-games"];
const EVENT_ORDER = ["e-pond", "e-online", "e-snow", "e-games", "e-ice"];

export function DiscoverScreen() {
  const { state, joinOrRequestCommunity, rsvpOrRequest, dismiss, restoreDismissed, recordView, noteSkip } = useStore();
  const { open } = useNav();
  const [filters, setFilters] = useState<string[]>([]);

  const cards = useMemo(() => {
    const matches = (values: string[]) => filters.length === 0 || filters.some((filter) => values.includes(filter));
    const communities = state.communities.filter((community) => {
      if (state.dismissedIds.includes(community.id)) return false;
      if (state.blockedIds.includes(community.organizerId)) return false;
      if (community.memberIds.includes("alena") || community.organizerId === "alena") return false;
      if (community.pendingUserIds.includes("alena")) return false;
      return matches(community.values);
    });
    const now = Date.now();
    const events = state.events.filter((event) => {
      if (state.dismissedIds.includes(event.id)) return false;
      if (state.blockedIds.includes(event.organizerId)) return false;
      if (event.attendeeIds.includes("alena") || event.organizerId === "alena") return false;
      if (event.pendingUserIds.includes("alena")) return false;
      if (state.hiddenTypes.includes(event.eventType)) return false;
      if (new Date(event.startsAt).getTime() < now) return false;
      return matches(event.values);
    });
    const ordered: Card[] = [];
    for (const id of COMMUNITY_ORDER) {
      const community = communities.find((item) => item.id === id);
      if (community) ordered.push({ id: community.id, kind: "community", community });
    }
    for (const id of EVENT_ORDER) {
      const event = events.find((item) => item.id === id);
      if (event) ordered.push({ id: event.id, kind: "event", event });
    }
    for (const community of communities) {
      if (!ordered.some((card) => card.id === community.id)) ordered.push({ id: community.id, kind: "community", community });
    }
    for (const event of events) {
      if (!ordered.some((card) => card.id === event.id)) ordered.push({ id: event.id, kind: "event", event });
    }
    return ordered;
  }, [state, filters]);

  const topEventId = cards[0]?.kind === "event" ? cards[0].id : null;
  useEffect(() => {
    if (topEventId) recordView(topEventId);
  }, [topEventId, recordView]);

  function toggle(id: string) {
    setFilters((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <div className="flex h-full flex-col" data-screen="discover">
      <div className="px-4 pb-2 pt-[max(14px,env(safe-area-inset-top))]">
        <p className="text-[13px] font-semibold text-stone-700">Вайбспот</p>
        <h1 className="text-[22px] font-semibold leading-tight text-stone-950">Найдите своих</h1>
      </div>
      <div className="flex flex-wrap gap-1.5 px-4 pb-2">
        <FilterChip active={filters.length === 0} onClick={() => setFilters([])}>
          все
        </FilterChip>
        {FILTERS.map((filter) => (
          <FilterChip key={filter.id} active={filters.includes(filter.id)} onClick={() => toggle(filter.id)}>
            {filter.label}
          </FilterChip>
        ))}
      </div>
      <div className="min-h-0 flex-1 pb-2">
        {cards.length === 0 ? (
          <div className="mx-4 glass rounded-[28px] p-6 text-stone-900">
            <p className="text-lg font-semibold">Пока всё по этим фильтрам</p>
            <p className="mt-1 text-sm text-stone-700">Можно вернуть пропущенные карточки и смотреть заново.</p>
            <Btn className="mt-4" onClick={() => restoreDismissed(state.dismissedIds)}>
              Сначала
            </Btn>
          </div>
        ) : (
          <SwipeDeck
            items={cards}
            onOpen={(card) => open(card.kind === "community" ? { name: "community", id: card.id } : { name: "event", id: card.id })}
            onSwipe={(card, dir) => {
              if (dir === "left") {
                dismiss(card.id);
                if (card.kind === "event") noteSkip(card.id);
                return;
              }
              if (card.kind === "community") joinOrRequestCommunity(card.id);
              else {
                rsvpOrRequest(card.id);
                dismiss(card.id);
              }
            }}
            renderCard={(card, dragX) => (
              <Face
                card={card}
                dragX={dragX}
                onOpen={() => open(card.kind === "community" ? { name: "community", id: card.id } : { name: "event", id: card.id })}
              />
            )}
            renderActions={(card, launch) => (
              <>
                <Btn variant="ghost" className="flex-1" onClick={() => launch("left")}>
                  Не сейчас
                </Btn>
                <Btn className="flex-1" onClick={() => launch("right")}>
                  {card.kind === "event" ? (card.event.open ? "Иду" : "Заявка") : card.community.open ? "Вступить" : "Заявка"}
                </Btn>
              </>
            )}
          />
        )}
      </div>
    </div>
  );
}

function FilterChip({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "h-8 shrink-0 whitespace-nowrap rounded-full bg-stone-900 px-2.5 text-[13px] font-semibold text-white"
          : "h-8 shrink-0 whitespace-nowrap rounded-full bg-white/85 px-2.5 text-[13px] font-semibold text-stone-950 ring-1 ring-stone-900/10"
      }
    >
      {children}
    </button>
  );
}

function Face({ card, dragX, onOpen }: { card: Card; dragX: number; onOpen: () => void }) {
  const event = card.kind === "event" ? card.event : null;
  const { state } = useStore();
  const community = card.kind === "community" ? card.community : null;
  const linked = event?.communityId ? state.communities.find((item) => item.id === event.communityId) : null;
  const ageRange = community?.ageRange ?? linked?.ageRange;
  const art = event?.art ?? community!.art;
  const title = event?.title ?? community!.name;
  const description = event?.description ?? community!.description;
  const openFlag = event?.open ?? community!.open;
  const values = event?.values ?? community!.values;
  const organizer = userById((event ?? community)!.organizerId);

  return (
    <article className="relative h-full overflow-hidden rounded-[28px] shadow-[0_18px_50px_rgba(50,30,40,0.16)] ring-1 ring-white/70">
      <Art art={art} className="absolute inset-0" />
      {dragX > 36 ? (
        <div className="absolute left-5 top-8 z-10 -rotate-12 rounded-xl border-[3px] border-emerald-800 bg-white/90 px-3 py-1 text-lg font-extrabold text-emerald-900">
          ВАЙБ
        </div>
      ) : null}
      {dragX < -36 ? (
        <div className="absolute right-5 top-8 z-10 rotate-12 rounded-xl border-[3px] border-stone-800 bg-white/90 px-3 py-1 text-lg font-extrabold text-stone-900">
          МИМО
        </div>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="glass rounded-[22px] p-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="solid">{card.kind === "community" ? "Сообщество" : "Событие"}</Badge>
            <Badge tone={openFlag ? "open" : "closed"}>{openFlag ? "Открытое" : "Закрытое"}</Badge>
          </div>
          <h2 className="mt-2 text-[26px] font-semibold leading-7 text-stone-950">{title}</h2>
          <p className="mt-1 line-clamp-3 text-sm leading-5 text-stone-800">{description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <ValuePills values={values} />
            <AgeTag ageRange={ageRange} />
          </div>
          <p className="mt-2 text-sm font-medium text-stone-800">
            {organizer?.name}
            {event ? ` · ${placeLine(event.place)}` : ""}
          </p>
          <button
            type="button"
            data-stop-swipe
            onPointerDown={(eventClick) => eventClick.stopPropagation()}
            onClick={onOpen}
            className="mt-2 whitespace-nowrap text-sm font-semibold text-stone-950 underline decoration-stone-400 underline-offset-2"
          >
            Подробнее
          </button>
        </div>
      </div>
    </article>
  );
}
