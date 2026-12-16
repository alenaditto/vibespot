"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Navigation, useNav } from "./nav";
import { StoreProvider, useStore } from "@/lib/store";
import { DiscoverScreen } from "./Discover";
import { CommunitiesScreen, CommunityCreate, CommunityDetail } from "./Communities";
import { EventsScreen } from "./Events";
import { EventDetail, ReviewScreen } from "./EventDetail";
import { ChatThread, ChatsScreen } from "./Chats";
import { PersonScreen, ProfileScreen } from "./Profile";
import { PosterScreen } from "./Poster";
import { BuilderScreen } from "./Builder";
import { withBase } from "@/lib/base-path";
import { homeDeck } from "@/lib/home-deck";
import { eventIdFromHash, userIdFromHash } from "@/lib/share";
import { DEFAULT_SCENE, sceneForEvent } from "@/lib/scenes";
import type { SceneId, TabId } from "@/lib/types";
import { ReportSceneProvider, SceneBackdrop } from "./SceneBackdrop";

export function App() {
  return (
    <StoreProvider>
      <Navigation>
        <Frame />
      </Navigation>
    </StoreProvider>
  );
}

function Frame() {
  const nav = useNav();
  const { toast, state } = useStore();
  const [hint, setHint] = useState<SceneId | null>(null);
  const scene = useMemo(() => {
    if (state.scene !== "auto") return state.scene;
    if (hint) return hint;
    const top = homeDeck(state, [], Date.now())[0];
    return top ? sceneForEvent(top) : DEFAULT_SCENE;
  }, [state, hint]);
  const showTabs = !nav.screen || nav.screen.name === "builder";
  const navRef = useRef(nav);
  navRef.current = nav;

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(withBase("/sw.js"), { scope: withBase("/") }).catch(() => undefined);
  }, []);

  useEffect(() => {
    function openFromHash() {
      const userId = userIdFromHash(window.location.hash);
      const eventId = eventIdFromHash(window.location.hash);
      if (userId) navRef.current.showPoster(userId);
      else if (eventId) navRef.current.showEvent(eventId);
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  let content = <DiscoverScreen />;
  if (!nav.screen) {
    if (nav.tab === "communities") content = <CommunitiesScreen />;
    else if (nav.tab === "events") content = <EventsScreen />;
    else if (nav.tab === "chats") content = <ChatsScreen />;
    else if (nav.tab === "profile") content = <ProfileScreen />;
    else content = <DiscoverScreen />;
  } else if (nav.screen.name === "community") content = <CommunityDetail id={nav.screen.id} />;
  else if (nav.screen.name === "community-create") content = <CommunityCreate />;
  else if (nav.screen.name === "event") content = <EventDetail key={nav.screen.id} id={nav.screen.id} />;
  else if (nav.screen.name === "chat") content = <ChatThread chatId={nav.screen.chatId} />;
  else if (nav.screen.name === "person") content = <PersonScreen id={nav.screen.id} />;
  else if (nav.screen.name === "builder") content = <BuilderScreen />;
  else if (nav.screen.name === "poster") content = <PosterScreen userId={nav.screen.userId} />;
  else content = <ReviewScreen eventId={nav.screen.eventId} />;

  return (
    <ReportSceneProvider onScene={setHint}>
    <div className="relative min-h-dvh" data-scene={scene} data-scene-choice={state.scene}>
      <SceneBackdrop scene={scene} />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[430px] md:items-center md:py-3">
        <div className="relative h-dvh w-full overflow-hidden md:h-[min(920px,calc(100dvh-1.5rem))] md:rounded-[32px] md:shadow-[0_24px_80px_rgba(12,8,16,0.45)] md:ring-1 md:ring-white/70">
          <div className="on-photo relative z-10 flex h-full min-h-0 flex-col">
            {toast ? (
              <div
                data-testid="toast"
                className="pointer-events-none absolute bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-950 shadow-lg ring-1 ring-stone-900/10"
              >
                {toast}
              </div>
            ) : null}
            <div className="min-h-0 flex-1">{content}</div>
            {showTabs ? <TabBar tab={nav.tab} onTab={nav.setTab} /> : null}
          </div>
        </div>
      </div>
    </div>
    </ReportSceneProvider>
  );
}

function TabBar({ tab, onTab }: { tab: TabId; onTab: (tab: TabId) => void }) {
  const { state } = useStore();
  const pending =
    state.communities.some((community) => community.organizerId === "alena" && community.pendingUserIds.length > 0) ||
    state.chats.some(
      (chat) =>
        chat.adminId === "alena" && chat.messages.some((message) => message.kind === "join-request" && message.status === "pending"),
    );
  const tabs: { id: TabId; label: string; icon: typeof IconHome }[] = [
    { id: "home", label: "Главная", icon: IconHome },
    { id: "communities", label: "Сообщества", icon: IconPeople },
    { id: "events", label: "События", icon: IconCal },
    { id: "chats", label: "Чаты", icon: IconChat },
    { id: "profile", label: "Профиль", icon: IconUser },
  ];
  return (
    <nav className="tab-bar grid shrink-0 grid-cols-5 bg-transparent px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-1">
      {tabs.map((item) => {
        const active = tab === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            data-tab={item.id}
            onClick={() => onTab(item.id)}
            aria-current={active ? "page" : undefined}
            className="relative flex flex-col items-center gap-0.5 bg-transparent py-1"
          >
            <Icon />
            <span className="whitespace-nowrap text-[10px] leading-none">{item.label}</span>
            {item.id === "chats" && pending ? <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-amber-700" /> : null}
          </button>
        );
      })}
    </nav>
  );
}

function IconHome() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M4 11.2 12 4l8 7.2" />
      <path d="M7 10.2V20h10v-9.8" />
    </svg>
  );
}
function IconPeople() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="9" r="3" />
      <circle cx="16" cy="10" r="2.4" />
      <path d="M4.5 19c.6-2.4 2.4-3.8 4.5-3.8s3.9 1.4 4.5 3.8" />
      <path d="M14 15.2c1.6 0 3 .8 3.6 2.8" />
    </svg>
  );
}
function IconCal() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3.5V7M16 3.5V7M4 10h16" />
    </svg>
  );
}
function IconChat() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 17.5 4 20V7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v7a2.5 2.5 0 0 1-2.5 2.5H6Z" />
    </svg>
  );
}
function IconUser() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="9" r="3.2" />
      <path d="M6 19.2c.8-2.6 2.8-4 6-4s5.2 1.4 6 4" />
    </svg>
  );
}
