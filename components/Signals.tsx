"use client";

import { useEffect, useRef } from "react";
import { eventTypeLabel } from "@/lib/event-types";
import { compactCount, displayStats } from "@/lib/ranking";
import { shareEventLink } from "@/lib/share";
import { useStore } from "@/lib/store";
import type { EventItem } from "@/lib/types";
import { cx } from "@/lib/format";

export function useViewOnShow(eventId: string) {
  const { recordView } = useStore();
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      recordView(eventId);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) recordView(eventId);
      },
      { threshold: 0.55 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eventId, recordView]);
  return ref;
}

export function StatLine({ event }: { event: EventItem }) {
  const { state } = useStore();
  const stats = displayStats(event, state.likedEventIds.includes(event.id));
  return (
    <p className="flex flex-wrap gap-x-2 text-xs font-semibold text-stone-800" aria-label={`${stats.likes} нравится, ${stats.reposts} репостов, ${stats.views} просмотров`}>
      <span className="whitespace-nowrap">{compactCount(stats.likes)} нравится</span>
      <span className="whitespace-nowrap">{compactCount(stats.reposts)} репостов</span>
      <span className="whitespace-nowrap">{compactCount(stats.views)} просм.</span>
    </p>
  );
}

export function LikeButton({ eventId, className }: { eventId: string; className?: string }) {
  const { state, toggleLike } = useStore();
  const liked = state.likedEventIds.includes(eventId);
  const event = state.events.find((item) => item.id === eventId);
  const likes = event ? displayStats(event, liked).likes : 0;
  return (
    <button
      type="button"
      data-stop-swipe
      data-testid={`like-${eventId}`}
      aria-pressed={liked}
      aria-label={liked ? "Убрать из избранного" : "В избранное"}
      onPointerDown={(eventClick) => eventClick.stopPropagation()}
      onClick={(eventClick) => {
        eventClick.stopPropagation();
        toggleLike(eventId);
      }}
      className={cx(
        "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white px-3 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10",
        className,
      )}
    >
      <span className={liked ? "text-rose-700" : "text-stone-800"}>{liked ? "♥" : "♡"}</span>
      {compactCount(likes)}
    </button>
  );
}

export function ShareButton({ event }: { event: EventItem }) {
  const { recordRepost, showToast } = useStore();
  return (
    <button
      type="button"
      data-testid={`share-${event.id}`}
      onClick={async (click) => {
        click.stopPropagation();
        const result = await shareEventLink(event.id, event.title);
        if (result === "cancelled") return;
        recordRepost(event.id);
        showToast("Ссылка скопирована");
      }}
      className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-white px-3 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
    >
      Поделиться
    </button>
  );
}

export function HideTypeOffer({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const { setTypeStance } = useStore();
  const label = eventTypeLabel(event.eventType);
  return (
    <div className="mt-2 rounded-2xl bg-white/90 p-3 ring-1 ring-stone-900/10" data-testid={`hide-offer-${event.id}`}>
      <p className="text-sm font-medium text-stone-950">Больше не показывать тип «{label}»?</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setTypeStance(event.eventType, "hide");
            onClose();
          }}
          className="inline-flex h-9 items-center whitespace-nowrap rounded-full bg-stone-900 px-3 text-sm font-semibold text-white"
        >
          Скрыть тип
        </button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center whitespace-nowrap rounded-full bg-white px-3 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
        >
          Оставить
        </button>
      </div>
    </div>
  );
}
