import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calculator,
  CarFront,
  Check,
  Map,
  MapPin,
  Navigation,
  Route as RouteIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { buildSeoHead } from "@/components/SEO";

export const Route = createFileRoute("/_public/")({
  head: () =>
    buildSeoHead({
      title: "Votre pub vue dans toute la ville | MoveSpot",
      description:
        "Diffusez votre publicité dans toute la ville, sans panneau ni agence. Choisissez votre zone, votre budget et suivez chaque kilomètre par GPS.",
      path: "/",
    }),
  component: Index,
});

function HeroMap() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
      <div className="absolute -inset-8 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card shadow-elevated">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Map className="h-4 w-4 text-primary" />
            Votre zone
          </div>
          <div className="flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-xs font-semibold text-signal">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
            GPS actif
          </div>
        </div>
        <div className="relative aspect-[6/5] bg-background">
          <div className="grid-pattern absolute inset-0 opacity-30" />
          <svg viewBox="0 0 600 500" className="absolute inset-0 h-full w-full">
            <g fill="none" stroke="currentColor" className="text-border" strokeWidth="10">
              <path d="M-30 120 L630 340" />
              <path d="M-20 410 L620 180" />
              <path d="M130 -30 L250 530" />
              <path d="M450 -20 L360 530" />
            </g>
            <g fill="none" stroke="currentColor" className="text-muted" strokeWidth="3">
              <path d="M-20 250 L620 450" />
              <path d="M40 30 L580 80" />
              <path d="M40 480 L560 -20" />
              <path d="M300 -20 L540 520" />
            </g>
            <path
              d="M164 134 L390 96 L488 236 L352 388 L130 326 L104 214 Z"
              className="fill-primary/10 stroke-primary/60"
              strokeWidth="3"
              strokeDasharray="9 9"
            />
            <path
              d="M50 404 C130 380, 108 294, 202 300 S298 404, 358 330 S334 190, 426 192 S500 126, 550 74"
              fill="none"
              className="stroke-primary"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <g className="fill-background stroke-primary" strokeWidth="5">
              <circle cx="50" cy="404" r="10" />
              <circle cx="202" cy="300" r="10" />
              <circle cx="358" cy="330" r="10" />
              <circle cx="426" cy="192" r="10" />
            </g>
            <circle cx="550" cy="74" r="18" className="fill-primary/20" />
            <circle cx="550" cy="74" r="8" className="fill-primary" />
          </svg>
          <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 pr-5 shadow-elevated backdrop-blur">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <CarFront className="h-6 w-6" />
            </span>
            <div>
              <div className="text-sm font-bold">Votre pub est en route</div>
              <div className="mt-0.5 text-xs text-muted-foreground">Chaque kilomètre compte</div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute right-4 top-24 hidden rounded-2xl border border-border bg-card p-4 shadow-elevated sm:block">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal text-signal-foreground">
            <Check className="h-4 w-4" />
          </span>
          Trajet vérifié
        </div>
      </div>
    </div>
  );
}

