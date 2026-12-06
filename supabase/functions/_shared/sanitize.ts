/**
 * Shared PII sanitization for Edge Functions that forward user content to LLMs.
 * Strip emails, phone numbers, SIRET, licence plates and IBANs before any LLM call.
 */
export function sanitizePII(text: string): string {
  return text
    .replace(/\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b/g, "[EMAIL]")
    .replace(/\b(?:(?:\+|00)33[\s.\-]?|0)[1-9](?:[\s.\-]?\d{2}){4}\b/g, "[TEL]")
    .replace(/\b\d{3}[\s ]?\d{3}[\s ]?\d{3}[\s ]?\d{5}\b/g, "[SIRET]")
    .replace(/\b[A-Z]{2}[\s\-]?\d{3}[\s\-]?[A-Z]{2}\b/g, "[IMMAT]")
    .replace(/\bFR\d{2}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{3}\b/gi, "[IBAN]");
}
