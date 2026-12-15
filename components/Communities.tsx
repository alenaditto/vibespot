"use client";

import { useMemo, useState } from "react";
import { SwipeDeck } from "./SwipeDeck";
import { AgeField } from "./AgeField";
import { AgeTag, Art, Avatar, Badge, Btn, Header, ValuePills } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { ME } from "@/lib/types";
import type { Community } from "@/lib/types";

export function CommunitiesScreen() {
  const { state, joinOrRequestCommunity, dismiss, restoreDismissed } = useStore();
  const { open } = useNav();
  const mine = state.communities.filter(
    (community) => community.memberIds.includes(ME) || community.organizerId === ME || community.pendingUserIds.includes(ME),
  );
  const deck = useMemo(() => {
    return state.communities
      .filter((community) => !state.dismissedIds.includes(community.id) && !state.blockedIds.includes(community.organizerId))
      .slice()
      .sort((a, b) => Number(a.memberIds.includes(ME)) - Number(b.memberIds.includes(ME)));
  }, [state.communities, state.dismissedIds, state.blockedIds]);

  return (
    <div className="flex h-full flex-col" data-screen="communities">
      <div className="px-4 pb-2 pt-[max(14px,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[22px] font-semibold text-stone-950">Сообщества</h1>
          <button
            type="button"
            data-testid="create-community"
            onClick={() => open({ name: "community-create" })}
            className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-stone-900 px-3 text-sm font-semibold text-white"
          >
            Создать
          </button>
        </div>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {mine.map((community) => (
            <button
              key={community.id}
              type="button"
              onClick={() => open({ name: "community", id: community.id })}
              className="h-9 shrink-0 whitespace-nowrap rounded-full bg-white/85 px-3 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
            >
              {community.name}
              {community.pendingUserIds.includes(ME) ? " · заявка" : ""}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 pb-2">
        {deck.length === 0 ? (
          <div className="mx-4 glass rounded-[28px] p-6">
            <p className="font-semibold text-stone-950">Колода просмотрена</p>
            <Btn className="mt-3" onClick={() => restoreDismissed(deckIds(state.communities))}>
              Сначала
            </Btn>
          </div>
        ) : (
          <SwipeDeck
            items={deck}
            onOpen={(community) => open({ name: "community", id: community.id })}
            onSwipe={(community, dir) => {
              if (dir === "left" || community.memberIds.includes(ME) || community.organizerId === ME) dismiss(community.id);
              else joinOrRequestCommunity(community.id);
            }}
            renderCard={(community, dragX) => <CommunityFace community={community} dragX={dragX} />}
            renderActions={(community, launch) => (
              <>
                <Btn variant="ghost" className="flex-1" onClick={() => launch("left")}>
                  Не сейчас
                </Btn>
                <Btn variant="ghost" className="flex-1" onClick={() => open({ name: "community", id: community.id })}>
                  Открыть
                </Btn>
                <Btn className="flex-1" onClick={() => launch("right")}>
                  {labelFor(community)}
                </Btn>
              </>
            )}
          />
        )}
      </div>
    </div>
  );
}

function deckIds(communities: Community[]) {
  return communities.map((community) => community.id);
}

function labelFor(community: Community) {
  if (community.organizerId === ME || community.memberIds.includes(ME)) return "Дальше";
  if (community.pendingUserIds.includes(ME)) return "Ждём";
  return community.open ? "Вступить" : "Заявка";
}

function CommunityFace({ community, dragX }: { community: Community; dragX: number }) {
  return (
    <article className="relative h-full overflow-hidden rounded-[28px] shadow-[0_18px_50px_rgba(50,30,40,0.16)] ring-1 ring-white/70">
      <Art art={community.art} className="absolute inset-0" />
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
          <div className="flex gap-1.5">
            <Badge tone="solid">Сообщество</Badge>
            <Badge tone={community.open ? "open" : "closed"}>{community.open ? "Открытое" : "Закрытое"}</Badge>
          </div>
          <h2 className="mt-2 text-[26px] font-semibold leading-7 text-stone-950">{community.name}</h2>
          <p className="mt-1 line-clamp-3 text-sm text-stone-800">{community.description}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <ValuePills values={community.values} />
            <AgeTag ageRange={community.ageRange} />
          </div>
          <p className="mt-2 text-sm text-stone-800">
            {userById(community.organizerId)?.name} · {community.memberIds.length} в круге
          </p>
        </div>
      </div>
    </article>
  );
}

export function CommunityDetail({ id }: { id: string }) {
  const { state, joinOrRequestCommunity, approveCommunity, declineCommunity, reorderPage, setCommunityAge } = useStore();
  const { back, open } = useNav();
  const community = state.communities.find((item) => item.id === id);
  const [organizerMode, setOrganizerMode] = useState(false);
  if (!community) {
    return (
      <div>
        <Header title="Сообщество" onBack={back} />
      </div>
    );
  }
  const organizer = userById(community.organizerId);
  const posts = community.pages.filter((page) => page.kind === "post");
  const overview = community.pages.find((page) => page.kind === "overview");
  const isOrganizer = community.organizerId === ME;
  const member = community.memberIds.includes(ME);
  const pending = community.pendingUserIds.includes(ME);
  const reviews = state.reviews.filter((review) => review.targetType === "community" && review.targetId === community.id);

  return (
    <div className="h-full overflow-y-auto pb-8" data-screen="community">
      <Header title={community.name} onBack={back} />
      <div className="px-4">
        <Art art={community.art} className="h-36 rounded-[24px]" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={community.open ? "open" : "closed"}>{community.open ? "Открытое" : "Закрытое"}</Badge>
          <AgeTag ageRange={community.ageRange} />
          <span className="text-sm text-stone-700">{community.memberIds.length} участников</span>
        </div>
        {organizer ? (
          <button
            type="button"
            onClick={() => open({ name: "person", id: organizer.id })}
            className="mt-3 flex w-full items-center gap-3 rounded-[20px] bg-white/80 p-3 text-left ring-1 ring-white"
          >
            <Avatar user={organizer} />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-stone-600">Организатор</span>
              <span className="block truncate font-semibold text-stone-950">{organizer.name}</span>
            </span>
          </button>
        ) : null}
        <div className="mt-3">
          {isOrganizer ? (
            <Btn variant="ghost">Вы ведёте круг</Btn>
          ) : member ? (
            <Btn variant="ghost">Вы в круге</Btn>
          ) : pending ? (
            <Btn variant="ghost" disabled>
              Заявка отправлена
            </Btn>
          ) : (
            <Btn onClick={() => joinOrRequestCommunity(community.id)}>{community.open ? "Вступить" : "Подать заявку"}</Btn>
          )}
        </div>
        {isOrganizer ? (
          <label className="mt-4 flex items-center gap-2 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={organizerMode}
              onChange={(event) => setOrganizerMode(event.target.checked)}
              className="h-4 w-4 accent-stone-900"
            />
            Режим организатора
          </label>
        ) : null}
        {isOrganizer && organizerMode ? (
          <div className="glass mt-3 rounded-[24px] p-3">
            <AgeField value={community.ageRange} onChange={(age) => setCommunityAge(community.id, age)} />
          </div>
        ) : null}
        {isOrganizer && community.pendingUserIds.length > 0 ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-stone-950">Заявки</p>
            {community.pendingUserIds.map((userId) => {
              const user = userById(userId);
              if (!user) return null;
              return (
                <div key={userId} className="glass flex items-center gap-2 rounded-2xl p-3">
                  <Avatar user={user} size={32} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-stone-950">{user.name}</span>
                  <Btn className="h-9 px-3" onClick={() => approveCommunity(community.id, userId)}>
                    Принять
                  </Btn>
                  <Btn variant="ghost" className="h-9 px-3" onClick={() => declineCommunity(community.id, userId)}>
                    Отклонить
                  </Btn>
                </div>
              );
            })}
          </div>
        ) : null}
        {overview ? (
          <article className="glass mt-4 rounded-[24px] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Страница 1 · обзор</p>
            <h2 className="mt-1 text-lg font-semibold text-stone-950">{overview.title}</h2>
            <p className="mt-2 text-sm leading-6 text-stone-800">{overview.body}</p>
          </article>
        ) : null}
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold text-stone-950">Страницы круга</p>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {posts.map((page, index) => (
              <article key={page.id} className="glass w-[86%] shrink-0 snap-center rounded-[24px] p-4">
                <p className="text-xs font-semibold text-stone-600">
                  {index + 2} из {posts.length + 1}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-stone-950">{page.title}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-800">{page.body}</p>
                {organizerMode ? (
                  <div className="mt-3 flex gap-2">
                    <Btn variant="ghost" className="h-9 px-3" onClick={() => reorderPage(community.id, page.id, -1)}>
                      Выше
                    </Btn>
                    <Btn variant="ghost" className="h-9 px-3" onClick={() => reorderPage(community.id, page.id, 1)}>
                      Ниже
                    </Btn>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </div>
        {reviews.length > 0 ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-stone-950">Отзывы</p>
            {reviews.map((review) => (
              <article key={review.id} className="glass rounded-2xl p-3 text-sm text-stone-800">
                <p className="font-semibold text-stone-950">{userById(review.authorId)?.name}</p>
                <p className="mt-1">{review.text}</p>
              </article>
            ))}
          </div>
        ) : null}
        <div className="mt-4">
          <ValuePills values={community.values} />
        </div>
      </div>
    </div>
  );
}

const CREATE_VALUES = [
  { id: "bez-alkogolya", label: "без алкоголя" },
  { id: "pohody", label: "походы" },
  { id: "banya", label: "баня" },
  { id: "yoga", label: "йога" },
  { id: "holod", label: "моржевание" },
  { id: "online", label: "онлайн" },
  { id: "nastolki", label: "настолки" },
];

export function CommunityCreate() {
  const { createCommunity } = useStore();
  const { back, open } = useNav();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [openCircle, setOpenCircle] = useState(true);
  const [values, setValues] = useState<string[]>(["bez-alkogolya"]);
  const [ageRange, setAgeRange] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto pb-8" data-screen="community-create" data-testid="community-create">
      <Header title="Новое сообщество" onBack={back} />
      <form
        className="space-y-4 px-4"
        onSubmit={(submit) => {
          submit.preventDefault();
          if (name.trim().length < 2) return;
          const id = createCommunity({ name, description, open: openCircle, values, ageRange });
          open({ name: "community", id });
        }}
      >
        <label className="block">
          <span className="text-xs font-semibold text-stone-700">Название</span>
          <input
            value={name}
            onChange={(input) => setName(input.target.value)}
            className="mt-1 h-11 w-full rounded-full bg-white/90 px-4 text-sm font-medium text-stone-950 outline-none ring-1 ring-stone-900/10"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-stone-700">О чём круг</span>
          <textarea
            value={description}
            onChange={(input) => setDescription(input.target.value)}
            rows={3}
            className="mt-1 w-full rounded-3xl bg-white/90 px-4 py-3 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOpenCircle(true)}
            className={openCircle ? "h-10 whitespace-nowrap rounded-full bg-stone-900 text-sm font-semibold text-white" : "h-10 whitespace-nowrap rounded-full bg-white text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"}
          >
            Открытое
          </button>
          <button
            type="button"
            onClick={() => setOpenCircle(false)}
            className={!openCircle ? "h-10 whitespace-nowrap rounded-full bg-stone-900 text-sm font-semibold text-white" : "h-10 whitespace-nowrap rounded-full bg-white text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"}
          >
            Закрытое
          </button>
        </div>
        <div>
          <p className="text-xs font-semibold text-stone-700">Ценности</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CREATE_VALUES.map((item) => {
              const active = values.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setValues((current) => (active ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                  className={active ? "h-8 whitespace-nowrap rounded-full bg-stone-900 px-2.5 text-[13px] font-semibold text-white" : "h-8 whitespace-nowrap rounded-full bg-white px-2.5 text-[13px] font-semibold text-stone-950 ring-1 ring-stone-900/10"}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
        <AgeField value={ageRange} onChange={setAgeRange} />
        <Btn type="submit" disabled={name.trim().length < 2}>
          Создать круг
        </Btn>
      </form>
    </div>
  );
}