function StepVisual({ step }: { step: number }) {
  if (step === 1) {
    return (
      <div className="relative h-48 overflow-hidden rounded-2xl border border-border bg-background">
        <div className="grid-pattern absolute inset-0 opacity-40" />
        <svg viewBox="0 0 320 190" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g fill="none" className="stroke-border" strokeWidth="5">
            <path d="M-20 55 L340 145" />
            <path d="M-10 175 L310 5" />
            <path d="M90 -20 L150 210" />
          </g>
          <path
            d="M82 64 L196 40 L256 104 L190 158 L70 132 Z"
            className="fill-primary/15 stroke-primary"
            strokeWidth="3"
            strokeDasharray="7 6"
          />
        </svg>
        <MapPin className="absolute left-[46%] top-[38%] h-10 w-10 fill-primary text-primary" />
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-2xl border border-border bg-background">
        <div className="absolute inset-x-8 top-8 h-px bg-border" />
        <div className="absolute inset-x-8 bottom-8 h-px bg-border" />
        <div className="text-center">
          <Calculator className="mx-auto mb-3 h-7 w-7 text-primary" />
          <div className="font-display text-4xl font-bold tracking-tight">25 €</div>
          <div className="mt-1 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            par jour
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-48 overflow-hidden rounded-2xl border border-border bg-background">
      <div className="grid-pattern absolute inset-0 opacity-30" />
      <svg viewBox="0 0 320 190" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d="M22 148 C76 150, 58 64, 126 86 S184 154, 216 100 S230 42, 296 36"
          fill="none"
          className="stroke-primary"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <g className="fill-background stroke-primary" strokeWidth="4">
          <circle cx="22" cy="148" r="7" />
          <circle cx="126" cy="86" r="7" />
          <circle cx="216" cy="100" r="7" />
        </g>
      </svg>
      <span className="absolute right-8 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-orange-glow">
        <Navigation className="h-5 w-5" />
      </span>
    </div>
  );
}

const primaryCta =
  "group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-primary px-7 py-4 text-base font-bold text-primary-foreground shadow-orange-glow transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const secondaryCta =
  "group inline-flex min-h-14 items-center justify-center gap-3 rounded-full border border-border bg-card px-7 py-4 text-base font-bold text-foreground transition hover:border-primary/60 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function Index() {
  const { t } = useTranslation();
  const tx = (key: string, fallback: string) => t(key, { defaultValue: fallback });

  const steps = [
    tx("home.steps.one", "Vous dessinez votre zone sur la carte"),
    tx("home.steps.two", "Votre budget se calcule automatiquement"),
    tx("home.steps.three", "Chaque km de diffusion est vérifié par GPS"),
  ];

  return (
    <main id="main-content" className="overflow-hidden bg-background text-foreground">
      <section className="relative border-b border-border">
        <div className="absolute inset-0 grid-pattern opacity-[0.12]" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-28">
          <div className="min-w-0 text-center">
            <div className="mb-7 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {tx("home.hero.eyebrow", "Votre marque prend la route")}
            </div>
            <h1 className="mx-auto max-w-3xl font-display text-[2.85rem] font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              {tx("home.hero.title", "Votre pub vue dans toute la ville")}
            </h1>
            <p className="mx-auto mt-7 max-w-xl text-xl leading-relaxed text-muted-foreground sm:text-2xl">
              {tx("home.hero.subtitle", "Sans louer un panneau. Sans payer une agence.")}
            </p>
            <div className="mt-10">
              <Link to="/annonceur" className={primaryCta}>
                {tx("home.hero.cta", "Je diffuse ma pub")}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
          <div id="map" className="min-w-0 scroll-mt-24">
            <h2 className="mb-6 text-center font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {tx("home.realtime.title", "Votre pub en route, en ce moment")}
            </h2>
            <HeroMap />
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-primary">
              {tx("home.steps.eyebrow", "Simple du début à la fin")}
            </div>
            <h2 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {tx("home.steps.title", "Comment ça marche")}
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((label, index) => (
              <article
                key={label}
                className="rounded-3xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5"
              >
                <StepVisual step={index + 1} />
                <div className="px-2 pb-3 pt-6 text-center">
                  <span className="font-mono text-xs font-medium text-primary">0{index + 1}</span>
                  <h3 className="mt-3 font-display text-2xl font-bold leading-snug">{label}</h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="spots" className="scroll-mt-24 border-y border-border bg-card/40">
        <div className="mx-auto max-w-7xl px-5 pt-16 text-center sm:px-6 sm:pt-20">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-primary">
            {tx("home.vehicles.eyebrow", "Véhicules")}
          </div>
          <h2 className="mx-auto max-w-3xl font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {tx("home.vehicles.title", "Des véhicules qui bougent là où sont vos clients")}
          </h2>
        </div>
        <dl className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-3">
          <div className="border-b border-border px-6 py-12 text-center sm:border-b-0 sm:border-r sm:py-16">
            <dt className="text-sm font-medium text-muted-foreground">
              {tx("home.stats.price.label", "À partir de")}
            </dt>
            <dd className="mt-3 font-display text-4xl font-bold tracking-tight text-primary sm:text-5xl">
              {tx("home.stats.price.value", "25€/jour")}
            </dd>
          </div>
          <div className="border-b border-border px-6 py-12 text-center sm:border-b-0 sm:border-r sm:py-16">
            <dt className="text-sm font-medium text-muted-foreground">
              {tx("home.stats.targeting.label", "Ciblage")}
            </dt>
            <dd className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {tx("home.stats.targeting.value", "au km²")}
            </dd>
          </div>
          <div className="px-6 py-12 text-center sm:py-16">
            <dt className="text-sm font-medium text-muted-foreground">
              {tx("home.stats.gps.label", "Diffusion")}
            </dt>
            <dd className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {tx("home.stats.gps.value", "vérifiée GPS")}
            </dd>
          </div>
        </dl>
      </section>

      <section className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-border bg-card">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border-[48px] border-primary/5" />
          <div className="relative grid justify-items-center gap-12 p-7 text-center sm:p-12 lg:p-16">
            <div className="min-w-0 max-w-3xl">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <RouteIcon className="h-7 w-7" />
              </div>
              <h2 className="font-display text-4xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
                {tx(
                  "home.driver.title",
                  "Vos trajets vous rapportent déjà — vous le savez pas encore",
                )}
              </h2>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {tx(
                  "home.driver.subtitle",
                  "Transformez vos kilomètres en revenus. Sans rien changer à votre journée.",
                )}
              </p>
              <div className="mt-9">
                <Link to="/proprietaire" className={primaryCta}>
                  {tx("home.driver.cta", "Je deviens diffuseur")}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
            <div
              className="hidden h-64 w-48 items-center justify-center lg:flex"
              aria-hidden="true"
            >
              <div className="relative h-full w-full">
                <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 border-l-2 border-dashed border-primary/40" />
                <span className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-4 border-card bg-primary" />
                <span className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-orange-glow-lg">
                  <CarFront className="h-10 w-10" />
                </span>
                <span className="absolute bottom-0 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-4 border-card bg-primary" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border px-5 py-20 text-center sm:px-6 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            {tx("home.final.title", "La ville vous attend.")}
          </h2>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link to="/annonceur" className={primaryCta}>
              {tx("home.final.advertiser", "Je diffuse ma pub")}
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/proprietaire" className={secondaryCta}>
              {tx("home.final.driver", "Je deviens diffuseur")}
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
