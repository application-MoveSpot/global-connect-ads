/**
 * Spreadsheet applications run a cell that starts with = + - @ (or a tab / carriage return)
 * as a formula. Text coming from users is prefixed with an apostrophe so it stays plain text.
 * Plain numbers are left untouched so amounts keep working in the export.
 */
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?\d+(?:[.,]\d+)?$/;

export function neutralizeCsvCell<T>(value: T): T | string {
  if (typeof value !== "string") return value;
  if (!FORMULA_START.test(value) || PLAIN_NUMBER.test(value)) return value;
  return `'${value}`;
}

export function neutralizeCsvRows<T extends Record<string, unknown>>(
  rows: T[],
): Record<string, unknown>[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) out[key] = neutralizeCsvCell(value);
    return out;
  });
}
