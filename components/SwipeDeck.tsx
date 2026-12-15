"use client";

import { useRef, useState, type ReactNode, type RefObject } from "react";

interface Item {
  id: string;
}

export function SwipeDeck<T extends Item>({
  items,
  onSwipe,
  onOpen,
  renderCard,
  renderActions,
}: {
  items: T[];
  onSwipe: (item: T, dir: "left" | "right") => void;
  onOpen?: (item: T) => void;
  renderCard: (item: T, dragX: number) => ReactNode;
  renderActions: (item: T, launch: (dir: "left" | "right") => void) => ReactNode;
}) {
  const top = items[0];
  const launchRef = useRef<(dir: "left" | "right") => void>(() => undefined);
  if (!top) return null;
  const behind = items.slice(1, 3);

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="swipe-deck">
      <div className="relative min-h-0 flex-1" style={{ perspective: 1100 }}>
        {behind.map((item, index) => (
          <div
            key={item.id}
            className="absolute inset-x-4 bottom-3 top-4"
            style={{
              transform: `rotate(${index === 0 ? 2.4 : -2.2}deg) translateY(${12 + index * 8}px) scale(${0.965 - index * 0.02})`,
              zIndex: 2 - index,
            }}
          >
            <div className="pointer-events-none h-full">{renderCard(item, 0)}</div>
          </div>
        ))}
        <DraggableCard
          key={top.id}
          launchRef={launchRef}
          onCommit={(dir) => onSwipe(top, dir)}
          onOpen={onOpen ? () => onOpen(top) : undefined}
        >
          {(dragX) => renderCard(top, dragX)}
        </DraggableCard>
      </div>
      <div className="flex gap-2 px-4 pb-1 pt-3">{renderActions(top, (dir) => launchRef.current(dir))}</div>
    </div>
  );
}

function DraggableCard({
  children,
  onCommit,
  onOpen,
  launchRef,
}: {
  children: (dragX: number) => ReactNode;
  onCommit: (dir: "left" | "right") => void;
  onOpen?: () => void;
  launchRef: RefObject<(dir: "left" | "right") => void>;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const start = useRef({ x: 0, y: 0, moved: 0 });
  const committed = useRef(false);

  function launch(dir: "left" | "right") {
    if (leaving || committed.current) return;
    setDragging(false);
    setLeaving(dir);
    setOffset({ x: dir === "right" ? 480 : -480, y: 28 });
  }
  launchRef.current = launch;

  const rot = Math.max(-14, Math.min(14, offset.x / 16));
  const tiltY = Math.max(-18, Math.min(18, offset.x / 14));
  const tiltX = Math.max(-8, Math.min(8, -offset.y / 12));

  return (
    <div
      className="absolute inset-0 z-10 px-3 pt-1"
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rot}deg) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
        transition: dragging
          ? "none"
          : leaving
            ? "transform 420ms cubic-bezier(.4,0,.2,1)"
            : "transform 520ms cubic-bezier(.17,1.35,.4,1)",
        touchAction: "none",
      }}
      onPointerDown={(event) => {
        if (leaving) return;
        if ((event.target as HTMLElement).closest("[data-stop-swipe]")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY, moved: 0 };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (!dragging || leaving) return;
        const x = event.clientX - start.current.x;
        const y = (event.clientY - start.current.y) * 0.28;
        start.current.moved = Math.max(start.current.moved, Math.abs(x) + Math.abs(y));
        setOffset({ x, y });
      }}
      onPointerUp={() => {
        if (!dragging || leaving) return;
        setDragging(false);
        if (offset.x > 108) launch("right");
        else if (offset.x < -108) launch("left");
        else {
          setOffset({ x: 0, y: 0 });
          if (start.current.moved < 8) onOpen?.();
        }
      }}
      onPointerCancel={() => {
        setDragging(false);
        if (!leaving) setOffset({ x: 0, y: 0 });
      }}
      onTransitionEnd={(event) => {
        if (event.propertyName !== "transform" || event.target !== event.currentTarget) return;
        if (!leaving || committed.current) return;
        committed.current = true;
        onCommit(leaving);
      }}
    >
      {children(offset.x)}
    </div>
  );
}
