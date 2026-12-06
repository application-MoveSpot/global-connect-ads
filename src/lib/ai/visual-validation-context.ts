/**
 * Returns the value only when it is one of the known keys. Free text sent by the
 * browser never reaches the photo-review instructions.
 */
export function knownContextValue(
  value: string | null | undefined,
  labels: Record<string, string>,
): string | null {
  return typeof value === "string" && Object.hasOwn(labels, value) ? value : null;
}
