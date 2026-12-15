"use client";

import { useEffect, useState } from "react";
import { AgeTag, Art, Avatar, Badge, Btn, Header, StarPicker } from "./ui";
import { LikeButton, ShareButton, StatLine } from "./Signals";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { formatWhen, placeLine, yandexUrl } from "@/lib/format";
import { projectWishlist } from "@/lib/privacy";
import { ME } from "@/lib/types";

export function EventDetail({ id }: { id: string }) {
  const { state, rsvpOrRequest, recordOpen } = useStore();
  const { back, open } = useNav();
  const event = state.events.find((item) => item.id === id);
  useEffect(() => {
    recordOpen(id);
  }, [id, recordOpen]);
  const [view, setView] = useState<"guest" | "host">(event?.organizerId === ME ? "host" : "guest");
  if (!event) {
    return (
      <div>
        <Header title="Событие" onBack={back} />
      </div>
    );
  }
  const organizer = userById(event.organizerId);
  const chat = state.chats.find((item) => item.eventId === event.id);
  const going = event.attendeeIds.includes(ME);
  const pending = event.pendingUserIds.includes(ME);
  const past = new Date(event.startsAt).getTime() < Date.now() - 60 * 60 * 1000;
  const rsvpLabel = going ? "Вы идёте" : pending ? "Ждём ответ" : event.open ? "Иду" : "Заявка";
  const projected = event.wishlist ? projectWishlist(event.wishlist, view, ME) : [];
  const mineTaken = view === "guest" && event.wishlist?.some((item) => item.reservedBy === ME);
  const canReserve = view === "guest" && event.organizerId !== ME && going;

  return (
    <div className="h-full overflow-y-auto pb-8" data-screen="event">
      <Header title={event.title} subtitle={formatWhen(event.startsAt)} onBack={back} />
      <div className="px-4">
        <Art art={event.art} className="h-40 rounded-[24px]" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={event.open ? "open" : "closed"}>{event.open ? "Открытое" : "Закрытое"}</Badge>
          <Badge>{placeLine(event.place)}</Badge>
          <AgeTag ageRange={event.communityId ? state.communities.find((item) => item.id === event.communityId)?.ageRange : null} />
          <LikeButton eventId={event.id} />
          <ShareButton event={event} />
        </div>
        <div className="mt-2">
          <StatLine event={event} />
        </div>
        <p className="mt-3 text-sm leading-6 text-stone-800">{event.description}</p>
        {event.address ? <p className="mt-2 text-sm font-medium text-stone-950">Адрес: {event.address}</p> : null}
        <p className="mt-2 text-sm text-stone-800">{formatWhen(event.startsAt)}</p>
        {event.place && !event.place.online && event.place.lon != null && event.place.lat != null ? (
          <a
            className="mt-2 inline-flex h-10 items-center whitespace-nowrap rounded-full bg-white/90 px-4 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
            href={yandexUrl(event.place.lon, event.place.lat)}
            target="_blank"
            rel="noreferrer"
          >
            Яндекс Карты · {event.place.metro ? `м. ${event.place.metro}` : event.place.label}
          </a>
        ) : null}
        {organizer ? (
          <button
            type="button"
            onClick={() => open({ name: "person", id: organizer.id })}
            className="mt-4 flex w-full items-center gap-3 rounded-[20px] bg-white/80 p-3 text-left"
          >
            <Avatar user={organizer} />
            <span>
              <span className="block text-xs font-semibold text-stone-600">Организатор</span>
              <span className="block font-semibold text-stone-950">{organizer.name}</span>
            </span>
          </button>
        ) : null}
        <div className="mt-3 flex gap-2">
          {event.organizerId !== ME ? (
            <Btn variant={going || pending ? "ghost" : "primary"} disabled={going || pending} onClick={() => rsvpOrRequest(event.id)}>
              {rsvpLabel}
            </Btn>
          ) : (
            <Btn variant="ghost">Вы собираете</Btn>
          )}
          {chat && going ? (
            <Btn variant="ghost" onClick={() => open({ name: "chat", chatId: chat.id })}>
              Чат
            </Btn>
          ) : null}
          {past ? (
            <Btn variant="ghost" onClick={() => open({ name: "review", eventId: event.id })}>
              Оценить
            </Btn>
          ) : null}
        </div>
        <div className="mt-4 flex -space-x-2">
          {event.attendeeIds.map((userId) => {
            const user = userById(userId);
            if (!user) return null;
            return (
              <button key={userId} type="button" onClick={() => open({ name: "person", id: userId })} aria-label={user.name}>
                <Avatar user={user} />
              </button>
            );
          })}
        </div>
        {event.wishlist ? (
          <section className="mt-5" data-testid="wishlist">
            <div className="glass flex rounded-full p-1" data-testid="birthday-toggle">
              <button
                type="button"
                data-testid="birthday-view-guest"
                onClick={() => setView("guest")}
                className={
                  view === "guest"
                    ? "h-10 flex-1 whitespace-nowrap rounded-full bg-stone-900 text-sm font-semibold text-white"
                    : "h-10 flex-1 whitespace-nowrap rounded-full text-sm font-semibold text-stone-950"
                }
              >
                Вид гостя
              </button>
              <button
                type="button"
                data-testid="birthday-view-host"
                onClick={() => setView("host")}
                className={
                  view === "host"
                    ? "h-10 flex-1 whitespace-nowrap rounded-full bg-stone-900 text-sm font-semibold text-white"
                    : "h-10 flex-1 whitespace-nowrap rounded-full text-sm font-semibold text-stone-950"
                }
              >
                Вид именинника
              </button>
            </div>
            <p className="mt-3 text-sm leading-5 text-stone-800" data-testid="birthday-hint">
              {view === "host"
                ? "Именинник видит только названия. Без отметок, кто и что уже занял."
                : "Можно занять один подарок. Именинник не увидит ни выбор, ни что уже разобрали."}
            </p>
            <ul className="mt-3 space-y-2">
              {projected.map((item) => (
                <li key={item.id} className="glass flex items-center gap-2 rounded-2xl p-3" data-taken={view === "host" ? "hidden" : item.taken ? "yes" : "no"}>
                  <span className={item.taken ? "min-w-0 flex-1 text-sm font-medium text-stone-600 line-through" : "min-w-0 flex-1 text-sm font-medium text-stone-950"}>
                    {item.title}
                  </span>
                  {item.taken && !item.mine ? <Badge tone="closed">занято</Badge> : null}
                  {item.mine ? <Badge tone="open">ваш выбор</Badge> : null}
                  {canReserve && item.mine ? (
                    <Release itemId={item.id} eventId={event.id} />
                  ) : null}
                  {canReserve && !item.taken && !mineTaken ? <Reserve itemId={item.id} eventId={event.id} /> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {event.poll ? (
          <article className="glass mt-4 rounded-[24px] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Опрос в чате</p>
            <p className="mt-1 font-semibold text-stone-950">{event.poll.question}</p>
          </article>
        ) : null}
        {event.expenses ? (
          <article className="glass mt-3 rounded-[24px] p-4 text-sm text-stone-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Расходы в чате</p>
            <p className="mt-1 font-semibold text-stone-950">
              {event.expenses.title}: {event.expenses.total} ₽
            </p>
          </article>
        ) : null}
        {event.checklist ? (
          <article className="glass mt-3 rounded-[24px] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Чек-лист в чате</p>
            <ul className="mt-2 space-y-1 text-sm text-stone-800">
              {event.checklist.map((item) => (
                <li key={item.id}>{item.done ? "✓" : "○"} {item.label}</li>
              ))}
            </ul>
          </article>
        ) : null}
      </div>
    </div>
  );
}

function Reserve({ eventId, itemId }: { eventId: string; itemId: string }) {
  const { reserveGift } = useStore();
  return (
    <Btn className="h-9 px-3" onClick={() => reserveGift(eventId, itemId)}>
      Занять
    </Btn>
  );
}

function Release({ eventId, itemId }: { eventId: string; itemId: string }) {
  const { releaseGift } = useStore();
  return (
    <Btn variant="ghost" className="h-9 px-3" onClick={() => releaseGift(eventId, itemId)}>
      Освободить
    </Btn>
  );
}

export function ReviewScreen({ eventId }: { eventId: string }) {
  const { state, addReview } = useStore();
  const { back } = useNav();
  const event = state.events.find((item) => item.id === eventId);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  if (!event) {
    return (
      <div>
        <Header title="Отзыв" onBack={back} />
      </div>
    );
  }
  const targets: { key: string; title: string; targetType: "user" | "community"; targetId: string; role: "organizer" | "participant" | "community" }[] = [];
  if (event.communityId) {
    const community = state.communities.find((item) => item.id === event.communityId);
    if (community) {
      targets.push({ key: `c-${community.id}`, title: community.name, targetType: "community", targetId: community.id, role: "community" });
    }
  }
  if (event.organizerId !== ME) {
    const organizer = userById(event.organizerId);
    if (organizer) {
      targets.push({ key: `o-${organizer.id}`, title: `Организатор · ${organizer.name}`, targetType: "user", targetId: organizer.id, role: "organizer" });
    }
  }
  for (const userId of event.attendeeIds) {
    if (userId === ME || userId === event.organizerId) continue;
    const user = userById(userId);
    if (!user) continue;
    targets.push({ key: `p-${userId}`, title: user.name, targetType: "user", targetId: userId, role: "participant" });
  }

  return (
    <div className="h-full overflow-y-auto pb-8" data-screen="review">
      <Header title="Оценить встречу" subtitle={event.title} onBack={back} />
      <form
        className="space-y-3 px-4"
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          for (const target of targets) {
            const score = stars[target.key] ?? 0;
            if (!score) continue;
            addReview({
              targetType: target.targetType,
              targetId: target.targetId,
              eventId: event.id,
              role: target.role,
              stars: score,
              text: texts[target.key] ?? "",
            });
          }
          back();
        }}
      >
        <p className="text-sm text-stone-700">Короткий отзыв вместо модерации: круг, организатор и люди, с которыми вы были.</p>
        {targets.map((target) => (
          <article key={target.key} className="glass rounded-[24px] p-4">
            <p className="font-semibold text-stone-950">{target.title}</p>
            <div className="mt-2">
              <StarPicker value={stars[target.key] ?? 0} onChange={(value) => setStars((current) => ({ ...current, [target.key]: value }))} />
            </div>
            <input
              value={texts[target.key] ?? ""}
              onChange={(input) => setTexts((current) => ({ ...current, [target.key]: input.target.value }))}
              placeholder="Пара слов"
              className="mt-2 h-11 w-full rounded-full bg-white/80 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10 placeholder:text-stone-500"
            />
          </article>
        ))}
        <Btn type="submit">Сохранить отзывы</Btn>
      </form>
    </div>
  );
}
