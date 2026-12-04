/**
 * First name + last name check that runs in linear time. The previous single
 * regular expression nested two quantifiers over the same characters and could
 * freeze the page on a long invalid entry.
 */
const NAME_CHARS = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;
const MAX_FULL_NAME_LENGTH = 150;

export function isValidFullName(value: string): boolean {
  const name = value.trim();
  if (name.length < 5 || name.length > MAX_FULL_NAME_LENGTH) return false;
  if (!NAME_CHARS.test(name)) return false;
  const parts = name.split(" ").filter((part) => part.length > 0);
  return parts.length >= 2 && parts.every((part) => part.length >= 2);
}
