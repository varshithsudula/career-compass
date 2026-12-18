import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link, useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PageHeader({ step, title, text }: { step: string; title: string; text: string }) {
  return (
    <header className="mb-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{step}</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{text}</p>
    </header>
  );
}

export function Panel({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 sm:p-6", className)}>
      {title ? <h2 className="mb-4 text-lg font-bold">{title}</h2> : null}
      {children}
    </section>
  );
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-muted/50 p-8 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
      {children ? <div className="mt-4 flex justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function ScoreRing({ score, size = "lg" }: { score: number; size?: "sm" | "lg" }) {
  const tone = score >= 70 ? "var(--success)" : score >= 40 ? "var(--warning)" : "var(--destructive)";
  return (
    <div
      role="img"
      aria-label={`Match score ${score} out of 100`}
      className={cn("grid shrink-0 place-items-center rounded-full", size === "lg" ? "size-36" : "size-14")}
      style={{ background: `conic-gradient(${tone} ${score}%, var(--muted) 0)` }}
    >
      <div
        className={cn(
          "grid place-items-center rounded-full bg-card font-display font-extrabold",
          size === "lg" ? "size-28 text-4xl" : "size-11 text-sm",
        )}
      >
        {score}
      </div>
    </div>
  );
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "bad" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        tone === "default" && "bg-accent text-accent-foreground border-transparent",
        tone === "good" && "border-success/30 bg-success/10 text-success",
        tone === "bad" && "border-destructive/30 bg-destructive/10 text-destructive",
        tone === "warn" && "border-warning/30 bg-warning/10 text-warning",
      )}
    >
      {children}
    </span>
  );
}

export function HistorySelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 max-w-full rounded-md border border-input bg-card px-3 text-sm"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Working({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      {text}
    </p>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <EmptyState title="This page didn't load" text="Something went wrong while loading your data.">
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </EmptyState>
  );
}

export function RouteNotFound() {
  return (
    <EmptyState title="Not found" text="We couldn't find what you were looking for.">
      <Button asChild>
        <Link to="/dashboard">Back to dashboard</Link>
      </Button>
    </EmptyState>
  );
}

export function PagePending() {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <Working text="Loading your data…" />
    </div>
  );
}
