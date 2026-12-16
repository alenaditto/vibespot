import type { EventType, SceneId, SceneChoice } from "./types";

export const SCENE_IDS = ["city", "theater"] as const;

export interface SceneMeta {
  id: SceneId;
  /** Short chip label in Профиль. */
  label: string;
  webp: string;
  jpg: string;
  /** Looping full-screen video. The still is the first frame, for reduced motion. */
  video?: string;
}

export const SCENES: SceneMeta[] = [
  { id: "city", label: "Город", webp: "/bg-city-frame.jpg", jpg: "/bg-city-frame.jpg", video: "/bg-city-live.mp4" },
  { id: "theater", label: "Театр", webp: "/bg-theater.webp", jpg: "/bg-theater.jpg" },
];

/** Shown until the deck reports a card, and when nothing is upcoming. */
export const DEFAULT_SCENE: SceneId = "city";

export function isSceneId(value: unknown): value is SceneId {
  return value === "city" || value === "theater";
}

export function isSceneChoice(value: unknown): value is SceneChoice {
  return value === "auto" || isSceneId(value);
}

/** A saved lakes or campfire choice becomes the city, one of the two backgrounds that remain. */
export function normalizeSceneChoice(value: unknown): SceneChoice {
  if (value === "lakes" || value === "campfire") return "city";
  return isSceneChoice(value) ? value : "auto";
}

/**
 * A quiet reading circle sits in the theater.
 * Every other event uses the evening city.
 */
export function sceneForEvent(event: { eventType: EventType; art: { word: string } }): SceneId {
  if (event.art.word === "КРУГ") return "theater";
  return "city";
}
