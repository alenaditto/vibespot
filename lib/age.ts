/** Preset ids stored on a community or a preference. Null means “not set”. */
export const AGE_PRESETS = [
  { id: "18-25", label: "18–25", tag: "18–25 лет" },
  { id: "25-35", label: "25–35", tag: "25–35 лет" },
  { id: "35-45", label: "35–45", tag: "35–45 лет" },
  { id: "45+", label: "45+", tag: "45+ лет" },
] as const;

export type AgePresetId = (typeof AGE_PRESETS)[number]["id"];

export function isAgePreset(value: string | null | undefined): value is AgePresetId {
  return AGE_PRESETS.some((item) => item.id === value);
}

/** Tag text for a card. Unset age returns null so the UI renders nothing. */
export function ageTag(value: string | null | undefined): string | null {
  if (!value || !value.trim()) return null;
  const preset = AGE_PRESETS.find((item) => item.id === value);
  if (preset) return preset.tag;
  const text = value.trim();
  return /лет/i.test(text) ? text : `${text} лет`;
}

/** Inclusive span. A single number such as «в среднем 30» becomes a band around it. */
export function ageSpan(value: string | null | undefined): [number, number] | null {
  if (!value || !value.trim()) return null;
  if (value === "18-25") return [18, 25];
  if (value === "25-35") return [25, 35];
  if (value === "35-45") return [35, 45];
  if (value === "45+") return [45, 80];
  const nums = value.match(/\d+/g)?.map((item) => Number(item)) ?? [];
  if (nums.length === 0) return null;
  if (nums.length === 1) return [Math.max(0, nums[0] - 5), nums[0] + 5];
  return [Math.min(nums[0], nums[1]), Math.max(nums[0], nums[1])];
}

/**
 * Soft ranking boost only. 0 when either side is unset, or the ranges miss.
 * Never a reason to hide an event. Max 8, which is smaller than one behavior
 * point (100) and the tier gap (10000).
 */
export function ageMatchBoost(communityAge: string | null | undefined, preferred: string | null | undefined): number {
  const left = ageSpan(communityAge);
  const right = ageSpan(preferred);
  if (!left || !right) return 0;
  const overlap = Math.min(left[1], right[1]) - Math.max(left[0], right[0]);
  if (overlap < 0) return 0;
  return overlap >= 5 ? 8 : 4;
}
