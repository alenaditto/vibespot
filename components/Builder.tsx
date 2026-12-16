"use client";

import { useState } from "react";
import { Btn, Header } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { SPOTS } from "@/lib/places";
import type { EventDraft, TemplateId } from "@/lib/types";

interface Template {
  id: TemplateId;
  label: string;
  emoji: string;
  title: string;
  description: string;
  placeMode: EventDraft["placeMode"];
  placeId?: string;
  poll: boolean;
  expenses: boolean;
  checklist: boolean;
  pollQuestion: string;
  pollOptions: string[];
  expenseTitle: string;
  expenseTotal: number;
  checklistItems: string[];
  wishlist: string[];
  address?: string;
}

const TEMPLATES: Template[] = [
  {
    id: "pohod",
    label: "Поход",
    emoji: "🌲",
    title: "Лесной выход",
    description: "Спокойный темп, без алкоголя. Возвращаемся к метро засветло.",
    placeMode: "place",
    placeId: "bitza",
    poll: true,
    expenses: false,
    checklist: true,
    pollQuestion: "Откуда выходим?",
    pollOptions: ["От метро", "С парковки", "Подстроюсь"],
    expenseTitle: "Электричка и чай",
    expenseTotal: 900,
    checklistItems: ["Вода", "Сидушка", "Тёплый слой"],
    wishlist: [],
  },
  {
    id: "banya",
    label: "Баня",
    emoji: "🔥",
    title: "Вечер в парной",
    description: "Небольшая компания, веники и чай после. В парной без алкоголя.",
    placeMode: "place",
    placeId: "sanduny",
    poll: false,
    expenses: true,
    checklist: true,
    pollQuestion: "Какой пар?",
    pollOptions: ["Мягкий", "Погорячее", "Как получится"],
    expenseTitle: "Веники и чай",
    expenseTotal: 2400,
    checklistItems: ["Простыни", "Веники", "Чай"],
    wishlist: [],
  },
  {
    id: "birthday",
    label: "День рождения",
    emoji: "🎂",
    title: "День рождения",
    description: "Камерный праздник. Список желаний гости разбирают тайно от именинника.",
    placeMode: "place",
    placeId: "gorky",
    poll: false,
    expenses: false,
    checklist: true,
    pollQuestion: "Во сколько удобно?",
    pollOptions: ["К шести", "К семи", "Позже"],
    expenseTitle: "Торт",
    expenseTotal: 3200,
    checklistItems: ["Торт", "Гирлянда", "Плейлист"],
    wishlist: ["Книга", "Тёплый плед"],
    address: "Домашний адрес скажем в чате гостям",
  },
  {
    id: "yoga",
    label: "Йога",
    emoji: "🧘",
    title: "Тихая практика",
    description: "Короткая встреча без музыки из колонки и без алкоголя после.",
    placeMode: "place",
    placeId: "sparrow",
    poll: false,
    expenses: false,
    checklist: true,
    pollQuestion: "Где стелим?",
    pollOptions: ["На крыше", "Под навесом", "Как будет погода"],
    expenseTitle: "Чай",
    expenseTotal: 400,
    checklistItems: ["Коврики", "Плед", "Вода"],
    wishlist: [],
  },
  {
    id: "online",
    label: "Онлайн-встреча",
    emoji: "🍵",
    title: "Онлайн-чай",
    description: "Созваниваемся на час. Камеру можно не включать.",
    placeMode: "online",
    poll: true,
    expenses: false,
    checklist: false,
    pollQuestion: "Как вам удобнее?",
    pollOptions: ["С камерой", "Только голос", "Можно текстом"],
    expenseTitle: "",
    expenseTotal: 0,
    checklistItems: [],
    wishlist: [],
  },
  {
    id: "nastolki",
    label: "Настолки",
    emoji: "🎲",
    title: "Партия за столом",
    description: "Одна длинная игра и чай. Правила объясним заново.",
    placeMode: "place",
    placeId: "arbat",
    poll: true,
    expenses: false,
    checklist: true,
    pollQuestion: "Во что играем?",
    pollOptions: ["Длинная стратегия", "Короткие партии", "Как решат за столом"],
    expenseTitle: "Чай и снеки",
    expenseTotal: 1200,
    checklistItems: ["Игра", "Стулья", "Чай"],
    wishlist: [],
  },
];

