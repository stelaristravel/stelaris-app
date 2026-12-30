export type ClassValue = string | boolean | null | undefined | number | bigint;

/** Join class names, skipping falsy values. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
