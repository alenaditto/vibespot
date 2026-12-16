"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { ArtTheme, User } from "@/lib/types";
import { ageTag } from "@/lib/age";
import { VALUE_LABELS } from "@/lib/places";
import { cx } from "@/lib/format";

export function Atmosphere() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <div className="orb orb-c" />
    </div>
  );
}

export function Art({
  art,
  className,
  children,
  hideWord = false,
}: {
  art: ArtTheme;
  className?: string;
  children?: ReactNode;
  /** Hide the atmospheric word when a date (or another mark) owns the top of the card. */
  hideWord?: boolean;
}) {
  return (
    <div
      className={cx("overflow-hidden", className?.includes("absolute") ? null : "relative", className)}
      style={{ background: art.gradient }}
    >
      <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full opacity-80" style={{ background: art.glow }} />
      <div className="absolute -left-10 bottom-6 h-28 w-28 rounded-full bg-white/25" />
      {hideWord ? null : (
        <div className="absolute left-3 top-2 text-4xl font-extrabold tracking-tight text-white/80">{art.word}</div>
      )}
      <div className="absolute right-3 top-3 text-5xl leading-none drop-shadow-sm">{art.emoji}</div>
      {children}
    </div>
  );
}

export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-stone-950 ring-2 ring-white"
      style={{ width: size, height: size, background: user.color, fontSize: size * 0.32 }}
      aria-hidden
    >
      {user.initials}
    </span>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "open" | "closed" | "solid";
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-white text-stone-950 ring-1 ring-stone-900/10",
    open: "bg-emerald-100 text-emerald-950",
    closed: "bg-amber-100 text-amber-950",
    solid: "bg-stone-900 text-white",
  };
  return (
    <span className={cx("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function Btn({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-default disabled:active:scale-100",
        variant === "primary" ? "bg-stone-900 text-white shadow-sm" : "bg-white/90 text-stone-950 ring-1 ring-stone-900/10",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Header({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-2 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/85 text-lg text-stone-950 ring-1 ring-stone-900/10"
        >
          ←
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[20px] font-semibold leading-tight text-stone-950">{title}</h1>
        {subtitle ? <p className="truncate text-xs text-stone-700">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function ValuePills({ values }: { values: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((value) => (
        <span key={value} className="whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-950 ring-1 ring-stone-900/10">
          {VALUE_LABELS[value] ?? value}
        </span>
      ))}
    </div>
  );
}

export function AgeTag({ ageRange }: { ageRange?: string | null }) {
  const label = ageTag(ageRange);
  if (!label) return null;
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-950 ring-1 ring-stone-900/10">
      {label}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="whitespace-nowrap text-sm tracking-tight text-amber-800" aria-label={`${value.toFixed(1)} из 5`}>
      {"★★★★★".slice(0, full)}
      <span className="text-stone-300">{"★★★★★".slice(full)}</span>
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} из 5`}
          onClick={() => onChange(n)}
          className={cx("text-xl leading-none", n <= value ? "text-amber-800" : "text-stone-400")}
        >
          ★
        </button>
      ))}
    </div>
  );
}
