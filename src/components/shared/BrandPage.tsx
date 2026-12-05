import type { ReactNode } from "react";

/** Shared look of the public pages: dark, orange, centered introductions. */

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const brandPrimaryCta = `group inline-flex min-h-14 max-w-full items-center justify-center gap-3 rounded-full bg-primary px-7 py-4 text-center text-base font-bold text-primary-foreground shadow-orange-glow transition hover:bg-primary/90 ${focusRing}`;

export const brandSecondaryCta = `group inline-flex min-h-14 max-w-full items-center justify-center gap-3 rounded-full border border-border bg-card px-7 py-4 text-center text-base font-bold text-foreground transition hover:border-primary/60 hover:bg-secondary ${focusRing}`;

export const brandEyebrow =
  "mx-auto inline-flex max-w-full items-center justify-center gap-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-primary";

export const brandCard =
  "rounded-3xl border border-border bg-card transition-colors hover:border-primary/40";

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  aside,
  compact = false,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-background text-foreground">
      <div className="grid-pattern absolute inset-0 opacity-[0.12]" aria-hidden="true" />
      <div
        className={`relative mx-auto max-w-7xl px-5 sm:px-6 ${
          compact ? "py-12 sm:py-16" : "py-16 sm:py-24"
        } ${aside ? "grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16" : ""}`}
      >
        <div className="min-w-0 text-center">
          {eyebrow ? (
            <div className={`mb-6 ${brandEyebrow}`}>
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
              {eyebrow}
            </div>
          ) : null}
          <h1
            className={`mx-auto max-w-5xl break-words text-center font-display font-bold leading-[1.04] tracking-[-0.04em] ${
              compact ? "text-4xl sm:text-5xl" : "text-[2.6rem] sm:text-6xl lg:text-7xl"
            }`}
          >
            {title}
          </h1>
          {subtitle ? (
            <p
              className={`mx-auto mt-6 max-w-2xl text-center leading-relaxed text-muted-foreground ${
                compact ? "text-lg" : "text-xl sm:text-2xl"
              }`}
            >
              {subtitle}
            </p>
          ) : null}
          {children ? (
            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap">
              {children}
            </div>
          ) : null}
        </div>
        {aside ? <div className="min-w-0">{aside}</div> : null}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  id,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      {eyebrow ? <div className={`mb-4 ${brandEyebrow}`}>{eyebrow}</div> : null}
      <h2
        id={id}
        className="break-words font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl"
      >
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}

export function StatBand({ items }: { items: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <section className="border-y border-border bg-card/40">
      <dl className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-3">
        {items.map((item, index) => (
          <div
            key={index}
            className={`px-6 py-10 text-center sm:py-14 ${
              index < items.length - 1 ? "border-b border-border sm:border-b-0 sm:border-r" : ""
            }`}
          >
            <dt className="text-sm font-medium text-muted-foreground">{item.label}</dt>
            <dd
              className={`mt-3 break-words font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl ${
                index === 0 ? "text-primary" : ""
              }`}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function FinalCta({
  title,
  subtitle,
  children,
  footer,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="border-t border-border bg-background px-5 py-20 text-center text-foreground sm:px-6 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <h2 className="break-words font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{subtitle}</p>
        ) : null}
        <div className="mt-10 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
          {children}
        </div>
        {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </section>
  );
}
