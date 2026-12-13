import type { HTMLAttributes, ReactNode } from "react";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-[4px] border border-line/90 bg-card/95 shadow-[0_1px_0_rgba(28,28,28,0.04)]",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ children, en }: { children: ReactNode; en?: string }) {
  return (
    <div className="mb-4 flex items-baseline gap-3">
      {en ? (
        <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-mute uppercase">
          {en}
        </span>
      ) : null}
      <h2 className="display text-[15px] font-medium text-ink">{children}</h2>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "accent" | "forest" | "navy" | "gold" | "white";
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-chip text-ink2 border-line",
    accent: "bg-accent-soft text-accent-deep border-[#c5d4c4]",
    forest: "bg-accent-soft text-forest border-[#c5d4c4]",
    navy: "bg-[#ececeb] text-ink border-line",
    gold: "bg-[#efe6d6] text-[#6b5328] border-[#d9c9a8]",
    white: "bg-white/10 text-white border-white/20",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tracking-wide",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Horizontal score bar with value label, used across tables/cards. */
export function ScoreBar({
  value,
  max = 100,
  color = "#5f735e",
  width = 72,
}: {
  value: number;
  max?: number;
  color?: string;
  width?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="relative inline-block h-1.5 overflow-hidden rounded-full bg-chip" style={{ width }}>
        <span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${pct}%`, background: color }}
        />
      </span>
    </span>
  );
}

export function scoreColor(score: number): string {
  if (score >= 85) return "#2f4030";
  if (score >= 70) return "#455746";
  if (score >= 55) return "#6b4f2e";
  if (score >= 40) return "#9a3412";
  return "#991b1b";
}

export function scoreToneClass(score: number): string {
  if (score >= 85) return "text-forest";
  if (score >= 70) return "text-accent-deep";
  if (score >= 55) return "text-gold";
  return "text-accent-deep";
}

export function fmtInt(n: number): string {
  return n.toLocaleString("en-US");
}

export function fmtJst(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });
}

/** Compact human number: 1,234 -> "1.2k", 3,456,789 -> "3.5M". */
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${Math.round(n / 100_000) / 10}M`;
  if (n >= 1_000) return `${Math.round(n / 100) / 10}k`;
  return String(n);
}

export function PageHeader({
  en,
  title,
  description,
  actions,
}: {
  en: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-9 flex flex-wrap items-end justify-between gap-5 border-b border-line/80 pb-7">
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-accent-deep uppercase">
          {en}
        </p>
        <h1 className="display mt-2 text-[34px] text-ink sm:text-[40px]">{title}</h1>
        {description ? (
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-mute">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}
