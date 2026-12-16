"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { TabId } from "@/lib/types";

export type Screen =
  | { name: "community"; id: string }
  | { name: "community-create" }
  | { name: "event"; id: string }
  | { name: "chat"; chatId: string }
  | { name: "person"; id: string }
  | { name: "builder" }
  | { name: "review"; eventId: string }
  | { name: "poster"; userId: string };

interface NavApi {
  tab: TabId;
  screen?: Screen;
  open: (screen: Screen) => void;
  back: () => void;
  setTab: (tab: TabId) => void;
  showEvent: (id: string) => void;
  showPoster: (userId: string) => void;
}

const Ctx = createContext<NavApi | null>(null);

export function Navigation({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<TabId>("home");
  const [stack, setStack] = useState<Screen[]>([]);
  const api = useMemo<NavApi>(
    () => ({
      tab,
      screen: stack[stack.length - 1],
      open: (screen) => setStack((prev) => [...prev, screen]),
      back: () => {
        setStack((prev) => prev.slice(0, -1));
        if (window.location.hash.startsWith("#u=") || window.location.hash.startsWith("#event=")) {
          window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
        }
      },
      setTab: (next) => {
        setTabState(next);
        setStack([]);
      },
      showEvent: (id: string) => {
        setTabState("events");
        setStack([{ name: "event", id }]);
      },
      showPoster: (userId: string) => {
        setTabState("home");
        setStack([{ name: "poster", userId }]);
      },
    }),
    [tab, stack],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useNav(): NavApi {
  const value = useContext(Ctx);
  if (!value) throw new Error("useNav outside provider");
  return value;
}
