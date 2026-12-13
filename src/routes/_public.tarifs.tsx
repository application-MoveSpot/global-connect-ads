import {
  FinalCta,
  PageHero,
  StatBand,
  brandPrimaryCta,
  brandSecondaryCta,
} from "@/components/shared/BrandPage";
import { ArrowRight } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { buildSeoHead } from "@/components/SEO";
import { Check, X, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_public/tarifs")({
  head: () =>
    buildSeoHead({
      title: "Tarifs publicité mobile MoveSpot — Annonceurs & Propriétaires",
      description:
        "Tarifs transparents MoveSpot : gratuit pour les propriétaires, dès 25 €/jour annonceurs, formules poseurs dès 29 €/mois. Zéro frais cachés.",
      path: "/tarifs",
    }),
  component: Tarifs,
});

type FeatureRow = {
  label: string;
  particulier: boolean | string | null;
  pme: boolean | string | null;
  enterprise: boolean | string | null;
};
type OwnerRow = {
  label: string;
  particulier: boolean | string | null;
  pro: boolean | string | null;
};

const CONTENT = {
  fr: {
    eyebrow: "Tarifs",
    h1: "Combien ça coûte vraiment\u00a0?",
    desc: "Inscription gratuite. Pas d'abonnement annuel caché. Vous payez quand votre campagne roule.",
    hero_cta: "Je lance ma campagne",
    stats: [
      { label: "À partir de", value: "25 €/jour" },
      { label: "Inscription", value: "0 €" },
      { label: "Engagement", value: "sans minimum" },
    ],
    answer_pricing:
      "Le tarif annonceur MoveSpot part de 25 €/jour par véhicule (1,80 €/km²/jour, 2,70 €/km²/jour en grande agglomération). L'inscription est gratuite. MoveSpot prélève une commission de 30 % (25 % avec SIRET validé). Pour les campagnes de 15 jours et plus, un forfait d'activation de 150 € HT est facturé au démarrage (impression + pose + logistique). Pour les poseurs, les abonnements mensuels débutent à 29 €. Aucun frais caché.",
    // Advertiser section
    adv_eyebrow: "Annonceurs",
    adv_h2: "Vous faites la pub — vous choisissez votre budget",
    adv_sub:
      "Particulier, association, TPE ou grand compte : même plateforme, conditions adaptées.",
    adv_comparison: "Voir la comparaison complète",
    // Advertiser cards
    card1_badge: "Particulier · Asso",
    card1_price_sub: "d'inscription",
    card1_commission: "Commission MoveSpot : 30 % incluse dans le tarif de campagne",
    card1_features: [
      "Campagnes dès 25 €/jour par véhicule",
      "Briefs illimités",
      "Suivi GPS temps réel",
      "Paiement CB sécurisé",
    ],
    card1_cta: "Créer un compte",
    card2_badge: "PME · Startup · Indépendant",
    card2_popular: "Le plus populaire",
    card2_price_sub: "d'inscription",
    card2_commission:
      "Commission MoveSpot : 25 % incluse dans le tarif (appliqué automatiquement dès SIRET validé)",
    card2_features: [
      "Campagnes dès 25 €/jour par véhicule",
      "Briefs illimités",
      "Suivi GPS + rapport PDF",
      "Virement + portefeuille prépayé",
      "Factures TVA automatiques",
    ],
    card2_cta: "Commencer gratuitement",
    card3_badge: "Grande entreprise · Réseau",
    card3_price: "Sur devis",
    card3_commission: "Commission négociée, budget annuel",
    card3_features: [
      "Tout ce qui est dans PME",
      "Account manager dédié",
      "Contrat-cadre annuel",
      "Onboarding personnalisé",
    ],
    card3_cta: "Demander un devis",
    // Feature table headers
    feat_col_feature: "Fonctionnalité",
    feat_col_individual: "Particulier",
    feat_col_sme: "PME",
    feat_col_enterprise: "Grand compte",
    // Owner section
    own_eyebrow: "Propriétaires de véhicules",
    own_h2: "Vous avez un véhicule — c'est gratuit",
    own_sub:
      "Particulier avec une voiture ou gestionnaire d'une flotte de cent véhicules : inscription 0 €, vous touchez 70 % de chaque campagne.",
    own_comparison: "Voir la comparaison complète",
    own_card1_badge: "Particulier · 1 à 3 véhicules",
    own_card1_price: "Gratuit",
    own_card1_price_sub: "à vie",
    own_card1_commission: "MoveSpot retient 30 % de commission par campagne encaissée",
    own_card1_features: [
      "Inscription et modération incluses",
      "Paiement automatique par campagne",
      "QR d'installation inclus",
      "Tableau de bord simple",
    ],
    own_card1_cta: "Inscrire mon véhicule",
    own_card2_badge: "Pro · Flotte illimitée",
    own_card2_price: "Gratuit",
    own_card2_price_sub: "à vie",
    own_card2_commission: "30 % par campagne (négociable à partir de 20 véhicules)",
    own_card2_features: [
      "Tout ce qui est dans Particulier",
      "Carte flotte multi-véhicules",
      "Import CSV + gestion multi-chauffeurs",
      "Indicateurs CA, km, taux d'occupation",
    ],
    own_card2_cta: "Inscrire ma flotte",
    own_col_feature: "Fonctionnalité",
    own_col_individual: "Particulier",
    own_col_pro: "Pro / Flotte",
    // Provider section
    prov_eyebrow: "Prestataires poseurs",
    prov_h2: "Vous posez les habillages — rémunéré à la prestation",
    prov_sub:
      "Accédez aux missions de pose géolocalisées autour de votre secteur et soyez payé à la prestation via Stripe Connect. L'abonnement couvre l'accès à la plateforme et aux demandes de mission.",
    prov_trial: "14 jours d'essai gratuit",
    prov_plans: [
      {
        name: "Starter",
        price: "29 €",
        unit: "/mois",
        features: ["5 demandes/mois", "Profil vérifié", "Messagerie intégrée"],
        cta: "Essayer gratuitement",
        href: "/provider/inscription",
        highlight: false,
      },
      {
        name: "Standard",
        price: "42 €",
        unit: "/mois",
        features: [
          "20 demandes/mois",
          "Profil vérifié + portfolio",
          "Messagerie + devis intégrés",
          "Badge partenaire certifié",
        ],
        cta: "Essayer gratuitement",
        href: "/provider/inscription",
        highlight: true,
      },
      {
        name: "Pro",
        price: "59 €",
        unit: "/mois",
        features: [
          "Demandes illimitées",
          "Tout dans Standard",
          "Mise en avant dans les résultats",
          "Accès prioritaire aux grands comptes",
        ],
        cta: "Essayer gratuitement",
        href: "/provider/inscription",
        highlight: false,
      },
    ],
    prov_recommended: "★ Recommandé",
    // FAQ
    faq_h2: "Questions fréquentes",
    faq: [
      {
        q: "Puis-je lancer une campagne sans créer de compte ?",
        a: "Non. Un compte est requis pour créer un brief, suivre la campagne en temps réel et accéder à vos factures.",
      },
      {
        q: "La commission de 25 % pour PME est-elle automatique ?",
        a: "Oui, dès qu'un SIRET valide est associé à votre compte, le taux passe à 25 % automatiquement.",
      },
      {
        q: "Les prestataires peuvent-ils résilier à tout moment ?",
        a: "Oui, sans frais ni préavis. L'abonnement se poursuit jusqu'à la fin de la période en cours.",
      },
      {
        q: "Quelle est la différence entre un Propriétaire de flotte et un Partenaire Réseau ?",
        a: "Un Propriétaire de flotte inscrit ses véhicules gratuitement et touche 70 % de chaque campagne, sans aucun abonnement. Un Partenaire Réseau est un apporteur d'affaires (agence, courtier, gestionnaire de réseau) qui met en relation des annonceurs ou des flottes avec MoveSpot et perçoit des commissions réseau. L'abonnement Partenaire Réseau est à 149 €/mois, sans engagement.",
      },
    ],
    // CTA
    cta_h2: "La ville vous attend.",
    cta_desc: "Inscription gratuite. Votre première campagne en moins de 10 minutes.",
    cta_advertiser: "Je diffuse ma pub",
    cta_owner: "Je deviens diffuseur",
    // Partenaire Réseau
    part_eyebrow: "Partenaires Réseau",
    part_h2: "Vous apportez des clients ou des flottes — 149 €/mois",
    part_sub:
      "Référencement dans l'annuaire partenaires MoveSpot, commissions sur vos apports. Distinct du rôle Propriétaire de véhicule qui reste 100 % gratuit.",
    part_badge: "Apporteur d'affaires · Agence · Réseau",
    part_price: "149 €",
    part_unit: "/mois",
    part_trial: "Sans engagement · résiliable à tout moment",
    part_distinct:
      "À ne pas confondre avec un Propriétaire de flotte : l'inscription de véhicules sur MoveSpot est 100 % gratuite (commission de 30 % uniquement sur les campagnes encaissées).",
    part_features: [
      "Référencement prioritaire dans l'annuaire partenaires",
      "Commissions réseau sur chaque client ou flotte apporté",
      "Tableau de bord suivi des apports et des commissions",
      "Badge « Partenaire certifié MoveSpot »",
      "Support dédié partenaire",
    ],
    part_cta: "Devenir partenaire réseau",
    // Feature rows
    adv_features: [
      { label: "Inscription", particulier: "Gratuit", pme: "Gratuit", enterprise: "Gratuit" },
      { label: "Commission MoveSpot", particulier: "30 %", pme: "25 %", enterprise: "Sur devis" },
      {
        label: "Campagne à partir de",
        particulier: "25 €/jour",
        pme: "25 €/jour",
        enterprise: "500 €",
      },
      { label: "Briefs illimités", particulier: true, pme: true, enterprise: true },
      { label: "Suivi GPS temps réel", particulier: true, pme: true, enterprise: true },
      { label: "Rapport PDF exportable", particulier: false, pme: true, enterprise: true },
      { label: "Paiement par virement", particulier: false, pme: true, enterprise: true },
      { label: "Portefeuille prépayé", particulier: false, pme: true, enterprise: true },
      { label: "Factures TVA automatiques", particulier: false, pme: true, enterprise: true },
      { label: "Account manager dédié", particulier: false, pme: false, enterprise: true },
      { label: "Contrat-cadre annuel", particulier: false, pme: false, enterprise: true },
    ] as FeatureRow[],
    own_features: [
      { label: "Inscription", particulier: "Gratuit", pro: "Gratuit" },
      { label: "Nombre de véhicules", particulier: "1 à 3", pro: "Illimité" },
      { label: "Part reversée", particulier: "70 %", pro: "70 % (négociable)" },
      { label: "Paiement par campagne", particulier: true, pro: true },
      { label: "QR d'installation inclus", particulier: true, pro: true },
      { label: "Tableau de bord basique", particulier: true, pro: true },
      { label: "Carte flotte multi-véhicules", particulier: false, pro: true },
      { label: "Import CSV de la flotte", particulier: false, pro: true },
      { label: "Indicateurs CA / km", particulier: false, pro: true },
      { label: "Gestion multi-chauffeurs", particulier: false, pro: true },
    ] as OwnerRow[],
  },
  en: {
    eyebrow: "Pricing",
    h1: "What does it really cost?",
    desc: "No hidden subscription. No activation fee. You pay when your campaign is on the road.",
    hero_cta: "Launch my campaign",
    stats: [
      { label: "From", value: "€25/day" },
      { label: "Sign-up", value: "€0" },
      { label: "Commitment", value: "none" },
    ],
    answer_pricing:
      "MoveSpot advertiser pricing starts at €25/day per vehicle (€1.80/km²/day, €2.70/km²/day in major urban areas). Registration is free. MoveSpot charges 30% commission (25% with a validated business registration). Installer monthly plans start at €29. No hidden fees, no minimum commitment.",
    adv_eyebrow: "Advertisers",
    adv_h2: "You run the ad — you choose the budget",
    adv_sub: "Individual, association, SME or enterprise: same platform, tailored conditions.",
    adv_comparison: "See full comparison",
    card1_badge: "Individual · Non-profit",
    card1_price_sub: "sign-up",
    card1_commission: "MoveSpot commission: 30% included in the campaign price",
    card1_features: [
      "Campaigns from €25/day per vehicle",
      "Unlimited briefs",
      "Real-time GPS tracking",
      "Secure card payment",
    ],
    card1_cta: "Create an account",
    card2_badge: "SME · Startup · Freelancer",
    card2_popular: "Most popular",
    card2_price_sub: "sign-up",
    card2_commission:
      "MoveSpot commission: 25% included in the campaign price (applied automatically once company registration is validated)",
    card2_features: [
      "Campaigns from €25/day per vehicle",
      "Unlimited briefs",
      "GPS tracking + PDF report",
      "Bank transfer + prepaid wallet",
      "Automatic VAT invoices",
    ],
    card2_cta: "Start for free",
    card3_badge: "Enterprise · Network",
    card3_price: "Custom quote",
    card3_commission: "Negotiated commission, annual budget",
    card3_features: [
      "Everything in SME",
      "Dedicated account manager",
      "Annual framework contract",
      "Personalised onboarding",
    ],
    card3_cta: "Request a quote",
    feat_col_feature: "Feature",
    feat_col_individual: "Individual",
    feat_col_sme: "SME",
    feat_col_enterprise: "Enterprise",
    own_eyebrow: "Vehicle Owners",
    own_h2: "You have a vehicle — it's free",
    own_sub: "One car or a hundred-vehicle fleet: sign up for €0 and keep 70% of every campaign.",
    own_comparison: "See full comparison",
    own_card1_badge: "Individual · 1 to 3 vehicles",
    own_card1_price: "Free",
    own_card1_price_sub: "forever",
    own_card1_commission: "You pay MoveSpot 30% per campaign collected",
    own_card1_features: [
      "Registration & moderation included",
      "Automatic payment per campaign",
      "Installation QR included",
      "Simple dashboard",
    ],
    own_card1_cta: "Register my vehicle",
    own_card2_badge: "Pro · Unlimited fleet",
    own_card2_price: "Free",
    own_card2_price_sub: "forever",
    own_card2_commission: "30% per campaign (negotiable from 20 vehicles)",
    own_card2_features: [
      "Everything in Individual",
      "Multi-vehicle fleet map",
      "CSV import + multi-driver management",
      "Revenue, km, occupancy indicators",
    ],
    own_card2_cta: "Register my fleet",
    own_col_feature: "Feature",
    own_col_individual: "Individual",
    own_col_pro: "Pro / Fleet",
    prov_eyebrow: "Installers",
    prov_h2: "You install wraps — paid per job",
    prov_sub:
      "Access geolocated installation jobs near you and get paid per mission via Stripe Connect. The subscription covers access to the platform and job requests.",
    prov_trial: "14-day free trial",
    prov_plans: [
      {
        name: "Starter",
        price: "€29",
        unit: "/month",
        features: ["5 requests/month", "Verified profile", "Integrated messaging"],
        cta: "Try for free",
        href: "/provider/inscription",
        highlight: false,
      },
      {
        name: "Standard",
        price: "€42",
        unit: "/month",
        features: [
          "20 requests/month",
          "Verified profile + portfolio",
          "Messaging + integrated quotes",
          "Certified partner badge",
        ],
        cta: "Try for free",
        href: "/provider/inscription",
        highlight: true,
      },
      {
        name: "Pro",
        price: "€59",
        unit: "/month",
        features: [
          "Unlimited requests",
          "Everything in Standard",
          "Featured in results",
          "Priority access to enterprise accounts",
        ],
        cta: "Try for free",
        href: "/provider/inscription",
        highlight: false,
      },
    ],
    prov_recommended: "★ Recommended",
    faq_h2: "Frequently asked questions",
    faq: [
      {
        q: "Can I launch a campaign without creating an account?",
        a: "No. An account is required to create a brief, track the campaign in real time and access your invoices.",
      },
      {
        q: "Is the 25% SME commission applied automatically?",
        a: "Yes, as soon as a valid company registration number is linked to your account, the rate drops to 25% automatically.",
      },
      {
        q: "Can installers cancel at any time?",
        a: "Yes, with no fee or notice period. The subscription continues until the end of the current billing period.",
      },
      {
        q: "What is the difference between a Fleet Owner and a Network Partner?",
        a: "A Fleet Owner registers their vehicles for free and keeps 70% of every campaign — no subscription required. A Network Partner is a business referrer (agency, broker, fleet manager) who connects advertisers or fleets with MoveSpot and earns network commissions. The Network Partner subscription is €149/month, no commitment.",
      },
    ],
    cta_h2: "The city is waiting for you.",
    cta_desc: "Free sign-up. Your first campaign live in under 10 minutes.",
    cta_advertiser: "Run my ad",
    cta_owner: "Become a carrier",
    part_eyebrow: "Network Partners",
    part_h2: "You bring clients or fleets — €149/month",
    part_sub:
      "Listed in the MoveSpot partner directory, commissions on your referrals. Different from the Vehicle Owner role, which is always free.",
    part_badge: "Business referrer · Agency · Network",
    part_price: "€149",
    part_unit: "/month",
    part_trial: "No commitment · cancel anytime",
    part_distinct:
      "Not to be confused with a Fleet Owner: registering vehicles on MoveSpot is 100% free (30% commission only on campaigns collected).",
    part_features: [
      "Priority listing in the partner directory",
      "Network commissions on every referred client or fleet",
      "Dashboard to track referrals and commissions",
      '"Certified MoveSpot Partner" badge',
      "Dedicated partner support",
    ],
    part_cta: "Become a network partner",
    adv_features: [
      { label: "Sign-up", particulier: "Free", pme: "Free", enterprise: "Free" },
      { label: "MoveSpot commission", particulier: "30%", pme: "25%", enterprise: "Custom" },
      { label: "Campaign from", particulier: "€25/day", pme: "€25/day", enterprise: "€500" },
      { label: "Unlimited briefs", particulier: true, pme: true, enterprise: true },
      { label: "Real-time GPS tracking", particulier: true, pme: true, enterprise: true },
      { label: "Exportable PDF report", particulier: false, pme: true, enterprise: true },
      { label: "Bank transfer payment", particulier: false, pme: true, enterprise: true },
      { label: "Prepaid wallet", particulier: false, pme: true, enterprise: true },
      { label: "Automatic VAT invoices", particulier: false, pme: true, enterprise: true },
      { label: "Dedicated account manager", particulier: false, pme: false, enterprise: true },
      { label: "Annual framework contract", particulier: false, pme: false, enterprise: true },
    ] as FeatureRow[],
    own_features: [
      { label: "Sign-up", particulier: "Free", pro: "Free" },
      { label: "Number of vehicles", particulier: "1 to 3", pro: "Unlimited" },
      { label: "Revenue share", particulier: "70%", pro: "70% (negotiable)" },
      { label: "Payment per campaign", particulier: true, pro: true },
      { label: "Installation QR included", particulier: true, pro: true },
      { label: "Basic dashboard", particulier: true, pro: true },
      { label: "Multi-vehicle fleet map", particulier: false, pro: true },
      { label: "Fleet CSV import", particulier: false, pro: true },
      { label: "Revenue / km indicators", particulier: false, pro: true },
      { label: "Multi-driver management", particulier: false, pro: true },
    ] as OwnerRow[],
  },
};

