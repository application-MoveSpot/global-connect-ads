// The server must resolve the submitted value against this allowlist before
// building provider payloads or wallet-credit metadata. Never round into it.
const ALLOWED_AMOUNTS_XOF = Object.freeze([500, 1000, 2000, 5000, 10000, 20000]);

export function resolveCinetPayTopupAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  return ALLOWED_AMOUNTS_XOF.find((amount) => amount === value) ?? null;
}