export function BuilderScreen() {
  const template = TEMPLATES[0];
  const [draft, setDraft] = useState(() => fromTemplate(template));
  const [when, setWhen] = useState("2026-12-28T12:00");
  const { createEvent } = useStore();
  const { back, open } = useNav();
  const selected = TEMPLATES.find((item) => item.id === draft.template) ?? TEMPLATES[0];
  const wishes = draft.wishlist.map((item) => item.trim()).filter(Boolean);
  const canCreate = draft.title.trim().length > 1 && when.length > 0 && (draft.template !== "birthday" || wishes.length > 0);

  return (
    <div className="h-full overflow-y-auto pb-4" data-screen="builder" data-testid="event-builder">
      <Header title="Собрать мероприятие" subtitle="Алёна · профиль" onBack={back} />
      <div className="space-y-4 px-4">
        <div className="grid grid-cols-3 gap-2">
          {TEMPLATES.map((item) => {
            const active = item.id === draft.template;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDraft(fromTemplate(item))}
                className={
                  active
                    ? "flex h-16 flex-col items-center justify-center whitespace-nowrap rounded-2xl bg-stone-900 text-xs font-semibold text-white"
                    : "flex h-16 flex-col items-center justify-center whitespace-nowrap rounded-2xl bg-white/85 text-xs font-semibold text-stone-950 ring-1 ring-stone-900/10"
                }
              >
                <span className="text-lg leading-none">{item.emoji}</span>
                {item.label}
              </button>
            );
          })}
        </div>
        <label className="block">
          <span className="text-xs font-semibold text-stone-700">Название</span>
          <input
            value={draft.title}
            onChange={(input) => setDraft({ ...draft, title: input.target.value })}
            className="mt-1 h-11 w-full rounded-full bg-white/85 px-4 text-sm font-medium text-stone-950 outline-none ring-1 ring-stone-900/10"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-stone-700">Дата и время, Москва</span>
          <input
            type="datetime-local"
            value={when}
            onChange={(input) => setWhen(input.target.value)}
            className="mt-1 h-11 w-full rounded-full bg-white/85 px-4 text-sm font-medium text-stone-950 outline-none ring-1 ring-stone-900/10"
          />
        </label>
        <div>
          <p className="text-xs font-semibold text-stone-700">Формат</p>
          <div className="mt-1 grid grid-cols-3 gap-2">
            <Seg active={draft.listing === "open"} onClick={() => setDraft({ ...draft, listing: "open", open: true })}>
              Открытое
            </Seg>
            <Seg active={draft.listing === "closed"} onClick={() => setDraft({ ...draft, listing: "closed", open: false })}>
              Закрытое
            </Seg>
            <Seg active={draft.listing === "hidden"} onClick={() => setDraft({ ...draft, listing: "hidden", open: false })}>
              Скрытое
            </Seg>
          </div>
          {draft.listing === "closed" ? <p className="mt-1 text-xs text-stone-700">На афише видно. Гости попадут в чат после заявки.</p> : null}
          {draft.listing === "hidden" ? <p className="mt-1 text-xs text-stone-700">Только вы видите эту встречу в своём профиле.</p> : null}
          {draft.listing === "open" ? <p className="mt-1 text-xs text-stone-700">На афише видно. Прийти может каждый.</p> : null}
        </div>
        <div>
          <p className="text-xs font-semibold text-stone-700">Точка на карте</p>
          <div className="mt-1 grid grid-cols-3 gap-2">
            <Seg active={draft.placeMode === "none"} onClick={() => setDraft({ ...draft, placeMode: "none" })}>
              Без точки
            </Seg>
            <Seg active={draft.placeMode === "place"} onClick={() => setDraft({ ...draft, placeMode: "place", placeId: draft.placeId || selected.placeId })}>
              На карте
            </Seg>
            <Seg active={draft.placeMode === "online"} onClick={() => setDraft({ ...draft, placeMode: "online" })}>
              Онлайн
            </Seg>
          </div>
          {draft.placeMode === "place" ? (
            <select
              value={draft.placeId ?? ""}
              onChange={(input) => setDraft({ ...draft, placeId: input.target.value })}
              className="mt-2 h-11 w-full rounded-full bg-white/85 px-4 text-sm font-medium text-stone-950 outline-none ring-1 ring-stone-900/10"
            >
              {SPOTS.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.label} · м. {spot.metro}
                </option>
              ))}
            </select>
          ) : null}
        </div>
        {draft.template === "birthday" ? (
          <div className="glass rounded-[24px] p-4">
            <p className="font-semibold text-stone-950">Тайный вишлист</p>
            <p className="mt-1 text-sm leading-5 text-stone-800">
              По умолчанию именинник не видит, кто занял подарок и какие уже разобрали.
            </p>
            <label className="mt-3 block text-xs font-semibold text-stone-700">
              Адрес для гостей
              <input
                value={draft.address ?? ""}
                onChange={(input) => setDraft({ ...draft, address: input.target.value })}
                className="mt-1 h-11 w-full rounded-full bg-white/90 px-4 text-sm font-medium text-stone-950 outline-none ring-1 ring-stone-900/10"
              />
            </label>
            <div className="mt-3 space-y-2">
              {draft.wishlist.map((wish, index) => (
                <input
                  key={index}
                  value={wish}
                  onChange={(input) => {
                    const wishlist = draft.wishlist.slice();
                    wishlist[index] = input.target.value;
                    setDraft({ ...draft, wishlist });
                  }}
                  placeholder="Желание"
                  className="h-11 w-full rounded-full bg-white/90 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
                />
              ))}
            </div>
            <Btn
              variant="ghost"
              className="mt-2 h-9"
              onClick={() => setDraft({ ...draft, wishlist: [...draft.wishlist, ""] })}
            >
              Добавить желание
            </Btn>
          </div>
        ) : null}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-stone-700">Модули в чат</p>
          <Module
            title="Опрос"
            on={draft.modules.poll}
            onToggle={() => setDraft({ ...draft, modules: { ...draft.modules, poll: !draft.modules.poll } })}
          />
          {draft.modules.poll ? (
            <div className="space-y-2 pl-1">
              <input
                value={draft.pollQuestion}
                onChange={(input) => setDraft({ ...draft, pollQuestion: input.target.value })}
                className="h-11 w-full rounded-full bg-white/85 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
              />
              {draft.pollOptions.map((option, index) => (
                <input
                  key={index}
                  value={option}
                  onChange={(input) => {
                    const pollOptions = draft.pollOptions.slice();
                    pollOptions[index] = input.target.value;
                    setDraft({ ...draft, pollOptions });
                  }}
                  className="h-10 w-full rounded-full bg-white/85 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
                />
              ))}
            </div>
          ) : null}
          <Module
            title="Калькулятор расходов"
            on={draft.modules.expenses}
            onToggle={() => setDraft({ ...draft, modules: { ...draft.modules, expenses: !draft.modules.expenses } })}
          />
          {draft.modules.expenses ? (
            <div className="flex gap-2">
              <input
                value={draft.expenseTitle}
                onChange={(input) => setDraft({ ...draft, expenseTitle: input.target.value })}
                className="h-11 min-w-0 flex-1 rounded-full bg-white/85 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
              />
              <input
                type="number"
                value={draft.expenseTotal}
                onChange={(input) => setDraft({ ...draft, expenseTotal: Number(input.target.value) })}
                className="h-11 w-24 rounded-full bg-white/85 px-3 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
              />
            </div>
          ) : null}
          <Module
            title="Чек-лист"
            on={draft.modules.checklist}
            onToggle={() => setDraft({ ...draft, modules: { ...draft.modules, checklist: !draft.modules.checklist } })}
          />
          {draft.modules.checklist ? (
            <div className="space-y-2">
              {draft.checklistItems.map((item, index) => (
                <input
                  key={index}
                  value={item}
                  onChange={(input) => {
                    const checklistItems = draft.checklistItems.slice();
                    checklistItems[index] = input.target.value;
                    setDraft({ ...draft, checklistItems });
                  }}
                  className="h-10 w-full rounded-full bg-white/85 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10"
                />
              ))}
            </div>
          ) : null}
        </div>
        <Btn
          disabled={!canCreate}
          onClick={() => {
            const startsAt = new Date(`${when}:00+03:00`).toISOString();
            const id = createEvent({ ...draft, description: selected.description, startsAt });
            open({ name: "event", id });
          }}
        >
          Создать встречу
        </Btn>
      </div>
    </div>
  );
}

