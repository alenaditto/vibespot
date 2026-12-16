const MOSCOW = "Europe/Moscow";

export function moscowDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: MOSCOW,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function formatWhen(iso: string, now = new Date()): string {
  const when = new Intl.DateTimeFormat("ru-RU", {
    timeZone: MOSCOW,
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  const day = moscowDayKey(iso);
  const today = moscowDayKey(now.toISOString());
  const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrow = moscowDayKey(tomorrowDate.toISOString());
  if (day === today) return `сегодня, ${when}`;
  if (day === tomorrow) return `завтра, ${when}`;
  return when;
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: MOSCOW,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatClock(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: MOSCOW,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export interface SpotlightDate {
  /** today and tomorrow use a word; other days use the calendar number. */
  mode: "today" | "tomorrow" | "day";
  /** «сегодня», «завтра», or the day of month. */
  lead: string;
  day: string;
  month: string;
  weekday: string;
  time: string;
  label: string;
}

function moscowDateParts(iso: string): { day: string; month: string; weekday: string; time: string } {
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: MOSCOW,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = pick("hour");
  const minute = pick("minute");
  return {
    day: pick("day"),
    month: pick("month"),
    weekday: pick("weekday"),
    time: `${hour}:${minute}`,
  };
}

/** Glanceable date for an event card. Relative words only for today and tomorrow. */
export function spotlightDate(iso: string, now = new Date()): SpotlightDate {
  const { day, month, weekday, time } = moscowDateParts(iso);
  const key = moscowDayKey(iso);
  const today = moscowDayKey(now.toISOString());
  const tomorrow = moscowDayKey(new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString());
  const mode = key === today ? "today" : key === tomorrow ? "tomorrow" : "day";
  const lead = mode === "today" ? "сегодня" : mode === "tomorrow" ? "завтра" : day;
  const label =
    mode === "day"
      ? `${day} ${month}, ${weekday}, ${time}`
      : `${lead}, ${day} ${month}, ${weekday}, ${time}`;
  return { mode, lead, day, month, weekday, time, label };
}

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

export function placeLine(place?: { metro?: string; online?: boolean; label?: string }): string {
  if (!place || place.online) return "Онлайн";
  if (place.metro) return `м. ${place.metro}`;
  return place.label || "Место уточняется";
}

export function yandexUrl(lon: number, lat: number): string {
  return `https://yandex.ru/maps/?pt=${lon},${lat}&z=16`;
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