function Cell({ value }: { value: boolean | string | null }) {
  if (value === null) return <Minus className="h-4 w-4 text-muted-foreground/40 mx-auto" />;
  if (typeof value === "boolean") {
    return value ? (
      <Check className="h-4 w-4 text-signal mx-auto" />
    ) : (
      <X className="h-4 w-4 text-muted-foreground/30 mx-auto" />
    );
  }
  return <span className="text-sm font-medium">{value}</span>;
}

function Tarifs() {
  const { i18n } = useTranslation();
  const c = i18n.language === "en" ? CONTENT.en : CONTENT.fr;

  return (
    <div className="min-h-screen bg-background">
      <PageHero eyebrow={c.eyebrow} title={c.h1} subtitle={c.desc}>
        <Link to="/advertiser/inscription" className={brandPrimaryCta}>
          {c.hero_cta}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
      </PageHero>
      <StatBand items={c.stats} />
      <main className="mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-28">
        <p
          id="geo-answer"
          className="mx-auto mb-20 max-w-3xl text-center text-sm italic text-muted-foreground/80"
        >
          {c.answer_pricing}
        </p>

        {/* ── Annonceurs / Advertisers ── */}
        <section className="mb-24 sm:mb-28">
          <div className="mb-8 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
              {c.adv_eyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {c.adv_h2}
            </h2>
            <p className="text-muted-foreground mt-2">{c.adv_sub}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-5 mb-10">
            {/* Individual */}
            <div className="rounded-3xl border border-border bg-card p-6 text-center flex flex-col">
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                  {c.card1_badge}
                </span>
              </div>
              <div className="font-display text-4xl font-bold mb-1">0 €</div>
              <div className="text-sm text-muted-foreground mb-1">{c.card1_price_sub}</div>
              <div className="text-sm font-medium mb-6">{c.card1_commission}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.card1_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/advertiser/inscription"
                className="rounded-full border border-border py-2.5 text-sm font-medium text-center hover:bg-secondary transition"
              >
                {c.card1_cta}
              </Link>
            </div>

            {/* SME — highlighted */}
            <div className="rounded-3xl border-2 border-primary bg-card p-6 text-center flex flex-col relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold bg-primary text-primary-foreground px-3 py-1 rounded-full">
                {c.card2_popular}
              </div>
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                  {c.card2_badge}
                </span>
              </div>
              <div className="font-display text-4xl font-bold mb-1">0 €</div>
              <div className="text-sm text-muted-foreground mb-1">{c.card2_price_sub}</div>
              <div className="text-sm font-medium mb-6">{c.card2_commission}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.card2_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/advertiser/inscription"
                className="rounded-full bg-primary text-primary-foreground py-2.5 text-sm font-semibold text-center hover:bg-primary/90 transition shadow-glow"
              >
                {c.card2_cta}
              </Link>
            </div>

            {/* Enterprise */}
            <div className="rounded-3xl border border-border bg-card p-6 text-center flex flex-col">
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                  {c.card3_badge}
                </span>
              </div>
              <div className="font-display text-4xl font-bold mb-1">{c.card3_price}</div>
              <div className="text-sm text-muted-foreground mb-1">&nbsp;</div>
              <div className="text-sm font-medium mb-6">{c.card3_commission}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.card3_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/contact"
                search={{ plan: "enterprise" }}
                className="rounded-full border border-border py-2.5 text-sm font-medium text-center hover:bg-secondary transition"
              >
                {c.card3_cta}
              </Link>
            </div>
          </div>

          <details className="rounded-xl border border-border overflow-hidden">
            <summary className="px-6 py-4 cursor-pointer text-sm font-medium hover:bg-secondary/30 transition select-none flex items-center justify-between">
              <span>{c.adv_comparison}</span>
              <span className="text-muted-foreground text-xs">▼</span>
            </summary>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-border bg-secondary/20">
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground w-1/2">
                      {c.feat_col_feature}
                    </th>
                    <th className="text-center px-4 py-3 font-medium">{c.feat_col_individual}</th>
                    <th className="text-center px-4 py-3 font-medium text-primary">
                      {c.feat_col_sme}
                    </th>
                    <th className="text-center px-4 py-3 font-medium">{c.feat_col_enterprise}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.adv_features.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-t border-border ${i % 2 === 0 ? "" : "bg-secondary/10"}`}
                    >
                      <td className="px-6 py-3 text-muted-foreground">{row.label}</td>
                      <td className="px-4 py-3 text-center">
                        <Cell value={row.particulier} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Cell value={row.pme} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Cell value={row.enterprise} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        {/* ── Propriétaires / Owners ── */}
        <section className="mb-24 sm:mb-28">
          <div className="mb-8 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase text-signal">
              {c.own_eyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {c.own_h2}
            </h2>
            <p className="text-muted-foreground mt-2">{c.own_sub}</p>
          </div>

          <div className="mx-auto grid md:grid-cols-2 gap-5 mb-10 max-w-3xl">
            <div className="rounded-3xl border border-border bg-card p-6 text-center flex flex-col">
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
                  {c.own_card1_badge}
                </span>
              </div>
              <div className="font-display text-4xl font-bold text-signal mb-1">
                {c.own_card1_price}
              </div>
              <div className="text-sm text-muted-foreground mb-1">{c.own_card1_price_sub}</div>
              <div className="text-sm font-medium mb-6">{c.own_card1_commission}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.own_card1_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/owner/inscription"
                className="rounded-full border border-border py-2.5 text-sm font-medium text-center hover:bg-secondary transition"
              >
                {c.own_card1_cta}
              </Link>
            </div>

            <div className="rounded-2xl border-2 border-signal/40 bg-card p-6 text-center flex flex-col">
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-signal/10 text-signal">
                  {c.own_card2_badge}
                </span>
              </div>
              <div className="font-display text-4xl font-bold text-signal mb-1">
                {c.own_card2_price}
              </div>
              <div className="text-sm text-muted-foreground mb-1">{c.own_card2_price_sub}</div>
              <div className="text-sm font-medium mb-6">{c.own_card2_commission}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.own_card2_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/owner/inscription"
                className="rounded-full bg-signal text-white py-2.5 text-sm font-semibold text-center hover:bg-signal/90 transition"
              >
                {c.own_card2_cta}
              </Link>
            </div>
          </div>

          <details className="rounded-xl border border-border overflow-hidden mx-auto max-w-3xl">
            <summary className="px-6 py-4 cursor-pointer text-sm font-medium hover:bg-secondary/30 transition select-none flex items-center justify-between">
              <span>{c.own_comparison}</span>
              <span className="text-muted-foreground text-xs">▼</span>
            </summary>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-border bg-secondary/20">
                    <th className="text-left px-6 py-3 font-medium text-muted-foreground w-1/2">
                      {c.own_col_feature}
                    </th>
                    <th className="text-center px-4 py-3 font-medium">{c.own_col_individual}</th>
                    <th className="text-center px-4 py-3 font-medium text-signal">
                      {c.own_col_pro}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {c.own_features.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-t border-border ${i % 2 === 0 ? "" : "bg-secondary/10"}`}
                    >
                      <td className="px-6 py-3 text-muted-foreground">{row.label}</td>
                      <td className="px-4 py-3 text-center">
                        <Cell value={row.particulier} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Cell value={row.pro} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        {/* ── Prestataires / Installers ── */}
        <section className="mb-24 sm:mb-28">
          <div className="mb-8 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
              {c.prov_eyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {c.prov_h2}
            </h2>
            <p className="text-muted-foreground mt-2">{c.prov_sub}</p>
          </div>

          <div className="mx-auto grid md:grid-cols-3 gap-5 max-w-4xl">
            {c.prov_plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-3xl border p-6 text-center flex flex-col ${plan.highlight ? "border-2 border-primary bg-card" : "border-border bg-card"}`}
              >
                {plan.highlight && (
                  <div className="text-xs font-semibold text-primary mb-3">
                    {c.prov_recommended}
                  </div>
                )}
                <div className="font-display text-xl font-bold mb-2">{plan.name}</div>
                <div className="flex justify-center items-baseline gap-1 mb-1">
                  <span className="font-display text-3xl font-bold">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.unit}</span>
                </div>
                <div className="text-xs text-muted-foreground mb-5">{c.prov_trial}</div>
                <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex justify-center gap-2">
                      <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to={plan.href as "/provider/inscription"}
                  className={`rounded-full py-2.5 text-sm font-medium text-center transition ${plan.highlight ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border hover:bg-secondary"}`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* ── Partenaires Réseau / Network Partners ── */}
        <section className="mb-24 sm:mb-28">
          <div className="mb-8 text-center">
            <span className="text-xs font-semibold tracking-widest uppercase text-primary/70">
              {c.part_eyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {c.part_h2}
            </h2>
            <p className="text-muted-foreground mt-2">{c.part_sub}</p>
          </div>

          <div className="mx-auto max-w-sm mb-6">
            <div className="rounded-2xl border-2 border-primary/30 bg-card p-6 text-center flex flex-col">
              <div className="mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                  {c.part_badge}
                </span>
              </div>
              <div className="flex justify-center items-baseline gap-1 mb-1">
                <span className="font-display text-4xl font-bold">{c.part_price}</span>
                <span className="text-sm text-muted-foreground">{c.part_unit}</span>
              </div>
              <div className="text-xs text-muted-foreground mb-6">{c.part_trial}</div>
              <ul className="space-y-2 text-sm text-muted-foreground mb-8 flex-1">
                {c.part_features.map((f) => (
                  <li key={f} className="flex justify-center gap-2">
                    <Check className="h-4 w-4 text-signal shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/partner/inscription"
                className="rounded-full bg-primary text-primary-foreground py-2.5 text-sm font-semibold text-center hover:bg-primary/90 transition shadow-glow"
              >
                {c.part_cta}
              </Link>
            </div>
          </div>

          <div className="mx-auto max-w-lg rounded-xl border border-border bg-secondary/40 px-5 py-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">ℹ️</span> {c.part_distinct}
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="mx-auto max-w-3xl">
          <h2 className="text-center mb-8 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {c.faq_h2}
          </h2>
          <div className="space-y-4">
            {c.faq.map((item, i) => (
              <details key={i} className="rounded-xl border border-border overflow-hidden group">
                <summary className="px-5 py-4 cursor-pointer font-medium text-sm hover:bg-secondary/30 transition select-none">
                  {item.q}
                </summary>
                <p className="px-5 pb-4 text-sm text-muted-foreground border-t border-border pt-3">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <FinalCta title={c.cta_h2} subtitle={c.cta_desc}>
        <Link to="/advertiser/inscription" className={brandPrimaryCta}>
          {c.cta_advertiser}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/owner/inscription" className={brandSecondaryCta}>
          {c.cta_owner}
          <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
      </FinalCta>
    </div>
  );
}
