"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, Badge, Btn, Header } from "./ui";
import { useNav } from "./nav";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/demo-data";
import { formatClock } from "@/lib/format";
import { ME } from "@/lib/types";
import type { EventItem, Message } from "@/lib/types";

export function ChatsScreen() {
  const { state, approveCommunity, declineCommunity } = useStore();
  const { open } = useNav();
  const visible = state.chats
    .map((chat) => ({ chat, event: state.events.find((event) => event.id === chat.eventId) }))
    .filter((row): row is { chat: (typeof state.chats)[number]; event: EventItem } => {
      if (!row.event) return false;
      return row.event.attendeeIds.includes(ME) || row.event.organizerId === ME;
    })
    .sort((a, b) => {
      const at = (messages: Message[]) => messages[messages.length - 1]?.at ?? "";
      return at(b.chat.messages).localeCompare(at(a.chat.messages));
    });
  const requests = state.communities.filter((community) => community.organizerId === ME && community.pendingUserIds.length > 0);

  return (
    <div className="h-full overflow-y-auto px-4 pb-6 pt-[max(14px,env(safe-area-inset-top))]" data-screen="chats">
      <div className="photo-label">
        <h1 className="text-[22px] font-semibold text-stone-950">Чаты</h1>
        <p className="mt-1 text-sm text-stone-700">Один чат на событие. Организатор — админ, права можно передать.</p>
      </div>
      {requests.length > 0 ? (
        <section className="mt-4 space-y-2">
          <h2 className="text-sm font-semibold text-stone-800">Заявки в сообщества</h2>
          {requests.flatMap((community) =>
            community.pendingUserIds.map((userId) => {
              const user = userById(userId);
              if (!user) return null;
              return (
                <article key={`${community.id}-${userId}`} className="glass rounded-[24px] p-3">
                  <p className="text-sm text-stone-800">
                    <span className="font-semibold text-stone-950">{user.name}</span> хочет в «{community.name}»
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Btn className="h-9" onClick={() => approveCommunity(community.id, userId)}>
                      Принять
                    </Btn>
                    <Btn variant="ghost" className="h-9" onClick={() => declineCommunity(community.id, userId)}>
                      Отклонить
                    </Btn>
                  </div>
                </article>
              );
            }),
          )}
        </section>
      ) : null}
      <div className="mt-4 space-y-2">
        {visible.map(({ chat, event }) => {
          const last = [...chat.messages].reverse().find((message) => message.kind === "text" || message.kind === "system" || message.kind === "join-request");
          const preview =
            last?.kind === "text" ? last.text : last?.kind === "system" ? last.text : last?.kind === "join-request" ? "Заявка на участие" : "Модули встречи";
          const pendingJoin = chat.messages.some((message) => message.kind === "join-request" && message.status === "pending");
          return (
            <button
              key={chat.id}
              type="button"
              onClick={() => open({ name: "chat", chatId: chat.id })}
              className="glass flex w-full items-center gap-3 rounded-[24px] p-3 text-left"
            >
              <ArtDot event={event} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold text-stone-950">{event.title}</span>
                  {pendingJoin && chat.adminId === ME ? <Badge tone="closed">заявка</Badge> : null}
                </span>
                <span className="mt-0.5 block truncate text-sm text-stone-700">{preview}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ArtDot({ event }: { event: EventItem }) {
  return <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: event.art.gradient }}>{event.art.emoji}</span>;
}

export function ChatThread({ chatId }: { chatId: string }) {
  const { state, send, vote, togglePaid, toggleCheck, transferAdmin, approveEvent, declineEvent } = useStore();
  const { back, open } = useNav();
  const [text, setText] = useState("");
  const [transfer, setTransfer] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const chat = state.chats.find((item) => item.id === chatId);
  const event = state.events.find((item) => item.id === chat?.eventId);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat?.messages.length]);
  if (!chat || !event) {
    return (
      <div>
        <Header title="Чат" onBack={back} />
      </div>
    );
  }
  const admin = userById(chat.adminId);
  const iAmAdmin = chat.adminId === ME;
  const canWrite = event.attendeeIds.includes(ME);

  return (
    <div className="flex h-full flex-col" data-screen="chat">
      <Header
        title={event.title}
        subtitle={admin ? `админ · ${admin.name}` : undefined}
        onBack={back}
        action={
          iAmAdmin ? (
            <Btn variant="ghost" className="h-9 px-3" onClick={() => setTransfer((value) => !value)}>
              Права
            </Btn>
          ) : null
        }
      />
      {transfer ? (
        <div className="mx-4 mb-2 glass rounded-[20px] p-3">
          <p className="text-sm font-semibold text-stone-950">Передать права администратора</p>
          <div className="mt-2 space-y-2">
            {event.attendeeIds
              .filter((userId) => userId !== ME)
              .map((userId) => {
                const user = userById(userId);
                if (!user) return null;
                return (
                  <div key={userId} className="flex items-center gap-2">
                    <Avatar user={user} size={32} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-950">{user.name}</span>
                    <Btn
                      className="h-9 px-3"
                      onClick={() => {
                        transferAdmin(chat.id, userId);
                        setTransfer(false);
                      }}
                    >
                      Передать
                    </Btn>
                  </div>
                );
              })}
          </div>
        </div>
      ) : null}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-3">
        {chat.messages.map((message) => (
          <MessageView
            key={message.id}
            message={message}
            event={event}
            iAmAdmin={iAmAdmin}
            onVote={(optionId) => vote(event.id, optionId)}
            onPaid={() => togglePaid(event.id)}
            onCheck={(itemId) => toggleCheck(event.id, itemId)}
            onApprove={() => {
              if (message.kind === "join-request") approveEvent(event.id, message.userId);
            }}
            onDecline={() => {
              if (message.kind === "join-request") declineEvent(event.id, message.userId);
            }}
            onPerson={(userId) => open({ name: "person", id: userId })}
          />
        ))}
        <div ref={endRef} />
      </div>
      <form
        className="flex gap-2 px-4 pb-[max(12px,env(safe-area-inset-bottom))]"
        onSubmit={(submit) => {
          submit.preventDefault();
          send(chat.id, text);
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(input) => setText(input.target.value)}
          placeholder={canWrite ? "Сообщение" : "Чат откроется после участия"}
          disabled={!canWrite}
          className="h-11 min-w-0 flex-1 rounded-full bg-white/85 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10 placeholder:text-stone-500"
        />
        <Btn type="submit" disabled={!canWrite || !text.trim()}>
          Отправить
        </Btn>
      </form>
    </div>
  );
}

function MessageView({
  message,
  event,
  iAmAdmin,
  onVote,
  onPaid,
  onCheck,
  onApprove,
  onDecline,
  onPerson,
}: {
  message: Message;
  event: EventItem;
  iAmAdmin: boolean;
  onVote: (optionId: string) => void;
  onPaid: () => void;
  onCheck: (itemId: string) => void;
  onApprove: () => void;
  onDecline: () => void;
  onPerson: (userId: string) => void;
}) {
  if (message.kind === "system") {
    return <p className="px-4 text-center text-xs font-medium text-stone-700">{message.text}</p>;
  }
  if (message.kind === "text") {
    const mine = message.authorId === ME;
    const author = userById(message.authorId);
    return (
      <div className={mine ? "flex justify-end" : "flex justify-start"}>
        <div className={mine ? "max-w-[80%] rounded-[20px] bg-stone-900 px-3 py-2 text-white" : "glass max-w-[80%] rounded-[20px] px-3 py-2"}>
          {!mine && author ? (
            <button type="button" onClick={() => onPerson(author.id)} className="text-xs font-semibold text-stone-700">
              {author.name}
            </button>
          ) : null}
          <p className="text-sm leading-5">{message.text}</p>
          <p className={mine ? "mt-1 text-[10px] text-white/80" : "mt-1 text-[10px] text-stone-600"}>{formatClock(message.at)}</p>
        </div>
      </div>
    );
  }
  if (message.kind === "join-request") {
    const user = userById(message.userId);
    return (
      <article className="glass rounded-[22px] p-3">
        <p className="text-sm text-stone-800">
          <button type="button" className="font-semibold text-stone-950" onClick={() => user && onPerson(user.id)}>
            {user?.name ?? "Участник"}
          </button>{" "}
          просит пустить на встречу
        </p>
        {message.status === "pending" && iAmAdmin ? (
          <div className="mt-2 flex gap-2">
            <Btn className="h-9" onClick={onApprove}>
              Принять
            </Btn>
            <Btn variant="ghost" className="h-9" onClick={onDecline}>
              Отклонить
            </Btn>
          </div>
        ) : (
          <div className="mt-2">
            <Badge tone={message.status === "approved" ? "open" : message.status === "declined" ? "neutral" : "closed"}>
              {message.status === "approved" ? "Принято" : message.status === "declined" ? "Отклонено" : "Ждёт решения"}
            </Badge>
          </div>
        )}
      </article>
    );
  }
  if (message.kind === "poll" && event.poll) {
    const total = event.poll.options.reduce((sum, option) => sum + option.voterIds.length, 0);
    return (
      <article className="glass rounded-[22px] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Опрос</p>
        <p className="mt-1 font-semibold text-stone-950">{event.poll.question}</p>
        <div className="mt-2 space-y-2">
          {event.poll.options.map((option) => {
            const mine = option.voterIds.includes(ME);
            return (
              <button
                key={option.id}
                type="button"
                onClick={onVote.bind(null, option.id)}
                className={
                  mine
                    ? "flex h-11 w-full items-center justify-between whitespace-nowrap rounded-full bg-stone-900 px-4 text-sm font-semibold text-white"
                    : "flex h-11 w-full items-center justify-between whitespace-nowrap rounded-full bg-white px-4 text-sm font-semibold text-stone-950 ring-1 ring-stone-900/10"
                }
              >
                <span className="truncate">{option.label}</span>
                <span>
                  {option.voterIds.length}
                  {total ? ` · ${Math.round((option.voterIds.length / total) * 100)}%` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </article>
    );
  }
  if (message.kind === "expenses" && event.expenses) {
    const people = Math.max(1, event.attendeeIds.length);
    const share = Math.ceil(event.expenses.total / people);
    const paid = event.expenses.paidUserIds.includes(ME);
    return (
      <article className="glass rounded-[22px] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Калькулятор расходов</p>
        <p className="mt-1 font-semibold text-stone-950">{event.expenses.title}</p>
        <p className="text-sm text-stone-800">
          {event.expenses.total} ₽ · по {share} ₽ · отметили {event.expenses.paidUserIds.length} из {people}
        </p>
        <Btn className="mt-2 h-9" variant={paid ? "ghost" : "primary"} onClick={onPaid}>
          {paid ? "Отмечено" : "Я перевёл"}
        </Btn>
      </article>
    );
  }
  if (message.kind === "checklist" && event.checklist) {
    return (
      <article className="glass rounded-[22px] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Чек-лист</p>
        <div className="mt-2 space-y-2">
          {event.checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onCheck(item.id)}
              className="flex w-full items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-left text-sm font-medium text-stone-950"
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-stone-900 text-xs text-white">{item.done ? "✓" : ""}</span>
              <span className={item.done ? "text-stone-600 line-through" : ""}>{item.label}</span>
            </button>
          ))}
        </div>
      </article>
    );
  }
  return null;
}
