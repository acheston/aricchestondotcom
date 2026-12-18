import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-md border border-black/15 bg-white px-3 py-2 text-base text-black outline-none focus:border-black";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold uppercase tracking-wide text-black/70">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-black/60">{hint}</span>}
    </label>
  );
}

export function Button({
  children,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-black text-white hover:bg-black/80",
    ghost: "bg-transparent text-black hover:bg-black/10",
    danger: "bg-transparent text-red-700 hover:bg-red-700/10",
  }[variant];
  return (
    <button
      {...props}
      className={`rounded-md px-4 py-2 text-base font-semibold transition disabled:opacity-50 ${styles} ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-red-700/10 px-3 py-2 text-red-800">
      {message}
    </p>
  );
}
