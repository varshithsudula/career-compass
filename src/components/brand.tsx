import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M6 22c0-6 4.5-10 10-10s10 4 10 10"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
      <path
        d="M11 22v-5M16 22v-9M21 22v-5"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-highlight"
      />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark />
      <span className="font-display text-xl font-bold tracking-tight">SkillBridge</span>
    </span>
  );
}
