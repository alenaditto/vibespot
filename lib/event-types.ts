import type { EventType, TemplateId } from "./types";

export const EVENT_TYPES: { id: EventType; label: string }[] = [
  { id: "pohod", label: "поход" },
  { id: "banya", label: "баня" },
  { id: "yoga", label: "йога" },
  { id: "holod", label: "холодная вода" },
  { id: "online", label: "онлайн" },
  { id: "nastolki", label: "настолки" },
  { id: "party", label: "вечеринка" },
  { id: "birthday", label: "день рождения" },
];

export function eventTypeLabel(type: EventType): string {
  return EVENT_TYPES.find((item) => item.id === type)?.label ?? type;
}

export function templateToType(template: TemplateId): EventType {
  if (template === "pohod") return "pohod";
  if (template === "banya") return "banya";
  if (template === "yoga") return "yoga";
  if (template === "online") return "online";
  if (template === "nastolki") return "nastolki";
  if (template === "party") return "party";
  return "birthday";
}
