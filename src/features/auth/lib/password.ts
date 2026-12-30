/** Three-step strength hint: text + bars, never color alone (BRAND §12). */
export function strength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { score: 0, label: "Use at least 8 characters." };
  if (pw.length < 8) return { score: 1, label: "Weak · Use at least 8 characters." };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length >= 12 && kinds >= 3) return { score: 3, label: "Strong" };
  return { score: 2, label: "Good · A longer mix of letters, numbers and symbols is stronger." };
}