function fromTemplate(template: Template): EventDraft {
  return {
    template: template.id,
    title: template.title,
    description: template.description,
    open: template.id !== "banya",
    listing: template.id === "banya" ? "closed" : "open",
    startsAt: "",
    placeMode: template.placeMode,
    placeId: template.placeId,
    address: template.address,
    modules: { poll: template.poll, expenses: template.expenses, checklist: template.checklist },
    pollQuestion: template.pollQuestion,
    pollOptions: template.pollOptions.slice(),
    expenseTitle: template.expenseTitle,
    expenseTotal: template.expenseTotal,
    checklistItems: template.checklistItems.slice(),
    wishlist: template.wishlist.slice(),
  };
}

function Seg({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "h-10 whitespace-nowrap rounded-full bg-stone-900 px-2 text-sm font-semibold text-white"
          : "h-10 whitespace-nowrap rounded-full bg-white/85 px-2 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
      }
    >
      {children}
    </button>
  );
}

function Module({ title, on, onToggle }: { title: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="glass flex h-12 w-full items-center justify-between rounded-2xl px-3 text-left"
    >
      <span className="whitespace-nowrap text-sm font-semibold text-stone-950">{title}</span>
      <span className={on ? "whitespace-nowrap rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white" : "whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-semibold text-stone-950 ring-1 ring-stone-900/10"}>
        {on ? "В чате" : "Выкл"}
      </span>
    </button>
  );
}
