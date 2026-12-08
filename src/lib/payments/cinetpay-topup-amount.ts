// Min/max in XOF (1 XOF ≈ 0.00152 €, rate 655.96 XOF/EUR).
// Min 500 XOF ≈ 0.76 € ; Max 655960 XOF ≈ 1000 €.
const MIN_XOF = 500;
const MAX_XOF = 655960;

export function resolveCinetPayTopupAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  if (value < MIN_XOF || value > MAX_XOF) return null;
  return value;
}