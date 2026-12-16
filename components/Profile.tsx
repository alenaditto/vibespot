"use client";

import { useState } from "react";
import { Avatar, Badge, Btn, Header, Stars, ValuePills } from "./ui";
import { PreferenceEditor } from "./Preferences";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { supabaseConfigured } from "@/lib/supabase";
import { formatDay, formatWhen } from "@/lib/format";
import { SCENES } from "@/lib/scenes";
import { ME } from "@/lib/types";
import { PosterWall, ShareIcon, ShareSheet } from "./Poster";

export function ProfileScreen() {
  const { state, reset, toggleLike, setScene } = useStore();
  const { open } = useNav();
  const [shareOpen, setShareOpen] = useState(false);
  const me = userById(ME)!;
  const reviews = state.reviews.filter((review) => review.targetType === "user" && review.targetId === ME);
  const avg = reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : null;

  return (
    <div className="relative h-full" data-screen="profile" data-testid="profile-screen">
    <div className="h-full overflow-y-auto px-4 pb-6 pt-[max(14px,env(safe-area-inset-top))]">
      <div className="flex items-start gap-3">
        <Avatar user={me} size={64} />
        <div className="photo-label min-w-0 flex-1">
          <h1 className="name-line text-[17px] font-semibold leading-none text-stone-950">{me.name}</h1>
          <p className="text-sm text-stone-700">{me.city}</p>
          {avg != null ? (
            <p className="mt-1 flex items-center gap-2 text-sm text-stone-800">
              <Stars value={avg} />
              <span>{avg.toFixed(1).replace(".", ",")} · {reviews.length}</span>
            </p>
          ) : null}
        </div>
        <button
          type="button"
          data-testid="share-poster"
          aria-label="Поделиться"
          className="grid h-12 w-16 shrink-0 place-items-center rounded-full"
          onClick={() => setShareOpen(true)}
        >
          <ShareIcon />
        </button>
      </div>
      <p className="mt-3 text-sm leading-6 text-stone-800">{me.bio}</p>
      <div className="mt-3">
        <ValuePills values={me.values} />
      </div>
      <PosterWall userId={ME} />
      <section className="glass mt-5 rounded-[24px] p-4" data-testid="scene-picker">
        <h2 className="text-sm font-semibold text-stone-800">Фон</h2>
        <p className="mt-1 text-sm leading-5 text-stone-700">На весь экран, за карточками. «По событию» меняет его вместе с карточкой.</p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Фон">
          <SceneChip active={state.scene === "auto"} testId="scene-auto" onClick={() => setScene("auto")}>
            По событию
          </SceneChip>
          {SCENES.map((scene) => (
            <SceneChip
              key={scene.id}
              active={state.scene === scene.id}
              testId={`scene-${scene.id}`}
              onClick={() => setScene(scene.id)}
            >
              {scene.label}
            </SceneChip>
          ))}
        </div>
      </section>
      <section className="mt-5" data-testid="favorites">
        <h2 className="text-sm font-semibold text-stone-800">Избранное</h2>
        {state.likedEventIds.length === 0 ? (
          <p className="mt-2 text-sm text-stone-700">Сердце на карточке события сохраняет его здесь.</p>
        ) : (
          <div className="mt-2 space-y-2">
            {state.likedEventIds.map((eventId) => {
              const event = state.events.find((item) => item.id === eventId);
              if (!event) return null;
              return (
                <article key={eventId} className="glass flex items-center gap-2 rounded-[22px] p-3">
                  <button type="button" onClick={() => open({ name: "event", id: eventId })} className="min-w-0 flex-1 text-left">
                    <span className="block truncate font-semibold text-stone-950">{event.title}</span>
                    <span className="block truncate text-sm text-stone-700">{formatWhen(event.startsAt)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLike(eventId)}
                    className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-white px-3 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
                  >
                    Убрать
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <section className="mt-5">
        <h2 className="text-sm font-semibold text-stone-800">Какие события показывать</h2>
        <div className="mt-2">
          <PreferenceEditor />
        </div>
      </section>
      <button
        type="button"
        data-testid="open-builder"
        onClick={() => open({ name: "builder" })}
        className="glass mt-4 w-full rounded-[28px] p-4 text-left"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Конструктор</p>
        <p className="mt-1 text-xl font-semibold text-stone-950">Собрать мероприятие</p>
        <p className="mt-1 text-sm leading-5 text-stone-800">Поход, баня, день рождения, йога, онлайн или настолки. Модули сразу попадут в чат.</p>
        <span className="mt-3 inline-flex h-11 items-center whitespace-nowrap rounded-full bg-stone-900 px-4 text-sm font-semibold text-white">
          Открыть конструктор
        </span>
      </button>
      <section className="mt-6">
        <h2 className="text-sm font-semibold text-stone-800">Истории</h2>
        <div className="mt-2 space-y-2">
          {me.stories.map((story) => {
            const community = state.communities.find((item) => item.id === story.communityId);
            return (
              <article key={story.id} className="glass rounded-[24px] p-4">
                <p className="text-xs font-semibold text-stone-600">{formatDay(`${story.date}T12:00:00+03:00`)}</p>
                <h3 className="mt-1 font-semibold text-stone-950">{story.title}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-800">{story.body}</p>
                {community ? (
                  <button type="button" onClick={() => open({ name: "community", id: community.id })} className="mt-2 whitespace-nowrap text-sm font-semibold text-stone-950 underline decoration-stone-400">
                    {community.name}
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-sm font-semibold text-stone-800">Отзывы</h2>
        <div className="mt-2 space-y-2">
          {reviews.map((review) => (
            <article key={review.id} className="glass rounded-[24px] p-4">
              <div className="flex items-center justify-between gap-2">
                <button type="button" className="truncate text-sm font-semibold text-stone-950" onClick={() => open({ name: "person", id: review.authorId })}>
                  {userById(review.authorId)?.name}
                </button>
                <Stars value={review.stars} />
              </div>
              <p className="mt-1 text-sm leading-6 text-stone-800">{review.text}</p>
            </article>
          ))}
        </div>
      </section>
      <p className="mt-6 text-xs leading-5 text-stone-600">
        {supabaseConfigured ? "Supabase подключён. Схема в supabase/schema.sql." : "Демо на этом устройстве. Supabase можно подключить позже, без платных сервисов."}
      </p>
      <button type="button" onClick={reset} className="bare mt-2 whitespace-nowrap text-xs">
        Сбросить демо
      </button>
    </div>
    {shareOpen ? <ShareSheet user={me} onClose={() => setShareOpen(false)} /> : null}
    </div>
  );
}

function SceneChip({
  active,
  testId,
  onClick,
  children,
}: {
  active: boolean;
  testId: string;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "h-8 whitespace-nowrap rounded-full bg-stone-900 px-2.5 text-[13px] font-semibold text-white"
          : "h-8 whitespace-nowrap rounded-full bg-white px-2.5 text-[13px] font-semibold text-stone-950 ring-1 ring-stone-900/10"
      }
    >
      {children}
    </button>
  );
}

export function PersonScreen({ id }: { id: string }) {
  const { state, blockUser, unblockUser } = useStore();
  const { back, open } = useNav();
  const [menu, setMenu] = useState(false);
  const user = userById(id);
  if (!user) {
    return (
      <div>
        <Header title="Профиль" onBack={back} />
      </div>
    );
  }
  if (id === ME) {
    return (
      <div>
        <Header title={user.name} onBack={back} />
        <div className="px-4">
          <Btn onClick={() => open({ name: "builder" })}>Собрать мероприятие</Btn>
        </div>
      </div>
    );
  }
  const blocked = state.blockedIds.includes(id);
  const reviews = state.reviews.filter((review) => review.targetType === "user" && review.targetId === id);
  const avg = reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : null;
  const led = state.communities.filter((community) => community.organizerId === id);

  return (
    <div className="h-full overflow-y-auto pb-8" data-screen="person">
      <Header
        title={user.name}
        onBack={back}
        action={
          <button
            type="button"
            aria-label="Ещё"
            onClick={() => setMenu((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-full text-lg text-stone-700"
          >
            ⋯
          </button>
        }
      />
      {menu ? (
        <div className="mx-4 mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (blocked) unblockUser(id);
              else blockUser(id);
              setMenu(false);
            }}
            className="whitespace-nowrap rounded-full bg-white/85 px-3 py-2 text-sm text-stone-800 ring-1 ring-stone-900/10"
          >
            {blocked ? "Разблокировать" : "Заблокировать"}
          </button>
        </div>
      ) : null}
      <div className="px-4">
        {blocked ? (
          <div className="glass rounded-[24px] p-4">
            <p className="font-semibold text-stone-950">Профиль скрыт</p>
            <p className="mt-1 text-sm text-stone-700">Вы больше не видите этого человека в подборках.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Avatar user={user} size={64} />
              <div>
                <p className="text-sm text-stone-700">{user.city}</p>
                {avg != null ? (
                  <p className="mt-1 flex items-center gap-2 text-sm text-stone-800">
                    <Stars value={avg} />
                    <span>{avg.toFixed(1).replace(".", ",")}</span>
                  </p>
                ) : (
                  <p className="text-sm text-stone-700">Пока без оценок</p>
                )}
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-stone-800">{user.bio}</p>
            <div className="mt-3">
              <ValuePills values={user.values} />
            </div>
            {led.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {led.map((community) => (
                  <button key={community.id} type="button" onClick={() => open({ name: "community", id: community.id })}>
                    <Badge>{community.name}</Badge>
                  </button>
                ))}
              </div>
            ) : null}
            {user.stories.length > 0 ? (
              <div className="mt-4 space-y-2">
                {user.stories.map((story) => (
                  <article key={story.id} className="glass rounded-[24px] p-4">
                    <h3 className="font-semibold text-stone-950">{story.title}</h3>
                    <p className="mt-1 text-sm text-stone-800">{story.body}</p>
                  </article>
                ))}
              </div>
            ) : null}
            <div className="mt-4 space-y-2">
              {reviews.map((review) => (
                <article key={review.id} className="glass rounded-[24px] p-4 text-sm text-stone-800">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-950">{userById(review.authorId)?.name}</span>
                    <Stars value={review.stars} />
                  </div>
                  <p className="mt-1">{review.text}</p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
