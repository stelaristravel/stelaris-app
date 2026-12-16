// Email or phone in one field (APP_HANDOFF §6.1), ported from the landing's src/lib/waitlist.ts so the app and
// the landing read a contact the same way. Use it for any field that accepts either, and to check a phone.
export type ContactType = "email" | "phone";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** International or local numbers: 7–15 digits with an optional +, spaces, dashes, dots or parentheses. */
const PHONE_CHARS_PATTERN = /^\+?[\d\s().-]{7,24}$/;

export function detectContactType(value: string): ContactType | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (EMAIL_PATTERN.test(trimmed)) return "email";
  if (PHONE_CHARS_PATTERN.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) return "phone";
  }
  return null;
}

/** The form to store and to compare on: email lowercased; phone reduced to +digits (or digits). */
export function normalizeContact(value: string, type: ContactType): string {
  const trimmed = value.trim();
  if (type === "email") return trimmed.toLowerCase();
  const digits = trimmed.replace(/\D/g, "");
  return trimmed.startsWith("+") ? `+${digits}` : digits;
}
