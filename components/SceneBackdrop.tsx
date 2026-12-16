"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { withBase } from "@/lib/base-path";
import { SCENES, type SceneMeta } from "@/lib/scenes";
import type { SceneId } from "@/lib/types";

const ReportSceneContext = createContext<(scene: SceneId) => void>(() => undefined);

export function ReportSceneProvider({
  onScene,
  children,
}: {
  onScene: (scene: SceneId) => void;
  children: ReactNode;
}) {
  return <ReportSceneContext.Provider value={onScene}>{children}</ReportSceneContext.Provider>;
}

export function useReportScene(): (scene: SceneId) => void {
  return useContext(ReportSceneContext);
}

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return reduce;
}

/** Full-viewport photo or looping video behind the app. */
export function SceneBackdrop({ scene }: { scene: SceneId }) {
  const reduceMotion = usePrefersReducedMotion();
  return (
    <div className="scene-stage" aria-hidden data-testid="scene-backdrop" data-scene={scene}>
      {SCENES.map((item) => (
        <SceneLayer key={item.id} item={item} active={item.id === scene} reduceMotion={reduceMotion} />
      ))}
    </div>
  );
}

function SceneLayer({ item, active, reduceMotion }: { item: SceneMeta; active: boolean; reduceMotion: boolean }) {
  const playVideo = Boolean(item.video) && !reduceMotion;
  return (
    <div className={active ? "scene-layer is-active" : "scene-layer"} data-scene-layer={item.id}>
      {playVideo ? <CityVideo src={withBase(item.video!)} poster={withBase(item.jpg)} active={active} /> : <Still item={item} />}
    </div>
  );
}

function Still({ item }: { item: SceneMeta }) {
  if (!item.webp.endsWith(".webp")) {
    return <img src={withBase(item.jpg)} alt="" draggable={false} />;
  }
  return (
    <picture>
      <source srcSet={withBase(item.webp)} type="image/webp" />
      <img src={withBase(item.jpg)} alt="" draggable={false} />
    </picture>
  );
}

function CityVideo({ src, poster, active }: { src: string; poster: string; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [autoplay, setAutoplay] = useState<"pending" | "playing" | "failed">("pending");

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    if (!active) {
      video.pause();
      return;
    }
    const played = video.play();
    if (!played) {
      setAutoplay("playing");
      return;
    }
    played.then(() => setAutoplay("playing")).catch(() => setAutoplay("failed"));
  }, [active]);

  return (
    <video
      ref={ref}
      data-testid="city-video"
      data-autoplay={autoplay}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
    />
  );
}
