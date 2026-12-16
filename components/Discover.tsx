"use client";

import { useEffect, useMemo, useState } from "react";
import { SwipeDeck } from "./SwipeDeck";
import { AgeTag, Art, Badge, Btn, ValuePills } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { FILTERS } from "@/lib/places";
import { placeLine, spotlightDate } from "@/lib/format";
import { rankEvents } from "@/lib/ranking";
import { ME, type EventItem } from "@/lib/types";

export function DiscoverScreen() {
  const { state, rsvpOrRequest, dismiss, restoreDismissed, recordView, noteSkip } = useStore();
  const { open } = useNav();
  const [filters, setFilters] = useState<string[]>([]);

  const events = useMemo(() => {
    const matches = (values: string[]) => filters.length === 0 || filters.some((filter) => values.includes(filter));
    const now = Date.now();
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
  }, [state, filters]);

  const topEventId = events[0]?.id ?? null;
  useEffect(() => {
    if (topEventId) recordView(topEventId);
  }, [topEventId, recordView]);

  function toggle(id: string) {
    setFilters((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <div className="flex h-full flex-col" data-screen="discover" data-deck="events">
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
        {events.length === 0 ? (
          <div className="mx-4 glass rounded-[28px] p-6 text-stone-900">
            <p className="text-lg font-semibold">Пока всё по этим фильтрам</p>
            <p className="mt-1 text-sm text-stone-700">Можно вернуть пропущенные карточки и смотреть заново.</p>
            <Btn className="mt-4" onClick={() => restoreDismissed(state.dismissedIds)}>
              Сначала
            </Btn>
          </div>
        ) : (
          <SwipeDeck
            items={events}
            onOpen={(event) => open({ name: "event", id: event.id })}
            onSwipe={(event, dir) => {
              if (dir === "left") {
                dismiss(event.id);
                noteSkip(event.id);
                return;
              }
              rsvpOrRequest(event.id);
              dismiss(event.id);
            }}
            renderCard={(event, dragX) => <Face event={event} dragX={dragX} onOpen={() => open({ name: "event", id: event.id })} />}
            renderActions={(event, launch) => (
              <>
                <Btn variant="ghost" className="flex-1" onClick={() => launch("left")}>
                  Не сейчас
                </Btn>
                <Btn className="flex-1" onClick={() => launch("right")}>
                  {event.open ? "Иду" : "Заявка"}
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

function DateMark({ iso }: { iso: string }) {
  // Relative words depend on the viewer's clock. The first render stays on the
  // calendar date so static HTML and hydration agree, then today/tomorrow appear.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
  }, []);
  const date = spotlightDate(iso, now ?? new Date(0));
  const relative = date.mode !== "day";
  return (
    <div
      className="glass absolute left-3 top-3 z-20 rounded-[24px] px-4 pb-3 pt-2.5 shadow-[0_14px_36px_rgba(20,40,60,0.16)]"
      data-testid="event-date"
      data-date-mode={date.mode}
      aria-label={date.label}
    >
      {relative ? (
        <>
          <p className="text-[34px] font-semibold leading-none tracking-tight text-stone-950">{date.lead}</p>
          <p className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight text-stone-950">{date.time}</p>
          <p className="mt-1.5 text-[13px] font-medium leading-4 text-stone-700">
            <span className="capitalize">{date.weekday}</span>
            {`, ${date.day} ${date.month}`}
          </p>
        </>
      ) : (
        <>
          <p className="text-[68px] font-semibold leading-[0.82] tracking-[-0.04em] text-stone-950">{date.day}</p>
          <p className="mt-1 text-[18px] font-semibold leading-5 text-stone-950">{date.month}</p>
          <p className="text-[15px] font-medium leading-5 text-stone-800">
            <span className="capitalize">{date.weekday}</span>
            <span className="text-stone-400"> · </span>
            {date.time}
          </p>
        </>
      )}
    </div>
  );
}

function Face({ event, dragX, onOpen }: { event: EventItem; dragX: number; onOpen: () => void }) {
  const { state } = useStore();
  const linked = event.communityId ? state.communities.find((item) => item.id === event.communityId) : null;
  const organizer = userById(event.organizerId);

  return (
    <article
      className="relative h-full overflow-hidden rounded-[28px] shadow-[0_18px_50px_rgba(50,30,40,0.16)] ring-1 ring-white/70"
      data-kind="event"
      data-event-id={event.id}
    >
      <Art art={event.art} hideWord className="absolute inset-0" />
      <DateMark iso={event.startsAt} />
      {dragX > 36 ? (
        <div className="absolute left-5 top-8 z-30 -rotate-12 rounded-xl border-[3px] border-emerald-800 bg-white/90 px-3 py-1 text-lg font-extrabold text-emerald-900">
          ВАЙБ
        </div>
      ) : null}
      {dragX < -36 ? (
        <div className="absolute right-5 top-8 z-30 rotate-12 rounded-xl border-[3px] border-stone-800 bg-white/90 px-3 py-1 text-lg font-extrabold text-stone-900">
          МИМО
        </div>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="glass rounded-[22px] p-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="solid">Событие</Badge>
            <Badge tone={event.open ? "open" : "closed"}>{event.open ? "Открытое" : "Закрытое"}</Badge>
          </div>
          <h2 className="mt-2 text-[26px] font-semibold leading-7 text-stone-950">{event.title}</h2>
          <p className="mt-1 line-clamp-3 text-sm leading-5 text-stone-800">{event.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <ValuePills values={event.values} />
            <AgeTag ageRange={linked?.ageRange} />
          </div>
          <p className="mt-2 text-sm font-medium text-stone-800">
            {organizer?.name}
            {` · ${placeLine(event.place)}`}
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
