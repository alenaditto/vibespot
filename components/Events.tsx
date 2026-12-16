"use client";

import { useState } from "react";
import { AgeTag, Art, Badge, Btn } from "./ui";
import { HideTypeOffer, LikeButton, ShareButton, StatLine, useViewOnShow } from "./Signals";
import { PreferenceEditor } from "./Preferences";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { eventTypeLabel } from "@/lib/event-types";
import { formatWhen, placeLine, plural, yandexUrl } from "@/lib/format";
import { rankEvents } from "@/lib/ranking";
import { ME, type EventItem } from "@/lib/types";

export function EventsScreen() {
  const { state, rsvpOrRequest } = useStore();
  const { open } = useNav();
  const [expanded, setExpanded] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [hideOfferId, setHideOfferId] = useState<string | null>(null);
  const now = Date.now();
  const mine = state.events
    .filter((event) => (event.attendeeIds.includes(ME) || event.organizerId === ME) && new Date(event.startsAt).getTime() >= now - 60 * 60 * 1000)
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  const past = state.events
    .filter((event) => (event.attendeeIds.includes(ME) || event.organizerId === ME) && new Date(event.startsAt).getTime() < now - 60 * 60 * 1000)
    .sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));
  const joinedEventIds = state.events
    .filter((event) => event.attendeeIds.includes(ME) || event.organizerId === ME)
    .map((event) => event.id);
  const recommendations = rankEvents(
    state.events.filter((event) => {
      if (event.attendeeIds.includes(ME) || event.organizerId === ME) return false;
      if (state.blockedIds.includes(event.organizerId)) return false;
      if (new Date(event.startsAt).getTime() < now) return false;
      return true;
    }),
    {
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
    },
  );
  const hiddenLabels = state.hiddenTypes.map((type) => eventTypeLabel(type));
  const nearest = mine[0];
  const rest = mine.slice(1);
  const chatFor = (eventId: string) => state.chats.find((chat) => chat.eventId === eventId);

  return (
    <div className="h-full overflow-y-auto px-4 pb-6 pt-[max(14px,env(safe-area-inset-top))]" data-screen="events">
      <h1 className="photo-label text-[22px] font-semibold text-stone-950">События</h1>
      <section className="mt-3" data-testid="my-events">
        <h2 className="text-sm font-semibold text-stone-800">Мои события</h2>
        {nearest ? (
          <article className="glass mt-2 rounded-[28px] p-3" data-testid="nearest-event">
            <div className="flex gap-3">
              <Art art={nearest.art} className="h-[92px] w-[92px] shrink-0 rounded-2xl" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-600">Ближайшее событие</p>
                <h3 className="mt-0.5 text-lg font-semibold leading-tight text-stone-950">{nearest.title}</h3>
                <p className="mt-1 text-sm font-medium text-stone-900">{formatWhen(nearest.startsAt)}</p>
                <p className="text-sm text-stone-700">{placeLine(nearest.place)}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              <Btn
                className="h-10"
                onClick={() => {
                  const chat = chatFor(nearest.id);
                  if (chat) open({ name: "chat", chatId: chat.id });
                }}
              >
                Чат
              </Btn>
              <Btn variant="ghost" className="h-10" onClick={() => open({ name: "event", id: nearest.id })}>
                Подробнее
              </Btn>
              {nearest.place?.lon != null && nearest.place.lat != null ? (
                <a
                  className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-white/90 px-4 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
                  href={yandexUrl(nearest.place.lon, nearest.place.lat)}
                  target="_blank"
                  rel="noreferrer"
                >
                  На карте
                </a>
              ) : null}
            </div>
          </article>
        ) : (
          <p className="mt-2 text-sm text-stone-700">Пока нет ближайших встреч. Соберите свою в профиле.</p>
        )}
        {rest.length > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="mt-2 whitespace-nowrap text-sm font-semibold text-stone-900"
          >
            {expanded ? "Скрыть остальные" : `Ещё ${rest.length} ${plural(rest.length, "событие", "события", "событий")}`}
          </button>
        ) : null}
        {expanded ? (
          <div className="mt-2 space-y-2">
            {rest.map((event) => (
              <EventRow key={event.id} event={event} onOpen={() => open({ name: "event", id: event.id })} actionLabel="Открыть" onAction={() => open({ name: "event", id: event.id })} />
            ))}
          </div>
        ) : null}
      </section>
      <section className="mt-5" data-testid="recommendations">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-stone-800">Рекомендации для вас</h2>
          <button
            type="button"
            data-testid="open-preferences"
            onClick={() => setPrefsOpen((value) => !value)}
            className="whitespace-nowrap text-sm font-semibold text-stone-950 underline decoration-stone-400 underline-offset-2"
          >
            Настроить
          </button>
        </div>
        {hiddenLabels.length > 0 ? (
          <p className="mt-1 text-xs font-medium text-stone-700" data-testid="hidden-types">
            Не показывать: {hiddenLabels.join(", ")}
          </p>
        ) : null}
        {prefsOpen ? (
          <div className="mt-2">
            <PreferenceEditor />
          </div>
        ) : null}
        <div className="mt-2 space-y-2">
          {recommendations.map((event) => {
            const pending = event.pendingUserIds.includes(ME);
            const label = event.attendeeIds.includes(ME) ? "Вы идёте" : pending ? "Ждём ответ" : event.open ? "Иду" : "Заявка";
            return (
              <EventRow
                key={event.id}
                event={event}
                onOpen={() => open({ name: "event", id: event.id })}
                actionLabel={label}
                actionDisabled={pending || event.attendeeIds.includes(ME)}
                onAction={() => rsvpOrRequest(event.id)}
                showTune
                hideOffer={hideOfferId === event.id}
                onHideOffer={() => setHideOfferId(event.id)}
                onCloseOffer={() => setHideOfferId(null)}
              />
            );
          })}
        </div>
      </section>
      {past.length > 0 ? (
        <section className="mt-5">
          <h2 className="text-sm font-semibold text-stone-800">Прошедшие</h2>
          <div className="mt-2 space-y-2">
            {past.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                onOpen={() => open({ name: "event", id: event.id })}
                actionLabel="Оценить"
                onAction={() => open({ name: "review", eventId: event.id })}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function EventRow({
  event,
  onOpen,
  actionLabel,
  onAction,
  actionDisabled,
  showTune,
  hideOffer,
  onHideOffer,
  onCloseOffer,
}: {
  event: EventItem;
  onOpen: () => void;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
  showTune?: boolean;
  hideOffer?: boolean;
  onHideOffer?: () => void;
  onCloseOffer?: () => void;
}) {
  const { state } = useStore();
  const organizer = userById(event.organizerId);
  const community = event.communityId ? state.communities.find((item) => item.id === event.communityId) : undefined;
  const viewRef = useViewOnShow(event.id);
  return (
    <article ref={viewRef} className="glass rounded-[24px] p-3" data-event-id={event.id} data-event-type={event.eventType}>
      <button type="button" onClick={onOpen} className="flex w-full gap-3 text-left">
        <Art art={event.art} className="h-16 w-16 shrink-0 rounded-2xl" />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="min-w-0 flex-1 font-semibold leading-tight text-stone-950">{event.title}</span>
            <Badge tone={event.open ? "open" : "closed"}>{event.open ? "Открытое" : "Закрытое"}</Badge>
          </span>
          <span className="mt-1 block truncate text-sm text-stone-700">
            {organizer?.name} · {placeLine(event.place)} · {eventTypeLabel(event.eventType)}
          </span>
          {community?.ageRange ? (
            <span className="mt-1 block">
              <AgeTag ageRange={community.ageRange} />
            </span>
          ) : null}
        </span>
      </button>
      <div className="mt-2">
        <StatLine event={event} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="truncate text-sm text-stone-800">{formatWhen(event.startsAt)}</span>
        <Btn className="h-9" variant={actionDisabled ? "ghost" : "primary"} disabled={actionDisabled} onClick={onAction}>
          {actionLabel}
        </Btn>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <LikeButton eventId={event.id} />
        <ShareButton event={event} />
        {showTune && onHideOffer ? (
          <button
            type="button"
            onClick={onHideOffer}
            className="inline-flex h-9 items-center whitespace-nowrap rounded-full px-2 text-sm font-medium text-stone-700"
          >
            Не интересно
          </button>
        ) : null}
      </div>
      {hideOffer && onCloseOffer ? <HideTypeOffer event={event} onClose={onCloseOffer} /> : null}
    </article>
  );
}
