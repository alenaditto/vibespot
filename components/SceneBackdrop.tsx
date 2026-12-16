"use client";

import { createContext, useContext, type ReactNode } from "react";
import { withBase } from "@/lib/base-path";
import { SCENES } from "@/lib/scenes";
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

/** Full-viewport photo behind the app. WebP when the browser accepts it, JPEG otherwise. */
export function SceneBackdrop({ scene }: { scene: SceneId }) {
  return (
    <div className="scene-stage" aria-hidden data-testid="scene-backdrop" data-scene={scene}>
      {SCENES.map((item) => {
        const active = item.id === scene;
        return (
          <div key={item.id} className={active ? "scene-layer is-active" : "scene-layer"} data-scene-layer={item.id}>
            <picture>
              <source srcSet={withBase(item.webp)} type="image/webp" />
              <img src={withBase(item.jpg)} alt="" draggable={false} fetchPriority={active ? "high" : "low"} />
            </picture>
          </div>
        );
      })}
    </div>
  );
}
