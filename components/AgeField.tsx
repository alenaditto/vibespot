"use client";

import { useState } from "react";
import { AGE_PRESETS, isAgePreset } from "@/lib/age";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";

export function AgeField({
  value,
  onChange,
  legend = "Возраст участников",
}: {
  value: string | null;
  onChange: (next: string | null) => void;
  legend?: string;
}) {
  const customValue = value && !isAgePreset(value) ? value : "";
  const [customOn, setCustomOn] = useState(Boolean(customValue));
  const [draft, setDraft] = useState(customValue);

  return (
    <fieldset className="min-w-0" data-testid="age-field">
      <legend className="text-xs font-semibold text-stone-700">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <AgeChip active={!value && !customOn} onClick={() => { setCustomOn(false); onChange(null); }}>
          Любой / не указывать
        </AgeChip>
        {AGE_PRESETS.map((preset) => (
          <AgeChip
            key={preset.id}
            active={!customOn && value === preset.id}
            onClick={() => {
              setCustomOn(false);
              onChange(preset.id);
            }}
          >
            {preset.label}
          </AgeChip>
        ))}
        <AgeChip
          active={customOn}
          onClick={() => {
            setCustomOn(true);
            onChange(draft.trim() || null);
          }}
        >
          Свой вариант
        </AgeChip>
      </div>
      {customOn ? (
        <input
          value={draft}
          onChange={(input) => {
            setDraft(input.target.value);
            onChange(input.target.value.trim() || null);
          }}
          placeholder="в среднем 30"
          className="mt-2 h-11 w-full rounded-full bg-white/90 px-4 text-sm text-stone-950 outline-none ring-1 ring-stone-900/10 placeholder:text-stone-500"
        />
      ) : null}
    </fieldset>
  );
}

function AgeChip({ active, children, onClick }: { active: boolean; children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "h-9 whitespace-nowrap rounded-full px-3 text-sm font-semibold",
        active ? "bg-stone-900 text-white" : "bg-white text-stone-950 ring-1 ring-stone-900/10",
      )}
    >
      {children}
    </button>
  );
}

export function PreferredAgeChips() {
  const { state, setPreferredAge } = useStore();
  return (
    <div data-testid="preferred-age">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Возраст, если важен</p>
      <p className="mt-1 text-xs leading-5 text-stone-700">Мягкая подсказка для рекомендаций. Круги без возраста не отсекаются.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <AgeChip active={!state.preferredAge} onClick={() => setPreferredAge(null)}>
          Любой
        </AgeChip>
        {AGE_PRESETS.map((preset) => (
          <AgeChip key={preset.id} active={state.preferredAge === preset.id} onClick={() => setPreferredAge(preset.id)}>
            {preset.label}
          </AgeChip>
        ))}
      </div>
    </div>
  );
}
