import type { ButtonHTMLAttributes, ReactNode } from "react";

// Small shared building blocks. NFR-07: real buttons and labels (keyboard friendly), AA-contrast colours.

type Variant = "primary" | "secondary" | "danger";
const variantClass: Record<Variant, string> = {
  primary: "bg-teal-700 text-white hover:bg-teal-800 disabled:bg-slate-400",
  secondary: "bg-white text-slate-900 border border-slate-400 hover:bg-slate-100 disabled:text-slate-500",
  danger: "bg-white text-red-700 border border-red-700 hover:bg-red-50",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed ${variantClass[variant]} ${className}`}
      {...props}
    />
  );
}

export const inputClass = "w-full rounded-md border border-slate-400 px-2 py-1 text-sm text-slate-900 bg-white";

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-slate-300 p-3">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

export function Problems({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul role="alert" className="list-disc pl-5 text-sm text-red-700">
      {items.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn"; children: ReactNode }) {
  const cls = tone === "warn" ? "border-amber-700 bg-amber-50 text-amber-900" : "border-teal-700 bg-teal-50 text-teal-900";
  return <p role={tone === "warn" ? "alert" : undefined} className={`rounded-md border px-2 py-1 text-sm ${cls}`}>{children}</p>;
}
