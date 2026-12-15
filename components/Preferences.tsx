"use client";

import { EVENT_TYPES } from "@/lib/event-types";
import { PreferredAgeChips } from "./AgeField";
import { useStore } from "@/lib/store";

export function PreferenceEditor() {
  const { state, setTypeStance } = useStore();
  return (
    <div className="glass rounded-[24px] p-3" data-testid="preference-editor">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Хочу видеть</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {EVENT_TYPES.map((type) => (
          <TypeChip
            key={`want-${type.id}`}
            label={type.label}
            active={state.wantedTypes.includes(type.id)}
            tone="want"
            onClick={() => setTypeStance(type.id, state.wantedTypes.includes(type.id) ? "neutral" : "want")}
          />
        ))}
      </div>
      <div className="mt-3">
        <PreferredAgeChips />
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-stone-600">Не показывать</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {EVENT_TYPES.map((type) => (
          <TypeChip
            key={`hide-${type.id}`}
            label={type.label}
            active={state.hiddenTypes.includes(type.id)}
            tone="hide"
            onClick={() => setTypeStance(type.id, state.hiddenTypes.includes(type.id) ? "neutral" : "hide")}
          />
        ))}
      </div>
    </div>
  );
}

function TypeChip({
  label,
  active,
  tone,
  onClick,
}: {
  label: string;
  active: boolean;
  tone: "want" | "hide";
  onClick: () => void;
}) {
  const activeClass = tone === "hide" ? "bg-amber-100 text-amber-950" : "bg-stone-900 text-white";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? `h-8 whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ${activeClass}`
          : "h-8 whitespace-nowrap rounded-full bg-white px-2.5 text-[13px] font-semibold text-stone-950 ring-1 ring-stone-900/10"
      }
    >
      {label}
    </button>
  );
}
