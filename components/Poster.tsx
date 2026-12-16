"use client";

import { useState } from "react";
import { Avatar, Header } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { formatWhen } from "@/lib/format";
import { copyText, posterLink, shareLink } from "@/lib/share";
import type { EventItem, PosterWish, User } from "@/lib/types";

export function PosterScreen({ userId }: { userId: string }) {
  const { back } = useNav();
  const user = userById(userId);
  if (!user) {
    return (
      <div data-screen="poster">
        <Header title="Афиша" onBack={back} />
      </div>
    );
  }
  return (
    <div className="h-full overflow-y-auto px-4 pb-8 pt-[max(12px,env(safe-area-inset-top))]" data-screen="poster" data-testid="poster-screen" data-poster-user={userId}>
      <Header title="Афиша" onBack={back} />
      <PosterBody user={user} owner={false} showIdentity />
    </div>
  );
}

export function PosterWall({ userId }: { userId: string }) {
  const user = userById(userId);
  if (!user) return null;
  return (
    <section className="mt-5" data-testid="poster-wall">
      <h2 className="text-sm font-semibold">Афиша</h2>
      <div className="mt-2">
        <PosterBody user={user} owner showIdentity={false} />
      </div>
    </section>
  );
}

function PosterBody({ user, owner, showIdentity }: { user: User; owner: boolean; showIdentity: boolean }) {
  const { state, rsvpOrRequest, setEventPoster, addPosterWish, callWish } = useStore();
  const [wishTitle, setWishTitle] = useState("");
  const hosted = state.events.filter((event) => event.organizerId === user.id && event.poster);
  const visible = hosted.filter((event) => owner || event.poster !== "hidden");
  const wishes = state.posterWishes.filter((wish) => wish.userId === user.id);

  return (
    <div>
      {showIdentity ? (
        <div className="flex items-center gap-3">
          <Avatar user={user} size={72} />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">{user.name}</h2>
            <p className="text-sm">{user.city}</p>
          </div>
        </div>
      ) : null}
      <div className={showIdentity ? "mt-4 space-y-2" : "space-y-2"}>
        {visible.map((event) => (
          <PosterEvent key={event.id} event={event} owner={owner} onToggle={setEventPoster} onJoin={rsvpOrRequest} />
        ))}
        {wishes.map((wish) => (
          <WishCard key={wish.id} wish={wish} owner={owner} onCall={() => callWish(wish.id)} />
        ))}
      </div>
      {owner ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(form) => {
            form.preventDefault();
            addPosterWish(wishTitle);
            setWishTitle("");
          }}
        >
          <input
            value={wishTitle}
            onChange={(input) => setWishTitle(input.target.value)}
            placeholder="Куда хочется сходить"
            aria-label="Куда хочется сходить"
            className="h-11 min-w-0 flex-1 rounded-full bg-white/90 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
          />
          <button type="submit" className="h-11 shrink-0 rounded-full px-3 text-sm" disabled={wishTitle.trim().length < 2}>
            На афишу
          </button>
        </form>
      ) : null}
    </div>
  );
}

function PosterEvent({
  event,
  owner,
  onToggle,
  onJoin,
}: {
  event: EventItem;
  owner: boolean;
  onToggle: (eventId: string, poster: "shown" | "hidden") => void;
  onJoin: (eventId: string) => void;
}) {
  const hidden = event.poster === "hidden";
  return (
    <article className="glass rounded-[22px] p-3" data-testid={hidden ? "poster-hidden" : "poster-event"} data-event-id={event.id} data-poster={event.poster}>
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {hidden ? "Скрыто" : event.open ? "Открытое" : "Закрытое"}
        </span>
      </div>
      <h3 className="mt-2 text-lg font-semibold text-stone-950">{event.title}</h3>
      <p className="mt-1 text-sm text-stone-700">{formatWhen(event.startsAt)}</p>
      <p className="mt-1 text-sm leading-5 text-stone-800">{event.description}</p>
      <div className="mt-2">
        {owner ? (
          <button
            type="button"
            className="plush h-9 px-3 text-sm"
            onClick={() => onToggle(event.id, hidden ? "shown" : "hidden")}
          >
            {hidden ? "На афишу" : "Скрыть"}
          </button>
        ) : (
          <button type="button" className="plush is-primary h-9 px-3 text-sm" onClick={() => onJoin(event.id)}>
            {event.open ? "Иду" : "Заявка"}
          </button>
        )}
      </div>
    </article>
  );
}

function WishCard({ wish, owner, onCall }: { wish: PosterWish; owner: boolean; onCall: () => void }) {
  const called = wish.callerIds.length > 0;
  return (
    <article className="glass rounded-[22px] p-3" data-testid="poster-wish">
      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-950 ring-1 ring-stone-900/10">Под вопросом</span>
      <h3 className="mt-2 text-lg font-semibold text-stone-950">{wish.title}</h3>
      <p className="mt-1 text-sm leading-5 text-stone-800">{wish.note}</p>
      {owner ? null : (
        <button type="button" className="plush is-primary mt-2 h-9 px-3 text-sm" onClick={onCall} disabled={called}>
          {called ? "Позвали" : "Позвать"}
        </button>
      )}
    </article>
  );
}

export function ShareSheet({ user, onClose }: { user: User; onClose: () => void }) {
  const { showToast } = useStore();
  const link = posterLink(user.id);
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/45" data-testid="share-sheet" role="dialog" aria-label="Афиша">
      <div className="w-full rounded-t-[28px] bg-stone-950/55 p-4 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Афиша</h2>
          <button type="button" className="bare text-sm" onClick={onClose} aria-label="Закрыть">
            Закрыть
          </button>
        </div>
        <p className="break-all text-sm leading-5" data-testid="poster-link">
          {link}
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            data-testid="copy-poster"
            className="h-11 flex-1 rounded-full text-sm"
            onClick={() => {
              void copyText(link).then(() => showToast("Ссылка скопирована"));
            }}
          >
            Копировать
          </button>
          <button
            type="button"
            data-testid="send-poster"
            className="is-primary h-11 flex-1 rounded-full text-sm"
            onClick={() => {
              void shareLink(link, user.name).then((result) => {
                if (result === "copied") showToast("Ссылка скопирована");
                if (result === "shared") onClose();
              });
            }}
          >
            Отправить
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShareIcon() {
  return (
    <svg width="36" height="24" viewBox="0 0 38 28" fill="none" aria-hidden>
      <path
        d="M4 5v3.2C4 13.2 7.6 16.6 13 16.6H24"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M18.2 10.2 25.4 16.6 18.2 23"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
