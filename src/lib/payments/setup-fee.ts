/**
 * Barèmes forfaitaires liés au vinyle publicitaire (CGV Art. 2 / CGU Art. 11bis & Art. 25).
 *
 * Forfait mise en service (HT) — campagnes < 15 jours :
 *   covering_total  → 99 € HT (complet)
 *   demi_covering   → 79 € HT (double)
 *   stickers / affiche / boxled → 59 € HT (simple)
 *
 * Barème refacturation incident (TTC) — rejet admin :
 *   complet → 89 € TTC | double → 69 € TTC | simple → 49 € TTC
 *
 * Supplément déplacement : 35 € TTC (hors atelier, ≤ 25 km)
 */

export type VinylTier = "simple" | "double" | "complet";

export function getVinylTier(adFormat: string | null | undefined): VinylTier {
  if (adFormat === "covering_total") return "complet";
  if (adFormat === "demi_covering") return "double";
  return "simple";
}

/** Forfait mise en service HT (centimes). 0 si ≥ 15 jours ou format magnétique/kit. */
export const SETUP_FEE_HT_CENTS: Record<VinylTier, number> = {
  simple:  5_900, // 59 € HT
  double:  7_900, // 79 € HT
  complet: 9_900, // 99 € HT
};

/** Barème refacturation incident TTC (centimes). */
export const INCIDENT_CHARGE_TTC_CENTS: Record<VinylTier, number> = {
  simple:  4_900, // 49 € TTC
  double:  6_900, // 69 € TTC
  complet: 8_900, // 89 € TTC
};

/** Supplément déplacement TTC (centimes). */
export const TRAVEL_SUPPLEMENT_TTC_CENTS = 3_500; // 35 € TTC

/**
 * Forfait activation (frais de création + pose vinyle) pour campagnes ≥ 15 jours.
 * Couvre partiellement le coût poseur avancé par MoveSpot (~650 € total).
 */
export const ACTIVATION_FEE_HT_CENTS = 15_000; // 150 € HT

/**
 * Calcule le forfait mise en service en centimes HT.
 * - Campagnes < 15 jours  : frais de setup selon le tier vinyle (59–99 €)
 * - Campagnes ≥ 15 jours  : forfait activation 150 € HT (non remboursable)
 */
export function computeSetupFeeCents(
  adFormat: string | null | undefined,
  daysCount: number | null | undefined,
): number {
  if (!daysCount || daysCount <= 0) return 0;
  if (daysCount < 15) return SETUP_FEE_HT_CENTS[getVinylTier(adFormat)];
  return ACTIVATION_FEE_HT_CENTS;
}

/**
 * Calcule le montant à refacturer au propriétaire après rejet d'un incident vinyle.
 * @param adFormat    Format publicitaire de la campagne
 * @param withTravel  true si l'intervention a nécessité un déplacement hors atelier
 */
export function computeIncidentChargeCents(
  adFormat: string | null | undefined,
  withTravel: boolean,
): number {
  const base = INCIDENT_CHARGE_TTC_CENTS[getVinylTier(adFormat)];
  return base + (withTravel ? TRAVEL_SUPPLEMENT_TTC_CENTS : 0);
}

/** Coût poseur par défaut (pose + dépose) si non négocié — centimes HT. */
export const DEFAULT_INSTALLER_COST_HT_CENTS = 65_000; // 650 € HT

/** Marge MoveSpot sur le tarif annonceur (30 %). */
export const MOVESPOT_MARGIN_RATE = 0.30;

/**
 * Coûts avancés par MoveSpot et inclus dans le calcul d'amortissement.
 * Chaque champ est optionnel ; les champs absents ou null sont ignorés.
 *
 * - installer : pose + dépose du vinyl (défaut 650 € si omis)
 * - creative  : vidéaste / graphiste (seulement si creative_ownership = 'movespot')
 */
export type CampaignCosts = {
  installer?: number | null;
  creative?: number | null;
};

function sumCosts(costs: CampaignCosts): number {
  return (costs.installer ?? DEFAULT_INSTALLER_COST_HT_CENTS) + (costs.creative ?? 0);
}

/**
 * Calcule la pénalité de résiliation anticipée en centimes HT.
 *
 * @param costs           Coûts avancés par MoveSpot (poseur, créatif…)
 * @param dailyRateCents  Tarif journalier annonceur en centimes
 * @param daysElapsed     Jours de campagne déjà effectués
 * @returns Pénalité en centimes HT (0 si déjà amorti)
 */
export function computeEarlyTerminationPenaltyCents(
  costs: CampaignCosts,
  dailyRateCents: number | null | undefined,
  daysElapsed: number,
): number {
  const totalCost = sumCosts(costs);
  const dailyMargin = Math.round((dailyRateCents ?? 0) * MOVESPOT_MARGIN_RATE);
  const recovered = dailyMargin * Math.max(0, daysElapsed);
  return Math.max(0, totalCost - recovered);
}

/**
 * Calcule le nombre de jours minimum avant résiliation sans pénalité.
 *
 * @param costs           Coûts avancés par MoveSpot
 * @param dailyRateCents  Tarif journalier annonceur en centimes
 * @returns Nombre de jours pour amortissement complet (Infinity si tarif nul)
 */
export function computeAmortizationDays(
  costs: CampaignCosts,
  dailyRateCents: number | null | undefined,
): number {
  const totalCost = sumCosts(costs);
  const dailyMargin = (dailyRateCents ?? 0) * MOVESPOT_MARGIN_RATE;
  if (dailyMargin <= 0) return Infinity;
  return Math.ceil(totalCost / dailyMargin);
}
