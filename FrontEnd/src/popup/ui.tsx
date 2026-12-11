import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { ReminderKind } from "../lib/types";

// Small shared building blocks, styled with the "Horizon" design tokens (src/index.css).
// NFR-07: real buttons and labels (keyboard friendly), AA-contrast colours.

type Variant = "primary" | "secondary" | "danger" | "outline";
const variantClass: Record<Variant, string> = {
  primary: "bg-sky text-on-sky hover:brightness-95 disabled:bg-off disabled:text-subtle",
  secondary: "bg-tint text-deep hover:brightness-95 disabled:text-subtle",
  danger: "bg-surface text-error border-2 border-error/30 hover:bg-error/5",
  outline: "bg-transparent text-deep border-2 border-outline hover:bg-tint",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-pill px-4 text-sm font-extrabold disabled:cursor-not-allowed ${variantClass[variant]} ${className}`}
      {...props}
    />
  );
}

export const inputClass =
  "w-full h-11 rounded-field border-2 border-outline bg-surface px-3 text-sm font-semibold text-ink focus:border-sky";

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-bold text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-card bg-surface p-3.5 shadow-line">
      <h2 className="font-display text-[17px] font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function Problems({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul role="alert" className="flex flex-col gap-0.5 text-[13px] font-bold text-error">
      {items.map((p) => (
        <li key={p} className="flex items-start gap-1">
          <Icon name="error" fill className="text-[16px]" />
          {p}
        </li>
      ))}
    </ul>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn"; children: ReactNode }) {
  const cls = tone === "warn" ? "bg-warm-bg text-warm-ink" : "bg-good-bg text-good-strong";
  return (
    <p role={tone === "warn" ? "alert" : undefined} className={`flex items-start gap-2 rounded-field px-3 py-2.5 text-[13px] font-bold leading-snug ${cls}`}>
      <Icon name={tone === "warn" ? "error" : "check_circle"} fill className="text-[18px]" />
      <span>{children}</span>
    </p>
  );
}

// ---------- display-only helpers (no logic) ----------

/** A Material Symbols Rounded icon. Hidden from screen readers; the button or text next to it carries the meaning. */
export function Icon({ name, fill = false, className = "" }: { name: string; fill?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={`icon ${fill ? "icon-fill" : ""} ${className}`}>
      {name}
    </span>
  );
}

/** Title row at the top of a screen, with an optional button on the right (design 1b, 1d, 1e). */
export function ScreenHeader({ title, side }: { title: string; side?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 px-[var(--gutter)] pb-2 pt-4">
      <h1 className="flex-1 font-display text-2xl font-semibold text-ink">{title}</h1>
      {side}
    </div>
  );
}

/** Header with a back arrow (design 1f Settings). */
export function BackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-2 px-3.5 pb-2 pt-3.5">
      <button type="button" onClick={onBack} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-tile bg-tint text-deep">
        <Icon name="arrow_back" className="text-[20px]" />
      </button>
      <h1 className="font-display text-[22px] font-semibold text-ink">{title}</h1>
    </div>
  );
}

/** Small uppercase label above a group of rows (design 1f). */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <h2 className="mt-1.5 text-xs font-extrabold uppercase tracking-[0.06em] text-muted">{children}</h2>;
}

/** The round water-drop logo: white sky over a blue sea (design 1a header). */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(180deg, #BFE9F8 0 52%, var(--color-ocean) 52% 100%)",
        boxShadow: "inset 0 0 0 2px #fff, 0 0 0 1px var(--color-outline)",
      }}
    />
  );
}

/** Icon and colours for each reminder type (design 1a / 1b). */
export const KIND_ICON: Record<ReminderKind, { icon: string; tile: string }> = {
  water: { icon: "water_drop", tile: "bg-pale text-ocean" },
  stand: { icon: "accessibility_new", tile: "bg-good-bg text-good" },
  eyes: { icon: "visibility", tile: "bg-pale text-deep" },
  custom: { icon: "back_hand", tile: "bg-warm-bg text-warm" },
};

export function IconTile({ kind, size = 40 }: { kind: ReminderKind; size?: number }) {
  const k = KIND_ICON[kind];
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-[13px] ${k.tile}`} style={{ width: size, height: size }}>
      <Icon name={k.icon} fill className="text-[21px]" />
    </span>
  );
}

/** Scrolling body of a screen. */
export function ScreenBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col gap-3 overflow-auto px-[var(--gutter)] pb-4 pt-1">{children}</div>;
}
