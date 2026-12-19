// Authorized top-up amounts in XOF (CFA franc, fixed peg: 655.957 XOF = 1 EUR).
// Only these six values are accepted; arbitrary amounts are rejected server-side.
const VALID_XOF_AMOUNTS = new Set([500, 1000, 2000, 5000, 10000, 20000]);

export function resolveCinetPayTopupAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  return VALID_XOF_AMOUNTS.has(value) ? value : null;
}
