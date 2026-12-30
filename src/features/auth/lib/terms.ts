// The version of the Terms and Privacy Policy people accept. Change it when the texts change: everyone is asked again.
export const TERMS_VERSION = "2026-12";

type Consent = { document: string; version: string };

/** Email sign-up records both documents. Google doesn't ask, so those accounts start as "new". */
export function termsStatus(consents: Consent[]): "ok" | "new" | "updated" {
  if (consents.length === 0) return "new";
  const current = (document: string) => consents.some((c) => c.document === document && c.version === TERMS_VERSION);
  return current("terms") && current("privacy") ? "ok" : "updated";
}
